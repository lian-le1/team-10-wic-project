import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { MissedBadge } from '../components/MissedDose'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { useMarkDoseTaken, useMedications, useUndoDoseTaken } from '../hooks/useMedications'
import { useNow } from '../hooks/useNow'
import { cn } from '../lib/cn'
import { dosesOn, isActiveMedication, type DoseTaken, type MedicationData } from '../lib/medications'
import type { Medication, Member, ScheduledDose } from '../types/models'

/**
 * A large, simple view of one person's doses today, for older adults. A
 * coordinator can leave it open on a tablet for someone without a login.
 * Every piece of text is 20px or larger. It updates live through RequireMember.
 */

/** How long "Undo" stays after tapping "I took it". */
const UNDO_SECONDS = 10

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

const focusRing = 'focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary'

/** The last person picked, per family, so a tablet left on this screen keeps showing them. */
function useRememberedMember(familyId: string, members: Member[], fallback: string) {
  const storageKey = `carecapsule:today-member:${familyId}`
  const [picked, setPicked] = useState(() => {
    try {
      return localStorage.getItem(storageKey)
    } catch {
      return null
    }
  })
  const memberId = members.some((m) => m.id === picked) ? picked! : fallback
  const pick = (id: string) => {
    setPicked(id)
    try {
      localStorage.setItem(storageKey, id)
    } catch {
      // Private browsing can refuse storage; the choice still holds until the page closes
    }
  }
  return [memberId, pick] as const
}

export default function TodayPage() {
  const { family, members, currentMember } = useCurrentFamily()
  const { data, isPending, refetch } = useMedications()
  const now = useNow()

  // Before anyone picks, start with the first person who has doses today
  const withDoses = data && members.find((m) => dosesFor(data, m.id, now).length > 0)
  const [memberId, pick] = useRememberedMember(family.id, members, withDoses?.id ?? currentMember.id)
  const member = members.find((m) => m.id === memberId)!

  return (
    <div className="min-h-screen bg-canvas text-title text-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-6 sm:px-8 sm:py-8">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <Link
            to="/family"
            className={cn('rounded-sm font-bold text-primary-deep underline underline-offset-4', focusRing)}
          >
            <span aria-hidden="true">← </span>Back to CareCapsule
          </Link>
          <p className="font-bold text-ink">
            {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            {' · '}
            {now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
          </p>
        </header>

        <MemberPicker members={members} value={memberId} onChange={pick} />

        <main aria-labelledby="today-heading" className="flex flex-col gap-6">
          <h1 id="today-heading" className="text-headline-xs font-extrabold text-ink">
            {member.firstName}'s medicines today
          </h1>
          {!data ? (
            isPending ? (
              <p role="status" className="font-bold text-ink">
                Loading today's medicines…
              </p>
            ) : (
              <div role="alert" className="flex flex-col items-start gap-4">
                <p className="font-bold text-danger-800">
                  We couldn't load today's medicines. Check the internet connection.
                </p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className={cn(
                    'min-h-16 rounded-full border-3 border-primary-deep bg-white px-6 text-title-lg font-extrabold text-primary-deep',
                    focusRing,
                  )}
                >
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

/** Today's scheduled doses for one person, in time order. */
function dosesFor(data: MedicationData, memberId: string, now: Date) {
  return dosesOn(data, now, now).flatMap((dose) => {
    const medication = data.medications.find((m) => m.id === dose.medicationId)!
    return medication.memberId === memberId ? [{ dose, medication }] : []
  })
}

/** Big buttons, one per person: a radio group, so it reads as "pick one". */
function MemberPicker({
  members,
  value,
  onChange,
}: {
  members: Member[]
  value: string
  onChange: (id: string) => void
}) {
  return (
    <section aria-labelledby="picker-heading" className="flex flex-col gap-3">
      <h2 id="picker-heading" className="font-bold text-ink">
        Who is this for?
      </h2>
      <div role="radiogroup" aria-labelledby="picker-heading" className="flex flex-wrap gap-3">
        {members.map((member) => {
          const checked = member.id === value
          return (
            <button
              key={member.id}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => onChange(member.id)}
              className={cn(
                'flex min-h-16 items-center gap-3 rounded-full border-3 px-6 text-title-lg font-extrabold transition',
                focusRing,
                checked
                  ? 'border-primary-deep bg-primary-deep text-white'
                  : 'border-primary bg-white text-primary-deep hover:bg-mint-50',
              )}
            >
              {checked && <span aria-hidden="true">✓</span>}
              {member.firstName}
              {member.relationship && <span className="text-title font-bold">({member.relationship})</span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}

function TodayDoses({ data, member, now }: { data: MedicationData; member: Member; now: Date }) {
  const doses = dosesFor(data, member.id, now)
  const asNeeded = data.medications.filter((m) => m.memberId === member.id && m.asNeeded && isActiveMedication(m))

  return (
    <>
      {doses.length === 0 ? (
        <p className="rounded-card bg-white p-6 text-lead font-bold text-ink">
          No medicines are scheduled for {member.firstName} today.
        </p>
      ) : (
        <ul className="grid gap-5 landscape:md:grid-cols-2">
          {doses.map(({ dose, medication }) => (
            <DoseCard key={dose.id} dose={dose} medication={medication} member={member} />
          ))}
        </ul>
      )}
      {asNeeded.length > 0 && (
        <div className="flex flex-col gap-2 rounded-card bg-white p-6">
          <h2 className="text-lead font-extrabold text-ink">Only when needed</h2>
          <ul className="flex flex-col gap-2">
            {asNeeded.map((medication) => (
              <li key={medication.id}>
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

function DoseCard({ dose, medication, member }: { dose: ScheduledDose; medication: Medication; member: Member }) {
  const { members } = useCurrentFamily()
  const take = useMarkDoseTaken()
  const undo = useUndoDoseTaken()
  // What this tap logged, while "Undo" is still offered
  const [undoable, setUndoable] = useState<DoseTaken | null>(null)

  useEffect(() => {
    if (!undoable) return
    const timer = setTimeout(() => setUndoable(null), UNDO_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [undoable])

  const taken = dose.status === 'taken'
  const missed = dose.status === 'missed'
  const logger = dose.takenBy && members.find((m) => m.id === dose.takenBy)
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
        {dose.status === 'due' && (
          <span className="rounded-full border-2 border-primary-deep bg-white px-4 py-1.5 font-extrabold text-primary-deep">
            Time to take
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <h2 className="text-title-lg font-extrabold text-ink">
          {[medication.name, medication.strength].filter(Boolean).join(' ')}
        </h2>
        {medication.dose && <p className="text-lead font-bold text-ink">Take {medication.dose}</p>}
      </div>
      {medication.label && <p className="leading-normal text-ink">{medication.label}</p>}

      {taken ? (
        <div className="flex flex-col gap-4">
          <p role="status" className="flex items-center gap-3 text-lead font-extrabold text-primary-deep">
            <svg aria-hidden="true" viewBox="0 0 32 32" className="size-10 shrink-0">
              <circle cx="16" cy="16" r="16" className="fill-primary-deep" />
              <path d="M9 16.5l4.5 4.5L23 11.5" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
            <span>
              {dose.late ? 'Taken late' : 'Taken'} at {formatTime(dose.takenAt!)}
              {logger && logger.id !== member.id && (
                <span className="block text-title font-bold text-ink">Logged by {logger.firstName}</span>
              )}
            </span>
          </p>
          {undoable && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={undo.isPending}
                onClick={() =>
                  undo.mutate(undoable, {
                    onSuccess: () => setUndoable(null),
                  })
                }
                className={cn(
                  'min-h-16 rounded-full border-3 border-primary-deep bg-white px-6 text-title-lg font-extrabold text-primary-deep hover:bg-mint-100 disabled:opacity-60',
                  focusRing,
                )}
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
            onClick={() =>
              take.mutate(
                { medicationId: medication.id, dueAt: dose.dueAt },
                { onSuccess: (result) => setUndoable(result) },
              )
            }
            className={cn(
              'min-h-16 w-full rounded-full bg-primary-deep px-6 text-title-lg font-extrabold text-white hover:brightness-110 disabled:opacity-60',
              focusRing,
            )}
          >
            {take.isPending ? 'Saving…' : 'I took it'}
            <span className="sr-only">: {what}</span>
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
