import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import heartIcon from '../assets/icons/heart.svg'
import messageCircleHeartIcon from '../assets/icons/message-circle-heart-white.svg'
import DoseSections from '../components/DoseSections'
import LargeView from '../components/LargeView'
import NudgeBanner from '../components/NudgeBanner'
import { MissedBadge, MissedDoseActions, MissedIcon } from '../components/MissedDose'
import PersonPicker from '../components/PersonPicker'
import { RefillSoonBadge } from '../components/RefillStatus'
import Avatar from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import Capsule from '../components/ui/Capsule'
import Card from '../components/ui/Card'
import EmptyScreen from '../components/ui/EmptyScreen'
import Icon from '../components/ui/Icon'
import PersonTag from '../components/ui/PersonTag'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/QueryState'
import TextAreaField from '../components/ui/TextAreaField'
import { dateKey } from '../lib/dates'
import type { CheckIn, Medication, Member } from '../types/models'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { setLargeView, useChosenPerson, useLargeView, type PersonChoice } from '../hooks/useLargeView'
import { useMemberActivity, useSendCheckIn } from '../hooks/useFamilyManagement'
import { useMedications } from '../hooks/useMedications'
import { useNow } from '../hooks/useNow'
import { cn } from '../lib/cn'
import { fullName } from '../lib/family'
import { initials } from '../lib/initials'
import { personColor } from '../lib/personColor'
import {
  dosesOn,
  isActiveMedication,
  MISSED_AFTER_MINUTES,
  missedOrLateDoses,
  takenText,
  type MedicationData,
} from '../lib/medications'
import { checkInNudgeMessage, nudgeConfirmation } from '../lib/nudge'
import { useSendNudge } from '../hooks/useNudges'
import { daysLeftText, refillsDueSoon } from '../lib/refill'

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

const linkClasses =
  'rounded-sm text-caption font-bold text-primary-deep underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

function greeting(date: Date) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/** Today's doses with their medication and person, in time order. */
function dosesToday(data: MedicationData, members: Member[], now: Date) {
  return dosesOn(data, now, now).flatMap((dose) => {
    const medication = data.medications.find((m) => m.id === dose.medicationId)!
    const member = members.find((m) => m.id === medication.memberId)
    return member ? [{ ...dose, medication, member }] : []
  })
}

type Dose = ReturnType<typeof dosesToday>[number]
type Query = { isPending: boolean; refetch: () => unknown }

export default function FamilyOverviewPage() {
  const { family, members, currentMember } = useCurrentFamily()
  const medications = useMedications()
  const activity = useMemberActivity()
  const now = useNow()
  const [writing, setWriting] = useState(false)
  const [sent, setSent] = useState(false)
  const largeView = useLargeView()
  const [person, choosePerson] = useChosenPerson(family.id, members)

  const doses = medications.data && dosesToday(medications.data, members, now)
  // The person buttons narrow Today's progress and doses to one person
  const shownDoses = person === 'all' ? doses : doses?.filter((dose) => dose.member.id === person)

  if (largeView) {
    return <LargeView data={medications.data} query={medications} person={person} onChoose={choosePerson} />
  }

  return (
    <div className="flex flex-col gap-10 px-5 py-8 md:p-10">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2.5">
          <h1 className="text-title-lg font-extrabold text-ink sm:text-headline-xs">
            {greeting(now)}, {currentMember.firstName}
          </h1>
          <p className="text-body-lg leading-[1.6] font-semibold text-primary">
            A little overview of the people you care about.
          </p>
        </div>
        <Button
          size="md"
          icon={<Icon src={messageCircleHeartIcon} />}
          aria-expanded={writing}
          onClick={() => {
            setSent(false)
            setWriting((value) => !value)
          }}
        >
          Send a check-in
        </Button>
      </div>

      {writing && (
        <CheckInForm
          onCancel={() => setWriting(false)}
          onSent={() => {
            setWriting(false)
            setSent(true)
          }}
        />
      )}
      <p role="status" className="text-label font-bold text-primary empty:hidden">
        {sent && 'Your check-in was shared with your family.'}
      </p>

      <NudgeBanner memberIds={[currentMember.id]} />

      {/* Phones: one column, in this order. 1024px and wider: Today on the left (wider),
          Needs attention above Family check-ins on the right. */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-8">
        {medications.data && (
          <div className="lg:col-start-2 lg:row-start-1">
            <NeedsAttention data={medications.data} now={now} />
          </div>
        )}

        <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <TodaySection
            query={medications}
            data={medications.data}
            doses={shownDoses}
            person={person}
            onChoose={choosePerson}
            now={now}
          />
        </div>

        <div className="lg:col-start-2 lg:row-start-2">
          <FamilyCheckIns
            query={activity}
            checkIns={activity.data?.checkIns}
            onWrite={() => {
              setSent(false)
              setWriting(true)
            }}
          />
        </div>
      </div>

      <p className="text-micro leading-normal font-semibold text-primary">
        CareCapsule does not provide medical advice. Contact your care team with medication questions.
      </p>
    </div>
  )
}

/** Turns on the large view: big dose cards for the chosen person, with no other sections or sidebar. */
function LargeViewSwitch() {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={false}
      onClick={() => setLargeView(true)}
      className="flex min-h-14 items-center gap-3 rounded-full border-3 border-primary bg-white px-5 text-body-lg font-extrabold text-primary-deep hover:bg-mint-50 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <span aria-hidden="true" className="flex h-7 w-12 items-center rounded-full bg-mint-300 p-1">
        <span className="size-5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)]" />
      </span>
      Large view
    </button>
  )
}

/** A short message from the signed-in member. */
function CheckInForm({ onSent, onCancel }: { onSent: () => void; onCancel: () => void }) {
  const save = useSendCheckIn()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (save.isPending) return
    if (!message.trim()) {
      setError('Write a few words first.')
      return
    }
    save.mutate(message.trim(), { onSuccess: onSent })
  }

  return (
    <Card tone="soft" size="panel">
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextAreaField
          label="Your check-in"
          value={message}
          onChange={(event) => {
            setMessage(event.target.value)
            setError('')
          }}
          error={error}
          rows={2}
          maxLength={280}
          autoFocus
          placeholder="e.g., Morning meds taken. Feeling good!"
        />
        <p className="text-micro font-semibold text-ink-subtle">
          Everyone in your family can read this. No notification is sent.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Share check-in'}
          </Button>
          <Button variant="quiet" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        </div>
        {save.isError && <ErrorState message="Your check-in didn't save. Check your connection and try again." />}
      </form>
    </Card>
  )
}

function SectionLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={cn(linkClasses, 'self-start')}>
      {children}
    </Link>
  )
}

/** Shown in place of a section whose data hasn't arrived. */
function Waiting({ query, what }: { query: Query; what: string }) {
  return query.isPending ? (
    <LoadingState label={`Loading ${what}…`} />
  ) : (
    <ErrorState message={`We couldn't load ${what}.`} onRetry={() => void query.refetch()} />
  )
}

/** Missed doses and medications running low; one calm line when there's nothing to act on. */
function NeedsAttention({ data, now }: { data: MedicationData; now: Date }) {
  const { members } = useCurrentFamily()
  // Doses marked here stay listed as "Taken late", so the button doesn't just vanish
  const [justTaken, setJustTaken] = useState<string[]>([])
  const today = dateKey(now)
  const withMember = <T extends { medication: Medication }>(item: T) => {
    const member = members.find((m) => m.id === item.medication.memberId)
    return member ? [{ ...item, member }] : []
  }
  const missed = missedOrLateDoses(data, now)
    .filter((dose) => dose.status === 'missed' || justTaken.includes(dose.id))
    .flatMap((dose) => withMember({ dose, medication: data.medications.find((m) => m.id === dose.medicationId)! }))
  const due = refillsDueSoon(data).flatMap(withMember)
  if (missed.length === 0 && due.length === 0) {
    return (
      <p className="flex items-center gap-3 rounded-tile bg-mint-50 px-5 py-4 text-body-lg font-bold text-primary-deep">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0">
          <circle cx="12" cy="12" r="12" className="fill-primary-deep" />
          <path d="M7 12.5l3.5 3.5L17 9" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        Everyone's on track today.
      </p>
    )
  }

  return (
    <section
      aria-labelledby="needs-attention-heading"
      className={cn(
        'flex flex-col gap-6 rounded-card border-2 bg-white p-6 md:p-7',
        missed.length > 0 ? 'border-danger-400' : 'border-warn-400',
      )}
    >
      <h2 id="needs-attention-heading" className="text-title font-extrabold text-ink">
        Needs attention
      </h2>

      {missed.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <h3 className="flex items-center gap-2 font-display text-body-xl leading-normal font-extrabold text-danger-800">
              <MissedIcon />
              Missed doses
            </h3>
            <p className="text-body leading-normal font-semibold text-ink">
              Not logged within {MISSED_AFTER_MINUTES} minutes of the scheduled time, today or yesterday. If it was
              taken, mark it so the family knows.
            </p>
          </div>
          <ul className="flex flex-col gap-3">
            {missed.map(({ dose, medication, member }) => (
              <li
                key={dose.id}
                className="flex flex-col gap-3 rounded-brand border-2 border-danger-400 bg-danger-50 px-4 py-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <PersonTag name={member.firstName} color={member.calendarColor} />
                    <p className="text-body-lg leading-normal font-bold text-ink">{medication.name}</p>
                    <p className="text-body leading-normal font-bold text-danger-800">
                      Due {formatTime(dose.dueAt)} {dateKey(new Date(dose.dueAt)) === today ? 'today' : 'yesterday'}
                    </p>
                  </div>
                  {dose.status === 'missed' && <MissedBadge />}
                </div>
                {dose.status === 'taken' ? (
                  <p role="status" className="text-body leading-normal font-bold text-primary-deep">
                    ✓ {takenText(dose, members, dateKey(new Date(dose.dueAt)))}
                  </p>
                ) : (
                  <MissedDoseActions
                    dose={dose}
                    medication={medication}
                    member={member}
                    onTaken={() => setJustTaken((ids) => [...ids, dose.id])}
                  />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {due.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <h3 className="font-display text-body-xl leading-normal font-extrabold text-warn-800">Running low</h3>
            <p className="text-body leading-normal font-semibold text-ink">
              {due.length === 1 ? 'This medication runs' : 'These medications run'} out within a week at the
              scheduled doses. Ask the pharmacy or care team about a refill.
            </p>
          </div>
          <ul className="flex flex-col gap-3">
            {due.map(({ medication, member, daysLeft }) => (
              <li
                key={medication.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-brand bg-warn-50 px-4 py-3.5"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <PersonTag name={member.firstName} color={member.calendarColor} />
                  <p className="text-body-lg leading-normal font-bold text-ink">{medication.name}</p>
                  <p className="text-body leading-normal font-bold text-warn-800">{daysLeftText(daysLeft)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <RefillSoonBadge />
                  <Link
                    to={`/medications?member=${member.id}&medication=${medication.id}`}
                    className="rounded-sm text-label font-bold text-primary-deep underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    See details →<span className="sr-only"> for {member.firstName}'s {medication.name}</span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

/**
 * Today's doses: the person buttons and Large view switch, then the capsule progress row with
 * "N of M taken" as the header, then the Morning, Afternoon and Evening sections.
 */
function TodaySection({
  query,
  data,
  doses,
  person,
  onChoose,
  now,
}: {
  query: Query
  data?: MedicationData
  doses?: Dose[]
  person: PersonChoice
  onChoose: (id: PersonChoice) => void
  now: Date
}) {
  const { members } = useCurrentFamily()
  const today = dateKey(now)
  const chosen = members.find((m) => m.id === person)
  const asNeeded = (data?.medications ?? []).filter(
    (m) => m.asNeeded && isActiveMedication(m) && (person === 'all' || m.memberId === person),
  )
  const summary = doses ? `${doses.filter((dose) => dose.status === 'taken').length} of ${doses.length} taken` : ''

  return (
    <Card size="panel" className="gap-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-title-lg font-extrabold text-ink">Today</h2>
        <p className="text-base font-semibold text-ink-soft">
          {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <PersonPicker members={members} value={person} onChange={onChoose} />
        <LargeViewSwitch />
      </div>

      {!doses ? (
        <Waiting query={query} what="today's doses" />
      ) : doses.length === 0 ? (
        <EmptyState>No doses are scheduled for {chosen ? chosen.firstName : 'anyone'} today.</EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-tile bg-mint-50 p-5">
            <div role="group" aria-label={summary} className="flex flex-wrap items-start gap-2">
              {doses.map((dose) =>
                dose.status === 'missed' ? (
                  <span key={dose.id} className="flex flex-col items-center gap-1">
                    <Capsule variant="missed" className="w-9" />
                    <span className="text-base font-extrabold text-danger-800">Missed</span>
                  </span>
                ) : (
                  <Capsule key={dose.id} variant={dose.status === 'taken' ? 'taken' : 'upcoming'} className="w-9" />
                ),
              )}
            </div>
            <p aria-hidden="true" className="text-title-lg font-extrabold text-ink">
              {summary}
            </p>
          </div>
          <DoseSections
            doses={doses.map((dose) => ({ dose, medication: dose.medication, member: dose.member }))}
            members={members}
            day={today}
          />
        </>
      )}

      {asNeeded.map((medication) => {
        const member = members.find((m) => m.id === medication.memberId)
        return (
          <p key={medication.id} className="text-base leading-normal font-semibold text-ink-soft">
            {member?.firstName}'s {medication.name} is listed as needed and has no scheduled time.
          </p>
        )
      })}

      <SectionLink to="/calendar">Open the family calendar →</SectionLink>
    </Card>
  )
}

/** How many check-ins show before "See all" */
const LATEST_CHECK_INS = 3

/** Today's check-ins as a message feed, newest first: the latest 3, then "See all". `onWrite` opens the check-in form. */
function FamilyCheckIns({ query, checkIns, onWrite }: { query: Query; checkIns?: CheckIn[]; onWrite: () => void }) {
  const { members, currentMember, withoutLogin } = useCurrentFamily()
  const nudge = useSendNudge()
  const [nudged, setNudged] = useState('')
  const [showAll, setShowAll] = useState(false)
  const newestFirst = [...(checkIns ?? [])].sort((a, b) => b.sentAt.localeCompare(a.sentAt))
  const shown = showAll ? newestFirst : newestFirst.slice(0, LATEST_CHECK_INS)
  const checkedIn = new Set(checkIns?.map((c) => c.memberId))
  // People without a login can't check in, and you don't nudge yourself
  const waitingOn = members.filter(
    (m) => m.id !== currentMember.id && !withoutLogin.includes(m.id) && !checkedIn.has(m.id),
  )

  return (
    <Card size="panel" className="gap-5">
      <div className="flex items-start justify-between">
        <h2 className="text-title-lg font-extrabold text-ink">Family check-ins</h2>
        <Icon src={heartIcon} />
      </div>

      {!checkIns ? (
        <Waiting query={query} what="check-ins" />
      ) : (
        <>
          {checkIns.length === 0 ? (
            <EmptyScreen
              drawing="fridge"
              title="No check-ins yet today"
              action={
                <Button size="xl" onClick={onWrite}>
                  Send a check-in
                </Button>
              }
              className="py-2"
            >
              Let the family know how things are going. A short "all good" goes a long way.
            </EmptyScreen>
          ) : (
            <ul id="check-in-feed" className="flex max-w-3xl flex-col gap-4">
              {shown.map((checkIn) => {
                  const member = members.find((m) => m.id === checkIn.memberId)
                  if (!member) return null
                  // Name and time in their color's shade on its tint, message in ink: both pass AA
                  const { shade, tint } = personColor(member.calendarColor)
                  return (
                    <li key={checkIn.id} className="flex items-start gap-2.5">
                      <Avatar initials={initials(fullName(member))} color={member.calendarColor} size="md" />
                      <div
                        style={{ backgroundColor: tint }}
                        className="flex min-w-0 flex-1 flex-col gap-1 rounded-tile rounded-tl-sm px-4 py-3"
                      >
                        <p style={{ color: shade }} className="text-caption">
                          <span className="font-extrabold">{member.id === currentMember.id ? 'You' : member.firstName}</span>
                          <span className="font-semibold">
                            {' · '}
                            <time dateTime={checkIn.sentAt}>{formatTime(checkIn.sentAt)}</time>
                          </span>
                        </p>
                        <p className="text-base leading-normal font-semibold wrap-break-word text-ink">{checkIn.message}</p>
                      </div>
                    </li>
                  )
                })}
            </ul>
          )}
          {newestFirst.length > LATEST_CHECK_INS && (
            <button
              type="button"
              aria-expanded={showAll}
              aria-controls="check-in-feed"
              onClick={() => setShowAll((value) => !value)}
              className="self-start rounded-sm text-base font-bold text-primary-deep underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {showAll ? 'Show the latest 3' : `See all ${newestFirst.length} check-ins`}
            </button>
          )}
          {waitingOn.map((member) => (
            <button
              key={member.id}
              type="button"
              disabled={nudge.isPending}
              onClick={() =>
                nudge.mutate(
                  { toMemberId: member.id, message: checkInNudgeMessage },
                  { onSuccess: () => setNudged(member.firstName) },
                )
              }
              className="self-start rounded-sm text-left text-caption font-bold text-cobalt underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt"
            >
              {member.firstName} hasn't checked in yet · Send a nudge
            </button>
          ))}
          {nudge.isError && <ErrorState message="That nudge didn't send. Check your connection and try again." />}
          <p role="status" className="rounded-brand-sm bg-mint-50 p-3 text-caption font-semibold text-ink empty:hidden">
            {nudged && nudgeConfirmation(nudged)}
          </p>
        </>
      )}

      <SectionLink to="/manage">See your family →</SectionLink>
    </Card>
  )
}
