import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import calendarCheckIcon from '../assets/icons/calendar-check.svg'
import calendarDaysIcon from '../assets/icons/calendar-days-teal.svg'
import chevronRightIcon from '../assets/icons/chevron-right-sm.svg'
import messageSquarePlusIcon from '../assets/icons/message-square-plus.svg'
import notebookPenIcon from '../assets/icons/notebook-pen-cornflower.svg'
import pencilIcon from '../assets/icons/pencil-white.svg'
import phoneIcon from '../assets/icons/phone-white.svg'
import pillIcon from '../assets/icons/pill-lg.svg'
import plusIcon from '../assets/icons/plus-white.svg'
import stethoscopeIcon from '../assets/icons/stethoscope.svg'
import { MissedBadge, MissedDoseActions } from '../components/MissedDose'
import RefillStatus, { RefillSoonBadge } from '../components/RefillStatus'
import Avatar from '../components/ui/Avatar'
import { Button, ButtonLink } from '../components/ui/Button'
import Card from '../components/ui/Card'
import Chip from '../components/ui/Chip'
import FilterPills from '../components/ui/FilterPills'
import Icon from '../components/ui/Icon'
import IconBadge from '../components/ui/IconBadge'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/QueryState'
import TextField from '../components/ui/TextField'
import { doseEvents, googleCalendarUrl, icsDataUrl, icsFileName } from '../lib/calendarExport'
import { dateKey } from '../lib/dates'
import type { CareContact, HealthNote, Medication, Member, ScheduledDose } from '../types/models'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import {
  useAddHealthNote,
  useDeleteMedication,
  useMarkDoseTaken,
  useMedications,
  useUpdateSupply,
} from '../hooks/useMedications'
import { useNow } from '../hooks/useNow'
import { cn } from '../lib/cn'
import { fullName } from '../lib/family'
import { initials } from '../lib/initials'
import {
  dosesOn,
  isActiveMedication,
  missedOrLateDoses,
  scheduleLabel,
  takenText,
  type MedicationData,
} from '../lib/medications'
import { daysLeftText, refillEstimate, type RefillEstimate } from '../lib/refill'

/** 'all' or a member id */
type Filter = string

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const saveFailed = "That didn't save. Check your connection and try again."
const linkClasses =
  'rounded-sm font-bold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
/** "YYYY-MM-DD" → "October 1, 2026" (parsed as a local date, not UTC) */
const formatDate = (
  day: string,
  options: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', year: 'numeric' },
) => new Date(`${day}T00:00:00`).toLocaleDateString('en-US', options)

/** `doses` are this medication's doses today. */
function todaysStatus(medication: Medication, doses: ScheduledDose[]) {
  if (medication.asNeeded) return 'As needed · No fixed time'
  if (doses.length === 0) return 'Not scheduled today'
  const taken = doses.filter((d) => d.status === 'taken')
  const next = doses.find((d) => d.status === 'upcoming')
  const lastTaken = taken.at(-1)?.takenAt
  const missed = doses.filter((d) => d.status === 'missed').length
  if (taken.length === doses.length) return `Taken · ${formatTime(lastTaken!)}`
  const progress =
    taken.length > 0
      ? `${taken.length} of ${doses.length} taken · ${formatTime(lastTaken!)}`
      : next
        ? `Upcoming · ${formatTime(next.dueAt)}`
        : !missed && 'Due now'
  return [missed && `${missed} missed`, progress].filter(Boolean).join(' · ')
}

function statusChip(medication: Medication): { label: string; tone: 'mint' | 'quiet' } {
  if (isActiveMedication(medication)) return { label: 'Active', tone: 'mint' }
  return medication.startDate > dateKey(new Date())
    ? { label: `Starts ${formatDate(medication.startDate, { month: 'short', day: 'numeric' })}`, tone: 'quiet' }
    : { label: 'Ended', tone: 'quiet' }
}

export default function MedicationInventoryPage() {
  const { family, members } = useCurrentFamily()
  const { data, isPending, isFetching, refetch } = useMedications()
  // The address holds the selection, so links from other pages (and Back) work:
  // ?member=<id> or "all", and ?medication=<id>
  const [searchParams, setSearchParams] = useSearchParams()
  const memberParam = searchParams.get('member')
  // Held here so the result stays visible after the deleted medication's card is gone
  const remove = useDeleteMedication()

  const medications = data?.medications ?? []
  const medicationsFor = (memberId: string) => medications.filter((m) => m.memberId === memberId)
  const membersWithMedications = members.filter((m) => medicationsFor(m.id).length > 0)
  const activeCount = medications.filter(isActiveMedication).length

  // Without a usable link, open on the first person's medications, as in the design.
  const picked = medications.find((m) => m.id === searchParams.get('medication'))
  const filter: Filter =
    memberParam === 'all' || members.some((m) => m.id === memberParam)
      ? memberParam!
      : (picked?.memberId ?? membersWithMedications[0]?.id ?? 'all')
  const shownMembers = filter === 'all' ? membersWithMedications : members.filter((m) => m.id === filter)
  const selected =
    picked && (filter === 'all' || picked.memberId === filter)
      ? picked
      : medications.find((m) => filter === 'all' || m.memberId === filter)
  // Whose notes and care team to show, even before they have a medication
  const person = members.find((m) => m.id === (selected?.memberId ?? filter))

  const show = (member: Filter, medicationId?: string) => {
    remove.reset()
    setSearchParams({ member, ...(medicationId && { medication: medicationId }) }, { replace: true })
  }
  const changeFilter = (value: Filter) =>
    show(value, selected && (value === 'all' || selected.memberId === value) ? selected.id : undefined)

  // Put the default selection in the address, so a live update from someone else
  // can't swap the medication on screen just before a tap
  const selectedId = selected?.id
  const unpinned = !isFetching && selectedId !== undefined && searchParams.get('medication') !== selectedId
  useEffect(() => {
    if (unpinned) setSearchParams({ member: filter, medication: selectedId! }, { replace: true })
  }, [unpinned, filter, selectedId, setSearchParams])

  const filterOptions: { value: Filter; label: string; count: number }[] = [
    { value: 'all', label: 'All family', count: medications.length },
    ...members.map((m) => ({ value: m.id, label: m.firstName, count: medicationsFor(m.id).length })),
  ]

  return (
    <div className="flex flex-col gap-7 px-5 py-8 md:p-10">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-title-lg font-extrabold text-ink sm:text-headline-sm sm:leading-normal">
            The details, all together.
          </h1>
          <p className="text-label leading-[1.6] font-semibold text-ink-subtle">
            {data && `${activeCount} active ${activeCount === 1 ? 'medication' : 'medications'} · `}
            {family.memberIds.length} family {family.memberIds.length === 1 ? 'member' : 'members'} · One shared place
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

      {!data ? (
        isPending ? (
          <LoadingState label="Loading medications…" />
        ) : (
          <ErrorState message="We couldn't load the medications. Check your connection." onRetry={() => void refetch()} />
        )
      ) : (
        <>
          <FilterPills
            label="Show medications for"
            variant="outline"
            options={filterOptions}
            value={filter}
            onChange={changeFilter}
          />

          <p role="status" className="text-label font-bold text-primary empty:hidden">
            {remove.isSuccess && 'The medication was deleted.'}
          </p>
          {remove.isError && (
            <ErrorState message="We couldn't delete that medication. Check your connection and try again." />
          )}

          <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
            <div className="flex flex-col gap-5 xl:w-77.5 xl:shrink-0">
              {shownMembers.map((member) => (
                <PersonMedications
                  key={member.id}
                  data={data}
                  member={member}
                  selectedId={selected?.id}
                  onSelect={(id) => show(filter, id)}
                />
              ))}
              <Card tone="cornflower" size="sm" className="items-start gap-3 text-cornflower-700">
                <Icon src={notebookPenIcon} />
                <h2 className="font-sans text-label font-bold">Keep the whole picture.</h2>
                <p className="text-caption leading-[1.7] font-semibold">
                  Record changes after confirming with your care team. Your saved information is not a treatment
                  recommendation.
                </p>
              </Card>
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-5">
              {selected && person ? (
                <MedicationDetails
                  key={selected.id}
                  data={data}
                  medication={selected}
                  member={person}
                  deleting={remove.isPending}
                  onDelete={() => remove.mutate(selected.id)}
                />
              ) : (
                <div className="flex flex-col items-start gap-3">
                  <EmptyState>
                    No medications recorded{person && ` for ${person.firstName}`} yet. Use "Add medication" to record
                    one.
                  </EmptyState>
                  {person && (
                    <ButtonLink
                      href={`/medications/summary/${person.id}`}
                      variant="outline"
                      size="sm"
                      aria-label={`Doctor-visit summary for ${fullName(person)}`}
                    >
                      Doctor-visit summary
                    </ButtonLink>
                  )}
                </div>
              )}
              {person && (
                <div className="grid gap-5 md:grid-cols-2">
                  <ConcernsCard
                    // A half-written concern must not carry over to another person or medication
                    key={`${person.id}-${selected?.id}`}
                    member={person}
                    medication={selected}
                    medications={medications}
                    notes={data.healthNotes.filter((n) => n.memberId === person.id)}
                  />
                  <CareTeamCard member={person} contacts={data.careContacts} />
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <p className="text-micro leading-normal font-semibold text-ink-faint">
        CareCapsule does not provide medical advice. Contact your care team with medication questions.
      </p>
    </div>
  )
}

function PersonMedications({
  data,
  member,
  selectedId,
  onSelect,
}: {
  data: MedicationData
  member: Member
  selectedId?: string
  onSelect: (id: string) => void
}) {
  const now = useNow()
  const list = data.medications.filter((m) => m.memberId === member.id)
  const active = list.filter(isActiveMedication).length
  const missed = missedOrLateDoses(data, now).filter((dose) => dose.status === 'missed')

  return (
    <Card tone="soft" size="panel" className="gap-5">
      <div className="flex items-center gap-3">
        <Avatar initials={initials(fullName(member))} color={member.calendarColor} size="person" />
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-bold text-ink">{fullName(member)}</h2>
          <p className="text-caption font-semibold text-ink-subtle">
            {active} active {active === 1 ? 'medication' : 'medications'}
          </p>
        </div>
      </div>
      <ButtonLink
        href={`/medications/summary/${member.id}`}
        variant="outline"
        size="sm"
        aria-label={`Doctor-visit summary for ${fullName(member)}`}
      >
        Doctor-visit summary
      </ButtonLink>
      <ul className="flex flex-col gap-5">
        {list.map((medication) => {
          const isSelected = medication.id === selectedId
          const missedCount = missed.filter((dose) => dose.medicationId === medication.id).length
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
                  {[medication.strength, medication.form].filter(Boolean).join(' · ')}
                </span>
                <span className="text-caption font-semibold text-primary">
                  {scheduleLabel(data, medication)}
                </span>
                {missedCount > 0 && (
                  <span className="flex flex-wrap items-center gap-2">
                    <MissedBadge />
                    <span className="text-body leading-normal font-bold text-danger-800">
                      {missedCount} {missedCount === 1 ? 'dose' : 'doses'} not logged
                    </span>
                  </span>
                )}
                <RefillStatus estimate={refillEstimate(data, medication)} />
              </button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function MedicationDetails({
  data,
  medication,
  member,
  deleting,
  onDelete,
}: {
  data: MedicationData
  medication: Medication
  member: Member
  deleting: boolean
  onDelete: () => void
}) {
  const { members, currentMember } = useCurrentFamily()
  const now = useNow()
  const chip = statusChip(medication)
  const reviewer = members.find((m) => m.id === medication.lastReviewed?.byMemberId)
  const reviewerName = reviewer && (reviewer.id === currentMember.id ? reviewer.firstName : fullName(reviewer))
  const today = dateKey(now)
  const doses = dosesOn(data, now, now).filter((d) => d.medicationId === medication.id)
  // Yesterday's missed doses, and those marked taken here so the person sees "Taken late"
  const [justTaken, setJustTaken] = useState<string[]>([])
  const missedYesterday = missedOrLateDoses(data, now).filter(
    (d) =>
      d.medicationId === medication.id &&
      dateKey(new Date(d.dueAt)) !== today &&
      (d.status === 'missed' || justTaken.includes(d.id)),
  )
  const take = useMarkDoseTaken()
  const [confirming, setConfirming] = useState(false)
  const { lastReviewed } = medication

  const properties = [
    { label: 'RECORDED SCHEDULE', value: scheduleLabel(data, medication) },
    { label: 'RECORDED LABEL', value: medication.label || 'Not recorded' },
    { label: "TODAY'S STATUS", value: todaysStatus(medication, doses) },
    { label: 'START DATE', value: formatDate(medication.startDate) },
    {
      label: 'DURATION',
      value: medication.endDate ? `Until ${formatDate(medication.endDate)}` : 'Ongoing · No end date',
    },
    {
      label: 'EXPIRATION DATE',
      value: medication.expirationDate ? formatDate(medication.expirationDate) : 'Not recorded',
    },
    {
      label: 'LAST REVIEWED',
      value: lastReviewed
        ? `${formatDate(lastReviewed.on)}${reviewerName ? ` by ${reviewerName}` : ''}`
        : 'Not recorded',
    },
    { label: 'DOSE', value: medication.dose },
    { label: 'ROUTE', value: medication.route },
    { label: 'FREQUENCY', value: medication.frequency },
    { label: 'NOTES', value: medication.notes },
  ].filter((property) => property.value)

  return (
    <Card tone="soft" size="panel" className="gap-5" aria-live="polite">
      <div className="flex flex-wrap items-center gap-3.5">
        <IconBadge tone="mint" shape="tile" className="size-13">
          <Icon src={pillIcon} />
        </IconBadge>
        <div className="flex min-w-40 flex-1 flex-col gap-1.25">
          <h2 className="text-title-lg font-extrabold text-ink">{medication.name}</h2>
          <p className="text-caption font-semibold text-ink-subtle">
            {[`${medication.strength} ${medication.form.toLowerCase()}`.trim(), fullName(member)]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Chip variant="tag" tone={chip.tone}>
            {chip.label}
          </Chip>
          <ButtonLink href={`/medications/${medication.id}/edit`} size="md" icon={<Icon src={pencilIcon} />}>
            Edit details
          </ButtonLink>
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

      {missedYesterday.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-tiny font-extrabold text-ink-subtle">MISSED YESTERDAY</h3>
          <ul className="flex flex-col gap-3">
            {missedYesterday.map((dose) => (
              <DoseRow
                key={dose.id}
                dose={dose}
                medication={medication}
                member={member}
                day={dateKey(new Date(dose.dueAt))}
                showDay
                onTaken={() => setJustTaken((ids) => [...ids, dose.id])}
              />
            ))}
          </ul>
        </div>
      )}

      {doses.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-tiny font-extrabold text-ink-subtle">TODAY'S DOSES</h3>
          <ul className="flex flex-col gap-3">
            {doses.map((dose) =>
              dose.status === 'missed' ? (
                <DoseRow key={dose.id} dose={dose} medication={medication} member={member} day={today} />
              ) : (
                <li key={dose.id} className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-label font-semibold text-ink">
                    {formatTime(dose.dueAt)} ·{' '}
                    {dose.status === 'taken'
                      ? `${dose.late ? 'Taken late' : 'Taken'} at ${formatTime(dose.takenAt!)}`
                      : dose.status === 'upcoming'
                        ? 'Upcoming'
                        : 'Due now'}
                  </p>
                  {dose.status !== 'taken' && (
                    <Button
                      variant="quiet"
                      size="sm"
                      disabled={take.isPending}
                      aria-label={`Mark the ${formatTime(dose.dueAt)} dose as taken`}
                      onClick={() => take.mutate({ medicationId: medication.id, dueAt: dose.dueAt })}
                    >
                      Mark as taken
                    </Button>
                  )}
                </li>
              ),
            )}
          </ul>
          {take.isError && <ErrorState message={saveFailed} />}
        </div>
      )}

      <CalendarExport data={data} medication={medication} member={member} />

      <SupplyRow medication={medication} estimate={refillEstimate(data, medication)} />

      <p className="text-micro leading-normal font-semibold text-ink-faint">
        Confirm the label and plan with your pharmacist.
      </p>

      {currentMember.role === 'coordinator' &&
        (confirming ? (
          <div className="flex flex-col gap-3 border-t border-mint-200 pt-4">
            <p className="text-caption leading-normal font-semibold text-ink">
              Delete {medication.name} for {member.firstName}? Its schedule and dose history are permanently deleted.
              Saved concerns are kept. This can't be undone.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={deleting} onClick={onDelete}>
                {deleting ? 'Deleting…' : 'Yes, delete'}
              </Button>
              <Button variant="quiet" size="sm" disabled={deleting} onClick={() => setConfirming(false)}>
                Keep
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="quiet" size="sm" className="self-start" onClick={() => setConfirming(true)}>
            Delete medication
          </Button>
        ))}
    </Card>
  )
}

/** A missed dose with its actions, or once marked, "Taken late …". `day` is the dose's day, shown with `showDay`. */
function DoseRow({
  dose,
  medication,
  member,
  day,
  showDay = false,
  onTaken,
}: {
  dose: ScheduledDose
  medication: Medication
  member: Member
  day: string
  showDay?: boolean
  onTaken?: () => void
}) {
  const { members } = useCurrentFamily()
  const dueDay = showDay ? `${formatDate(day, { month: 'short', day: 'numeric' })}, ` : ''
  return (
    <li className="flex flex-col gap-3 rounded-brand border-2 border-danger-400 bg-danger-50 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-label font-bold text-danger-800">
          Due {dueDay}
          {formatTime(dose.dueAt)}
        </p>
        {dose.status === 'missed' && <MissedBadge />}
      </div>
      {dose.status === 'taken' ? (
        <p role="status" className="text-label font-bold text-primary-deep">
          ✓ {takenText(dose, members, day)}
        </p>
      ) : (
        <MissedDoseActions dose={dose} medication={medication} member={member} onTaken={onTaken} />
      )}
    </li>
  )
}

/** Buttons that put each daily dose time on Google Calendar, or download them for Apple or Outlook. */
function CalendarExport({ data, medication, member }: { data: MedicationData; medication: Medication; member: Member }) {
  const events = doseEvents(medication, member, data.schedules)

  // Nothing to repeat: taken as needed, no set times, or already ended
  if (events.length === 0) return null

  const timeLabel = (time: string) => formatTime(`2000-01-01T${time}:00`)

  return (
    <section aria-labelledby="calendar-export-heading" className="flex flex-col gap-4 border-t border-mint-200 pt-5">
      <div className="flex flex-col gap-1.5">
        <h3 id="calendar-export-heading" className="text-tiny font-extrabold text-ink-subtle">
          ADD TO YOUR CALENDAR
        </h3>
        <p className="text-label leading-[1.6] font-semibold text-ink">
          Get a daily reminder on your own calendar
          {medication.endDate ? ` until ${formatDate(medication.endDate)}` : ''}. The label directions are included.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        {events.map((event) => (
          <ButtonLink
            key={event.uid}
            href={googleCalendarUrl(event)}
            target="_blank"
            rel="noopener noreferrer"
            variant="outline"
            size="xl"
            icon={<Icon src={calendarCheckIcon} />}
            className="h-auto min-h-14 w-full py-3 text-center whitespace-normal sm:w-auto sm:self-start"
          >
            {events.length > 1 ? `Add ${timeLabel(event.time)} dose to Google Calendar` : 'Add to Google Calendar'}
            <span className="sr-only"> (opens in a new tab)</span>
          </ButtonLink>
        ))}
        <ButtonLink
          href={icsDataUrl(events)}
          download={icsFileName(medication)}
          variant="outline"
          size="xl"
          icon={<Icon src={calendarDaysIcon} />}
          className="h-auto min-h-14 w-full py-3 text-center whitespace-normal sm:w-auto sm:self-start"
        >
          Download for Apple or Outlook calendar
        </ButtonLink>
      </div>
      <p className="text-caption leading-[1.6] font-semibold text-ink-subtle">
        Google Calendar opens in a new tab. Check the details, then select Save.
        {events.length > 1 && ' Add each dose time separately.'} The download
        {events.length > 1 ? ' has every dose time in one file' : ' is the same reminder'}: open it to add it to
        your calendar.
      </p>
    </section>
  )
}

/** What the countdown can't estimate, and why. */
const noEstimateText: Partial<Record<RefillEstimate['kind'], string>> = {
  'as-needed': 'Taken as needed, so there is no refill countdown.',
  'no-schedule': 'No daily times are set, so there is no refill countdown.',
}

/** The recorded amount left and the refill countdown, with a small form to change the amount. */
function SupplyRow({ medication, estimate }: { medication: Medication; estimate: RefillEstimate }) {
  const { supply } = medication
  const soon = estimate.kind === 'estimate' && estimate.refillSoon
  const save = useUpdateSupply()
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const amount = String(data.get('remaining')).trim()
    const remaining = Number(amount)
    if (!amount || !Number.isFinite(remaining) || remaining < 0) {
      setError('Enter the amount left, 0 or more.')
      return
    }
    setError('')
    save.mutate(
      { id: medication.id, remaining, unit: String(data.get('unit')).trim() },
      { onSuccess: () => setEditing(false) },
    )
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-4 rounded-brand-sm p-4 text-label text-ink',
        soon ? 'border-2 border-warn-400 bg-warn-50' : 'bg-mint-50',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-2">
          {estimate.kind === 'estimate' ? (
            <p className="flex flex-wrap items-center gap-3">
              <span className={cn('text-title font-extrabold', soon ? 'text-warn-800' : 'text-ink')}>
                {daysLeftText(estimate.daysLeft)}
              </span>
              {soon && <RefillSoonBadge />}
            </p>
          ) : (
            !supply && <p className="text-title font-extrabold text-ink">Supply not recorded</p>
          )}
          {supply && (
            <p className="font-semibold">
              Recorded supply: {supply.remaining} {supply.unit} remaining
            </p>
          )}
          {soon && (
            <p className="font-semibold">Ask the pharmacy or care team about a refill before it runs out.</p>
          )}
          {noEstimateText[estimate.kind] && <p className="font-semibold">{noEstimateText[estimate.kind]}</p>}
        </div>
        {!editing && (
          <button
            type="button"
            className={cn(linkClasses, 'text-primary-deep')}
            onClick={() => {
              setError('')
              save.reset()
              setEditing(true)
            }}
          >
            Update supply ↗
          </button>
        )}
      </div>
      {editing && (
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Amount remaining"
              name="remaining"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              defaultValue={supply?.remaining}
              error={error}
              autoFocus
              onChange={() => setError('')}
            />
            <TextField
              label="Unit (optional)"
              name="unit"
              defaultValue={supply?.unit}
              autoComplete="off"
              placeholder="e.g., tablets"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save supply'}
            </Button>
            <Button variant="quiet" size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
          {save.isError && <ErrorState message={saveFailed} />}
        </form>
      )}
    </div>
  )
}

function ConcernsCard({
  member,
  medication,
  medications,
  notes,
}: {
  member: Member
  /** The selected medication, which a new note is filed under */
  medication?: Medication
  medications: Medication[]
  notes: HealthNote[]
}) {
  const { currentMember } = useCurrentFamily()
  const [text, setText] = useState('')
  const save = useAddHealthNote()
  const isSelf = member.id === currentMember.id

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!text.trim() || save.isPending) return
    save.mutate(
      { memberId: member.id, medicationId: medication?.id, text: text.trim() },
      { onSuccess: () => setText('') },
    )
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
                {formatDateTime(note.createdAt)}
                {note.medicationId && ` · ${medications.find((m) => m.id === note.medicationId)?.name}`}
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
        <Button type="submit" size="md" disabled={save.isPending} className="w-full">
          {save.isPending ? 'Saving…' : 'Save issue to discuss'}
        </Button>
        {save.isError && <ErrorState message={saveFailed} />}
      </form>
      <p className="text-micro leading-normal font-semibold text-ink-faint">
        Saving an issue does not notify a clinician.
      </p>
    </Card>
  )
}

function CareTeamCard({ member, contacts }: { member: Member; contacts: CareContact[] }) {
  const theirs = contacts.filter((c) => c.memberIds.includes(member.id))

  return (
    <Card tone="tint" size="panel" className="gap-5">
      <div className="flex items-center gap-2.5">
        <Icon src={stethoscopeIcon} />
        <h2 className="text-body-lg leading-normal font-bold text-ink">Questions? Ask your care team.</h2>
      </div>
      {theirs.length === 0 && (
        <p className="text-caption font-semibold text-ink-soft">
          No care team contact saved for {member.firstName} yet.
        </p>
      )}
      {theirs.map((contact) => (
        <div key={contact.id} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.75">
            <p className="text-label font-bold text-ink">{contact.name}</p>
            <p className="text-caption leading-[1.6] font-semibold text-ink-soft">
              {contact.role || 'Role not recorded'}
              <br />
              {contact.phone || 'Phone not recorded'}
            </p>
          </div>
          {contact.phone && (
            <ButtonLink
              href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
              size="md"
              icon={<Icon src={phoneIcon} />}
              className="w-full"
              aria-label={`Call ${contact.name}`}
            >
              Contact care team
            </ButtonLink>
          )}
        </div>
      ))}
      <p className="text-micro leading-[1.6] font-semibold text-ink-soft">
        For urgent or severe symptoms, contact local emergency services. Don't wait for an app response.
      </p>
    </Card>
  )
}
