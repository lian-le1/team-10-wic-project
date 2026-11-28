import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import chevronRightIcon from '../assets/icons/chevron-right-sm.svg'
import messageSquarePlusIcon from '../assets/icons/message-square-plus.svg'
import notebookPenIcon from '../assets/icons/notebook-pen-cornflower.svg'
import pencilIcon from '../assets/icons/pencil-white.svg'
import phoneIcon from '../assets/icons/phone-white.svg'
import pillIcon from '../assets/icons/pill-lg.svg'
import plusIcon from '../assets/icons/plus-white.svg'
import stethoscopeIcon from '../assets/icons/stethoscope.svg'
import Avatar from '../components/ui/Avatar'
import { Button, ButtonLink } from '../components/ui/Button'
import Card from '../components/ui/Card'
import Chip from '../components/ui/Chip'
import FilterPills from '../components/ui/FilterPills'
import Icon from '../components/ui/Icon'
import IconBadge from '../components/ui/IconBadge'
import {
  careContacts,
  currentMemberId,
  dateKey,
  doseSchedules,
  family,
  healthNotes,
  isActiveMedication,
  medicationById,
  medications,
  memberById,
  members,
  now,
  todaysDoses,
  type HealthNote,
  type Medication,
  type Member,
} from '../data/placeholder'
import { cn } from '../lib/cn'
import { initials } from '../lib/initials'

/** 'all' or a member id */
type Filter = string

const fullName = (member: Member) => `${member.firstName} ${member.lastName}`
const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
/** "YYYY-MM-DD" → "October 1, 2026" (parsed as a local date, not UTC) */
const formatDate = (
  day: string,
  options: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', year: 'numeric' },
) => new Date(`${day}T00:00:00`).toLocaleDateString('en-US', options)

/** Scheduled times for a medication, e.g. "8:00 AM & 6:00 PM"; empty for as-needed. */
function scheduleTimes(medication: Medication) {
  return doseSchedules
    .filter((s) => s.medicationId === medication.id)
    .map((s) => formatTime(`2000-01-01T${s.time}:00`))
    .join(' & ')
}

function todaysStatus(medication: Medication) {
  if (medication.asNeeded) return 'As needed · No fixed time'
  const doses = todaysDoses.filter((d) => d.medicationId === medication.id)
  if (doses.length === 0) return 'Not scheduled today'
  const taken = doses.filter((d) => d.status === 'taken')
  const lastTaken = taken.at(-1)?.takenAt
  if (taken.length === doses.length) return `Taken · ${formatTime(lastTaken!)}`
  if (taken.length > 0) return `${taken.length} of ${doses.length} taken · ${formatTime(lastTaken!)}`
  return `Upcoming · ${formatTime(doses[0].dueAt)}`
}

function statusChip(medication: Medication): { label: string; tone: 'mint' | 'quiet' } {
  if (isActiveMedication(medication)) return { label: 'Active', tone: 'mint' }
  return medication.startDate > dateKey(now)
    ? { label: `Starts ${formatDate(medication.startDate, { month: 'short', day: 'numeric' })}`, tone: 'quiet' }
    : { label: 'Ended', tone: 'quiet' }
}

const activeCount = medications.filter(isActiveMedication).length
const medicationsFor = (memberId: string) => medications.filter((m) => m.memberId === memberId)
const membersWithMedications = members.filter((m) => medicationsFor(m.id).length > 0)

const filterOptions: { value: Filter; label: string; count: number }[] = [
  { value: 'all', label: 'All family', count: medications.length },
  ...membersWithMedications.map((m) => ({ value: m.id, label: m.firstName, count: medicationsFor(m.id).length })),
]

/**
 * Where the screen opens. Other screens link here with ?member=<id> and/or ?medication=<id>;
 * without them it opens on the first person's medications, as in the design.
 */
function initialSelection(params: URLSearchParams): { filter: Filter; medicationId: string } {
  const medication = medications.find((m) => m.id === params.get('medication'))
  const memberParam = params.get('member')
  const member = memberParam === 'all' ? null : membersWithMedications.find((m) => m.id === memberParam)
  if (medication) return { filter: memberParam === 'all' ? 'all' : medication.memberId, medicationId: medication.id }
  if (memberParam === 'all') return { filter: 'all', medicationId: medications[0].id }
  const person = member ?? membersWithMedications[0]
  return { filter: person.id, medicationId: medicationsFor(person.id)[0].id }
}

export default function MedicationInventoryPage() {
  const [searchParams] = useSearchParams()
  const [initial] = useState(() => initialSelection(searchParams))
  const [filter, setFilter] = useState<Filter>(initial.filter)
  const [selectedId, setSelectedId] = useState(initial.medicationId)
  // Saved notes only live on this screen until Supabase is connected.
  const [notes, setNotes] = useState<HealthNote[]>(healthNotes)

  const shownMembers = filter === 'all' ? membersWithMedications : [memberById(filter)]
  const selected = medicationById(selectedId)
  const selectedMember = memberById(selected.memberId)

  const changeFilter = (value: Filter) => {
    setFilter(value)
    // Keep the selection inside the filter: jump to that person's first medication.
    if (value !== 'all' && selected.memberId !== value) setSelectedId(medicationsFor(value)[0].id)
  }

  return (
    <div className="flex flex-col gap-7 px-5 py-8 md:p-10">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-title-lg font-extrabold text-ink sm:text-headline-sm sm:leading-normal">
            The details, all together.
          </h1>
          <p className="text-label leading-[1.6] font-semibold text-ink-subtle">
            {activeCount} active medications · {family.memberIds.length} family members · One shared place
          </p>
        </div>
        {/* Pre-selects the filtered person on the form */}
        <ButtonLink
          href={filter === 'all' ? '/medications/new' : `/medications/new?member=${filter}`}
          size="md"
          icon={<Icon src={plusIcon} />}
        >
          Add medication
        </ButtonLink>
      </div>

      <FilterPills
        label="Show medications for"
        variant="outline"
        options={filterOptions}
        value={filter}
        onChange={changeFilter}
      />

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <div className="flex flex-col gap-5 xl:w-77.5 xl:shrink-0">
          {shownMembers.map((member) => (
            <PersonMedications key={member.id} member={member} selectedId={selectedId} onSelect={setSelectedId} />
          ))}
          <Card tone="cornflower" size="sm" className="items-start gap-3 text-cornflower-700">
            <Icon src={notebookPenIcon} />
            <h2 className="text-label font-bold">Keep the whole picture.</h2>
            <p className="text-caption leading-[1.7] font-semibold">
              Record changes after confirming with your care team. Your saved information is not a treatment
              recommendation.
            </p>
          </Card>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <MedicationDetails medication={selected} member={selectedMember} />
          <div className="grid gap-5 md:grid-cols-2">
            <ConcernsCard
              member={selectedMember}
              medication={selected}
              notes={notes.filter((n) => n.memberId === selectedMember.id)}
              onSave={(note) => setNotes((list) => [...list, note])}
            />
            <CareTeamCard member={selectedMember} />
          </div>
        </div>
      </div>

      <p className="text-micro leading-normal font-semibold text-ink-faint">
        Illustrative sample information only. CareCapsule does not provide medical advice. Contact your care team with
        medication questions.
      </p>
    </div>
  )
}

function PersonMedications({
  member,
  selectedId,
  onSelect,
}: {
  member: Member
  selectedId: string
  onSelect: (id: string) => void
}) {
  const list = medicationsFor(member.id)
  const active = list.filter(isActiveMedication).length

  return (
    <Card tone="soft" size="panel" className="gap-5">
      <div className="flex items-center gap-3">
        <Avatar initials={initials(fullName(member))} size="person" />
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-bold text-ink">{fullName(member)}</h2>
          <p className="text-caption font-semibold text-ink-subtle">
            {active} active {active === 1 ? 'medication' : 'medications'}
          </p>
        </div>
      </div>
      <ul className="flex flex-col gap-5">
        {list.map((medication) => {
          const isSelected = medication.id === selectedId
          return (
            <li key={medication.id}>
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(medication.id)}
                className={cn(
                  'flex w-full flex-col items-start gap-2.25 rounded-brand border border-primary p-4 text-left transition',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                  isSelected ? 'bg-mint-50' : 'bg-canvas hover:bg-mint-50',
                )}
              >
                <span className="flex w-full items-start justify-between gap-3">
                  <span className="text-body leading-normal font-bold text-ink">{medication.name}</span>
                  <Icon src={chevronRightIcon} />
                </span>
                <span className="text-eyebrow font-semibold text-ink-subtle">
                  {medication.strength} · {medication.form}
                </span>
                <span className="text-caption font-semibold text-primary">
                  {medication.asNeeded ? 'As needed' : `${scheduleTimes(medication)} · Daily`}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function MedicationDetails({ medication, member }: { medication: Medication; member: Member }) {
  const chip = statusChip(medication)
  const reviewer = memberById(medication.lastReviewed.byMemberId)
  const reviewerName = reviewer.id === currentMemberId ? reviewer.firstName : fullName(reviewer)

  const properties = [
    {
      label: 'RECORDED SCHEDULE',
      value: medication.asNeeded ? 'As needed' : `Daily · ${scheduleTimes(medication)}`,
    },
    { label: 'RECORDED LABEL', value: medication.label },
    { label: "TODAY'S STATUS", value: todaysStatus(medication) },
    { label: 'START DATE', value: formatDate(medication.startDate) },
    {
      label: 'DURATION',
      value: medication.endDate ? `Until ${formatDate(medication.endDate)}` : 'Ongoing · No end date',
    },
    { label: 'EXPIRATION DATE', value: formatDate(medication.expirationDate) },
  ]

  return (
    <Card tone="soft" size="panel" className="gap-5" aria-live="polite">
      <div className="flex flex-wrap items-center gap-3.5">
        <IconBadge tone="mint" shape="tile" className="size-13">
          <Icon src={pillIcon} />
        </IconBadge>
        <div className="flex min-w-40 flex-1 flex-col gap-1.25">
          <h2 className="text-title-lg font-extrabold text-ink">{medication.name}</h2>
          <p className="text-caption font-semibold text-ink-subtle">
            {medication.strength} {medication.form.toLowerCase()} · {fullName(member)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Chip variant="tag" tone={chip.tone}>
            {chip.label}
          </Chip>
          {/* Editing needs a form and a backend; this does nothing yet. */}
          <Button size="md" icon={<Icon src={pencilIcon} />}>
            Edit details
          </Button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
        {properties.map((property) => (
          <div key={property.label} className="flex flex-col gap-1.75">
            <dt className="text-tiny font-extrabold text-ink-subtle">{property.label}</dt>
            <dd className="text-label font-semibold text-ink">{property.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-brand-sm bg-mint-50 p-4 text-caption text-primary">
        <p className="font-semibold">
          Recorded supply: {medication.supply.remaining} {medication.supply.unit} remaining
        </p>
        {/* No supply editor yet. */}
        <button
          type="button"
          className="rounded-sm font-bold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Update supply ↗
        </button>
      </div>

      <p className="text-micro leading-normal font-semibold text-ink-faint">
        Sample record · Details last reviewed{' '}
        {formatDate(medication.lastReviewed.on, { month: 'long', day: 'numeric' })} by {reviewerName}. Confirm the label
        and plan with your pharmacist.
      </p>
    </Card>
  )
}

function ConcernsCard({
  member,
  medication,
  notes,
  onSave,
}: {
  member: Member
  medication: Medication
  notes: HealthNote[]
  onSave: (note: HealthNote) => void
}) {
  const [text, setText] = useState('')
  const isSelf = member.id === currentMemberId

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!text.trim()) return
    onSave({
      id: `note-${Date.now()}`,
      memberId: member.id,
      medicationId: medication.id,
      createdAt: new Date().toISOString(),
      text: text.trim(),
    })
    setText('')
  }

  return (
    <Card tone="soft" size="panel" className="gap-5">
      <div className="flex items-center gap-2.5">
        <Icon src={messageSquarePlusIcon} />
        <h2 className="text-body-lg leading-normal font-bold text-ink">
          {isSelf ? 'How are you feeling?' : `How is ${member.firstName} feeling?`}
        </h2>
      </div>

      {notes.length === 0 ? (
        <p className="text-label leading-[1.6] font-semibold text-ink-subtle">
          No issues shared yet. Record a side effect or concern to discuss with the care team.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {notes.map((note) => (
            <li key={note.id} className="flex flex-col gap-1 rounded-brand-sm bg-mint-50 p-3">
              <p className="text-micro font-bold text-ink-subtle">
                {formatTime(note.createdAt)}
                {note.medicationId && ` · ${medicationById(note.medicationId).name}`}
              </p>
              <p className="text-caption leading-normal font-semibold text-ink">{note.text}</p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <label className="sr-only" htmlFor="concern">
          Describe the concern
        </label>
        <textarea
          id="concern"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={2}
          required
          placeholder="Describe the concern and when it started…"
          className="min-h-18.5 w-full resize-y rounded-brand-sm border border-mint-200 p-3.5 text-label leading-normal font-semibold text-ink placeholder:text-ink-faint focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-primary/30"
        />
        <Button type="submit" size="md" className="w-full">
          Save issue to discuss
        </Button>
      </form>
      <p className="text-micro leading-normal font-semibold text-ink-faint">
        Saving an issue does not notify a clinician.
      </p>
    </Card>
  )
}

function CareTeamCard({ member }: { member: Member }) {
  const contact = careContacts.find((c) => c.memberIds.includes(member.id))

  return (
    <Card tone="tint" size="panel" className="gap-5">
      <div className="flex items-center gap-2.5">
        <Icon src={stethoscopeIcon} />
        <h2 className="text-body-lg leading-normal font-bold text-ink">Questions? Ask your care team.</h2>
      </div>
      {contact ? (
        <>
          <div className="flex flex-col gap-1.75">
            <p className="text-label font-bold text-ink">{contact.name}</p>
            <p className="text-caption leading-[1.6] font-semibold text-ink-soft">
              {contact.role} · Sample contact
              <br />
              {contact.phone}
            </p>
          </div>
          <ButtonLink
            href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
            size="md"
            icon={<Icon src={phoneIcon} />}
            className="w-full"
          >
            Contact care team
          </ButtonLink>
        </>
      ) : (
        <p className="text-caption font-semibold text-ink-soft">
          No care team contact saved for {member.firstName} yet.
        </p>
      )}
      <p className="text-micro leading-[1.6] font-semibold text-ink-soft">
        For urgent or severe symptoms, contact local emergency services. Don't wait for an app response.
      </p>
    </Card>
  )
}
