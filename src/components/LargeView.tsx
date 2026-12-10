import { useEffect, useState } from 'react'
import { setLargeView, type PersonChoice } from '../hooks/useLargeView'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { useMarkDoseTaken, useUndoDoseTaken } from '../hooks/useMedications'
import { useNow } from '../hooks/useNow'
import { cn } from '../lib/cn'
import { dosesOn, isActiveMedication, type DoseTaken, type MedicationData } from '../lib/medications'
import type { Medication, Member, ScheduledDose } from '../types/models'
import { MissedBadge } from './MissedDose'
import NudgeBanner from './NudgeBanner'
import PersonPicker from './PersonPicker'
import TakenCapsule from './TakenCapsule'
import PersonTag from './ui/PersonTag'

/**
 * Family overview's large view, for older adults: the chosen person's doses
 * today as big cards with "I took it" and a short Undo, and nothing else (the
 * sidebar is hidden too). A coordinator can leave it open on a tablet for
 * someone without a login. Every piece of text is 20px or larger.
 */

/** How long "Undo" stays after tapping "I took it". */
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
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-6 sm:px-8 sm:py-8">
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

        <main aria-labelledby="large-view-heading" className="flex flex-col gap-6">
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

/** Today's doses for one person, or everyone when `member` is undefined; as-needed medications after. */
function TodayDoses({ data, member, now }: { data: MedicationData; member?: Member; now: Date }) {
  const { members } = useCurrentFamily()
  const includes = (medication: Medication) => !member || medication.memberId === member.id
  const doses = dosesOn(data, now, now).flatMap((dose) => {
    const medication = data.medications.find((m) => m.id === dose.medicationId)!
    const owner = members.find((m) => m.id === medication.memberId)
    return owner && includes(medication) ? [{ dose, medication, owner }] : []
  })
  const asNeeded = data.medications.filter((m) => includes(m) && m.asNeeded && isActiveMedication(m))
  const ownerOf = (medication: Medication) => members.find((m) => m.id === medication.memberId)

  return (
    <>
      {doses.length === 0 ? (
        <p className="rounded-card bg-white p-6 text-lead font-bold text-ink">
          No medicines are scheduled for {member ? member.firstName : 'anyone'} today.
        </p>
      ) : (
        <ul className="grid gap-5 landscape:md:grid-cols-2">
          {doses.map(({ dose, medication, owner }) => (
            <DoseCard key={dose.id} dose={dose} medication={medication} member={owner} showPerson={!member} />
          ))}
        </ul>
      )}
      {asNeeded.length > 0 && (
        <div className="flex flex-col gap-2 rounded-card bg-white p-6">
          <h2 className="text-lead font-extrabold text-ink">Only when needed</h2>
          <ul className="flex flex-col gap-2">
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

function DoseCard({
  dose,
  medication,
  member,
  showPerson,
}: {
  dose: ScheduledDose
  medication: Medication
  member: Member
  showPerson: boolean
}) {
  const { members } = useCurrentFamily()
  const take = useMarkDoseTaken()
  const undo = useUndoDoseTaken()
  // Set by tapping "I took it", so the capsule closes at once, before the save comes back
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

  const taken = dose.status === 'taken' || tapped !== null
  const missed = !taken && dose.status === 'missed'
  const takenAt = dose.takenAt ?? tapped?.at
  const late = dose.status === 'taken' ? dose.late : tapped?.late
  const logger = dose.status === 'taken' && dose.takenBy && members.find((m) => m.id === dose.takenBy)
  const what = `${member.firstName}'s ${formatTime(dose.dueAt)} ${medication.name}`

  return (
    <li
      className={cn(
        'flex flex-col gap-5 rounded-card border-3 p-6',
        taken ? 'border-primary bg-mint-50' : missed ? 'border-danger-400 bg-danger-50' : 'border-mint-line bg-white',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-headline-xs font-extrabold text-ink">
          <time dateTime={dose.dueAt}>{formatTime(dose.dueAt)}</time>
        </p>
        {missed && <MissedBadge size="lg" />}
        {!taken && dose.status === 'due' && (
          <span className="rounded-full border-2 border-primary-deep bg-white px-4 py-1.5 font-extrabold text-primary-deep">
            Time to take
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {showPerson && <PersonTag name={member.firstName} color={member.calendarColor} size="lg" />}
        <h2 className="text-title-lg font-extrabold text-ink">
          {[medication.name, medication.strength].filter(Boolean).join(' ')}
        </h2>
        {medication.dose && <p className="text-lead font-bold text-ink">Take {medication.dose}</p>}
      </div>
      {medication.label && <p className="leading-normal text-ink">{medication.label}</p>}

      {taken ? (
        <div className="flex flex-col gap-4">
          <div>
            <TakenCapsule label={`${late ? 'Taken late' : 'Taken'} at ${formatTime(takenAt!)}`} animate={tapped !== null} />
            {logger && logger.id !== member.id && (
              <p className="text-title font-bold text-ink">Logged by {logger.firstName}</p>
            )}
          </div>
          {undoable && (
            <div className="flex flex-col gap-2">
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
                className={bigOutlineButton}
              >
                {undo.isPending ? 'Undoing…' : 'Undo'}
                <span className="sr-only"> taking {what}</span>
              </button>
              <p className="text-title text-ink">Tapped by mistake? Undo is here for {UNDO_SECONDS} seconds.</p>
            </div>
          )}
          {undo.isError && (
            <p role="alert" className="font-bold text-danger-800">
              Couldn't undo. Check the internet connection and try again.
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <button
            type="button"
            disabled={take.isPending}
            onClick={() => {
              setTapped({ at: new Date().toISOString(), late: dose.status === 'missed' })
              take.mutate(
                { medicationId: medication.id, dueAt: dose.dueAt },
                // If it didn't save, the button comes back with the error under it
                { onSuccess: (result) => setUndoable(result), onError: () => setTapped(null) },
              )
            }}
            className={cn(
              'min-h-16 w-full rounded-full bg-primary-deep px-6 text-2xl font-extrabold text-white hover:brightness-110 disabled:opacity-60',
              focusRing,
            )}
          >
            I took it<span className="sr-only">: {what}</span>
          </button>
          {take.isError && (
            <p role="alert" className="font-bold text-danger-800">
              That didn't save. Check the internet connection and try again.
            </p>
          )}
        </div>
      )}
    </li>
  )
}
