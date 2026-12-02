import { cn } from '../lib/cn'
import { refillText, type RefillEstimate } from '../lib/refill'

/** A large "Refill soon" pill. The words carry the meaning, not only the color. */
export function RefillSoonBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center gap-2 rounded-full border-2 border-warn-400 bg-warn-100 px-3 py-1 text-label font-extrabold text-warn-800',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex size-5 items-center justify-center rounded-full bg-warn-800 text-caption leading-none font-black text-white"
      >
        !
      </span>
      Refill soon
    </span>
  )
}

/** "About 12 days left" or "Supply not recorded", with the badge when it's 7 days or fewer. */
export default function RefillStatus({ estimate, className }: { estimate: RefillEstimate; className?: string }) {
  const text = refillText(estimate)
  if (!text) return null
  const soon = estimate.kind === 'estimate' && estimate.refillSoon
  return (
    <span className={cn('flex flex-wrap items-center gap-2', className)}>
      <span className={cn('text-body leading-normal font-bold', soon ? 'text-warn-800' : 'text-ink')}>{text}</span>
      {soon && <RefillSoonBadge />}
    </span>
  )
}
