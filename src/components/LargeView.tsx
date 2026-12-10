import { useEffect, useId, useState } from 'react'
import { setLargeView, type PersonChoice } from '../hooks/useLargeView'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { useMarkDoseTaken, useUndoDoseTaken } from '../hooks/useMedications'
import { useNow } from '../hooks/useNow'
import { cn } from '../lib/cn'
import { dayPartOrder, dayParts, partOfDay, type DayPart } from '../lib/dayParts'
import { dosesOn, isActiveMedication, type DoseTaken, type MedicationData } from '../lib/medications'
import type { Medication, Member, ScheduledDose } from '../types/models'
import DayPartIcon from './DayPartIcon'
import { MissedBadge } from './MissedDose'
import NudgeBanner from './NudgeBanner'
import PersonPicker from './PersonPicker'
import TakenCapsule from './TakenCapsule'
import PersonTag from './ui/PersonTag'

/**
 * Family overview's large view, for older adults: the chosen person's doses
 * today as a compact checklist under Morning, Afternoon and Evening, each row
 * with a big round check button and a short Undo, and any unseen nudges above
 * it; nothing else (the sidebar is hidden too). A coordinator can leave it open on a tablet for
 * someone without a login. Every piece of text is 20px or larger.
 */

/** How long "Undo" stays after tapping the check button. */
const UNDO_SECONDS = 10

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

const focusRing = 'focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary'

const bigOutlineButton = cn(
  'min-h-16 rounded-full border-3 border-primary-deep bg-white px-6 text-title-lg font-extrabold text-primary-deep hover:bg-mint-100 disabled:opacity-60',
  focusRing,
)

export default function LargeView({
  data,
  query,
  person,
  onChoose,
}: {
  data?: MedicationData
  query: { isPending: boolean; refetch: () => unknown }
  person: PersonChoice
  onChoose: (id: PersonChoice) => void
}) {
  const { members, currentMember, withoutLogin } = useCurrentFamily()
  const now = useNow()
  const member = members.find((m) => m.id === person)

  return (
    <div className="min-h-screen bg-canvas text-title text-ink">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-5 sm:px-8 sm:py-6">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <button type="button" onClick={() => setLargeView(false)} className={bigOutlineButton}>
            Exit large view
          </button>
          <p className="font-bold text-ink">
            {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            {' · '}
            {now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
          </p>
        </header>

        {/* Nudges for the person on screen; with "Everyone", yours and those of anyone without a login */}
        <NudgeBanner memberIds={member ? [member.id] : [currentMember.id, ...withoutLogin]} large />

        <PersonPicker members={members} value={person} onChange={onChoose} large />

        <main aria-labelledby="large-view-heading" className="flex flex-col gap-4">
          <h1 id="large-view-heading" className="text-headline-xs font-extrabold text-ink">
            {member ? `${member.firstName}'s medicines today` : "Everyone's medicines today"}
          </h1>
          {!data ? (
            query.isPending ? (
              <p role="status" className="font-bold text-ink">
                Loading today's medicines…
              </p>
            ) : (
              <div role="alert" className="flex flex-col items-start gap-4">
                <p className="font-bold text-danger-800">
                  We couldn't load today's medicines. Check the internet connection.
                </p>
                <button type="button" onClick={() => void query.refetch()} className={bigOutlineButton}>
                  Try again
                </button>
              </div>
            )
          ) : (
            <TodayDoses data={data} member={member} now={now} />
          )}
        </main>
      </div>
    </div>
  )
}

/**
 * Today's doses for one person, or everyone when `member` is undefined, as a compact checklist
 * under Morning, Afternoon and Evening (empty parts hidden); as-needed medications after.
 * On a landscape tablet the parts sit side by side so a whole day fits without scrolling.
 */
function TodayDoses({ data, member, now }: { data: MedicationData; member?: Member; now: Date }) {
  const { members } = useCurrentFamily()
  const includes = (medication: Medication) => !member || medication.memberId === member.id
  const doses = dosesOn(data, now, now)
    .flatMap((dose) => {
      const medication = data.medications.find((m) => m.id === dose.medicationId)!
      const owner = members.find((m) => m.id === medication.memberId)
      return owner && includes(medication) ? [{ dose, medication, owner }] : []
    })
    .sort((a, b) => a.dose.dueAt.localeCompare(b.dose.dueAt))
  const asNeeded = data.medications.filter((m) => includes(m) && m.asNeeded && isActiveMedication(m))
  const ownerOf = (medication: Medication) => members.find((m) => m.id === medication.memberId)

  return (
    <>
      {doses.length === 0 ? (
        <p className="rounded-card bg-white p-6 text-lead font-bold text-ink">
          No medicines are scheduled for {member ? member.firstName : 'anyone'} today.
        </p>
      ) : (
        <div className="grid items-start gap-4 landscape:lg:grid-cols-[repeat(auto-fit,minmax(24rem,1fr))]">
          {dayPartOrder.map((part) => {
            const items = doses.filter(({ dose }) => partOfDay(dose.dueAt) === part)
            if (items.length === 0) return null
            const { name, range, tint, text } = dayParts[part]
            const headingId = `large-view-${part}`
            return (
              <section key={part} aria-labelledby={headingId} className={cn('rounded-tile px-4 pt-3 pb-1', tint)}>
                <h2 id={headingId} className={cn('flex items-center gap-2.5 font-sans', text)}>
                  <DayPartIcon part={part} className="size-6" />
                  <span className="text-title-lg font-extrabold">{name}</span>
                  <span className="text-title font-bold">{range}</span>
                </h2>
                <ul>
                  {items.map(({ dose, medication, owner }) => (
                    <DoseRow
                      key={dose.id}
                      dose={dose}
                      medication={medication}
                      member={owner}
                      showPerson={!member}
                      part={part}
                    />
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}
      {asNeeded.length > 0 && (
        <div className="flex flex-col gap-2 rounded-tile bg-white px-4 py-3">
          <h2 className="font-sans text-title-lg font-extrabold text-ink">Only when needed</h2>
          <ul className="flex flex-col gap-1">
            {asNeeded.map((medication) => (
              <li key={medication.id}>
                {!member && `${ownerOf(medication)?.firstName ?? ''}: `}
                <span className="font-bold">{medication.name}</span>
                {medication.label && ` · ${medication.label}`}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

/**
 * One dose as a checklist row (about 72px tall): time, medication and strength, dose,
 * and a large round check button on the right. Missed rows show "Missed"; taken rows
 * show the closed capsule and the time, with Undo for 10 seconds. "Details" opens the
 * label directions.
 */
function DoseRow({
  dose,
  medication,
  member,
  showPerson,
  part,
}: {
  dose: ScheduledDose
  medication: Medication
  member: Member
  showPerson: boolean
  part: DayPart
}) {
  const { members } = useCurrentFamily()
  const take = useMarkDoseTaken()
  const undo = useUndoDoseTaken()
  const [showDetails, setShowDetails] = useState(false)
  const detailsId = useId()
  // Set by tapping the check, so the capsule closes at once, before the save comes back
  const [tapped, setTapped] = useState<{ at: string; late: boolean } | null>(null)
  // What this tap logged, while "Undo" is still offered
  const [undoable, setUndoable] = useState<DoseTaken | null>(null)

  // Once the saved dose shows as taken, let the live data take over again (so an undo from
  // another device brings the button back); by then the animation has finished
  useEffect(() => {
    if (!tapped || dose.status !== 'taken') return
    const timer = setTimeout(() => setTapped(null), 1000)
    return () => clearTimeout(timer)
  }, [tapped, dose.status])

  useEffect(() => {
    if (!undoable) return
    const timer = setTimeout(() => setUndoable(null), UNDO_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [undoable])

  const { text, line } = dayParts[part]
  const taken = dose.status === 'taken' || tapped !== null
  const missed = !taken && dose.status === 'missed'
  const takenAt = dose.takenAt ?? tapped?.at
  const late = dose.status === 'taken' ? dose.late : tapped?.late
  const logger = dose.status === 'taken' && dose.takenBy && members.find((m) => m.id === dose.takenBy)
  const time = formatTime(dose.dueAt)
  const what = `${showPerson ? `${member.firstName}'s ` : ''}${medication.name} ${time}`
  const hasDetails = Boolean(medication.label || (logger && logger.id !== member.id))

  return (
    <li className={cn('flex flex-col gap-2 border-t py-2 first:border-t-0', line)}>
      <div className="flex min-h-18 flex-wrap items-center gap-x-4 gap-y-2">
        <time dateTime={dose.dueAt} className="w-24 shrink-0 font-extrabold text-ink">
          {time}
        </time>
        <div className="flex min-w-0 flex-1 basis-48 flex-col">
          <p className="font-extrabold break-words text-ink">
            {[medication.name, medication.strength].filter(Boolean).join(' ')}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {missed && <MissedBadge size="lg" />}
            {showPerson && <PersonTag name={member.firstName} color={member.calendarColor} size="lg" />}
            {medication.dose && <span className={cn('font-bold', text)}>Take {medication.dose}</span>}
            {hasDetails && (
              <button
                type="button"
                aria-expanded={showDetails}
                aria-controls={detailsId}
                onClick={() => setShowDetails((value) => !value)}
                className={cn('flex items-center gap-1 rounded-sm font-bold underline underline-offset-4', text, focusRing)}
              >
                Details<span className="sr-only"> for {what}</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={cn('size-5 transition-transform', showDetails && 'rotate-180')}
                >
                  <path d="M5 7.5l5 5 5-5" />
                </svg>
              </button>
            )}
          </div>
        </div>

        <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-3">
          {taken ? (
            <>
              <TakenCapsule
                compact
                label={`${late ? 'Taken late' : 'Taken'} ${formatTime(takenAt!)}`}
                animate={tapped !== null}
              />
              {undoable && (
                <button
                  type="button"
                  disabled={undo.isPending}
                  onClick={() =>
                    undo.mutate(undoable, {
                      onSuccess: () => {
                        setUndoable(null)
                        setTapped(null)
                      },
                    })
                  }
                  className={cn(
                    'min-h-14 rounded-full border-3 border-primary-deep bg-white px-5 text-title font-extrabold text-primary-deep hover:bg-mint-100 disabled:opacity-60',
                    focusRing,
                  )}
                >
                  {undo.isPending ? 'Undoing…' : 'Undo'}
                  <span className="sr-only"> marking {what} as taken</span>
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={take.isPending}
                aria-label={`Mark ${what} as taken`}
                onClick={() => {
                  setTapped({ at: new Date().toISOString(), late: dose.status === 'missed' })
                  take.mutate(
                    { medicationId: medication.id, dueAt: dose.dueAt },
                    // If it didn't save, the button comes back with the error under the row
                    { onSuccess: (result) => setUndoable(result), onError: () => setTapped(null) },
                  )
                }}
                className={cn(
                  'flex size-16 shrink-0 items-center justify-center rounded-full border-3 border-primary-deep transition disabled:opacity-60',
                  // Due or missed: filled, so what needs doing now stands out; later doses outlined
                  dose.status === 'upcoming'
                    ? 'bg-white text-primary-deep hover:bg-mint-100'
                    : 'bg-primary-deep text-white hover:brightness-110',
                  focusRing,
                )}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-8"
                >
                  <path d="M4 12.5l5 5L20 6.5" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>

      <div id={detailsId} hidden={!showDetails} className="flex-col gap-1 pb-2 pl-28 max-sm:pl-0 [&:not([hidden])]:flex">
        {medication.label && <p className="leading-normal text-ink">{medication.label}</p>}
        {logger && logger.id !== member.id && <p className={cn('font-bold', text)}>Logged by {logger.firstName}</p>}
      </div>

      {take.isError && (
        <p role="alert" className="pb-2 font-bold text-danger-800">
          That didn't save. Check the internet connection and try again.
        </p>
      )}
      {undo.isError && (
        <p role="alert" className="pb-2 font-bold text-danger-800">
          Couldn't undo. Check the internet connection and try again.
        </p>
      )}
    </li>
  )
}
