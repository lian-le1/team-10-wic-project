import { useMarkDoseTaken } from '../hooks/useMedications'
import { cn } from '../lib/cn'
import { doseNudgeMessage, nudgeConfirmation } from '../lib/nudge'
import { useSendNudge } from '../hooks/useNudges'
import type { Medication, Member, ScheduledDose } from '../types/models'
import { Button } from './ui/Button'
import { ErrorState } from './ui/QueryState'

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

/** A circle with a cross, so "missed" doesn't rely on the red alone. */
export function MissedIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className={cn('size-5 shrink-0 text-danger-800', className)}>
      <circle cx="10" cy="10" r="10" fill="currentColor" />
      <path d="M6.5 6.5l7 7M13.5 6.5l-7 7" stroke="white" strokeWidth="2.25" strokeLinecap="round" />
    </svg>
  )
}

/** A red "Missed" pill with an icon. The word carries the meaning, not only the color. */
export function MissedBadge({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center rounded-full border-2 border-danger-400 bg-danger-100 font-extrabold text-danger-800',
        {
          sm: 'gap-1.5 px-2 py-0.5 text-eyebrow',
          md: 'gap-2 px-3 py-1 text-label',
          lg: 'gap-2.5 px-4 py-1.5 text-title',
        }[size],
        className,
      )}
    >
      <MissedIcon className={{ sm: 'size-4', md: undefined, lg: 'size-6' }[size]} />
      Missed
    </span>
  )
}

/**
 * "Mark as taken" (logged now, so it shows as taken late) and "Send a nudge"
 * (saved in the app for them to see; nothing is emailed or texted). `onTaken` runs when the button is pressed.
 */
export function MissedDoseActions({
  dose,
  medication,
  member,
  onTaken,
  className,
}: {
  dose: ScheduledDose
  medication: Medication
  member: Member
  onTaken?: () => void
  className?: string
}) {
  const take = useMarkDoseTaken()
  const nudge = useSendNudge()
  const what = `${member.firstName}'s ${formatTime(dose.dueAt)} ${medication.name} dose`

  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={take.isPending}
          aria-label={`Mark ${what} as taken`}
          onClick={() => {
            onTaken?.()
            take.mutate({ medicationId: dose.medicationId, dueAt: dose.dueAt })
          }}
        >
          {take.isPending ? 'Saving…' : 'Mark as taken'}
        </Button>
        <Button
          variant="quiet"
          size="sm"
          aria-label={`Send ${member.firstName} a nudge about ${what}`}
          disabled={nudge.isPending || nudge.isSuccess}
          onClick={() =>
            nudge.mutate({
              toMemberId: member.id,
              medicationId: medication.id,
              message: doseNudgeMessage(dose.dueAt, medication.name),
            })
          }
        >
          {nudge.isPending ? 'Sending…' : 'Send a nudge'}
        </Button>
      </div>
      {take.isError && <ErrorState message="That didn't save. Check your connection and try again." />}
      {nudge.isError && <ErrorState message="That nudge didn't send. Check your connection and try again." />}
      <p role="status" className="rounded-brand-sm bg-mint-50 p-3 text-caption font-semibold text-ink empty:hidden">
        {nudge.isSuccess && nudgeConfirmation(member.firstName)}
      </p>
    </div>
  )
}
