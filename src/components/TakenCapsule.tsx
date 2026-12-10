import { cn } from '../lib/cn'

/** Short lines that flash around the capsule as it closes: [angle in degrees, x, y] from its center. */
const lines = [-90, -45, 0, 45, 90, 135, 180, 225].map((angle) => {
  const radians = (angle * Math.PI) / 180
  return [angle, Math.cos(radians) * 46, Math.sin(radians) * 28] as const
})

/**
 * "Taken" after tapping a dose's check button: a two-tone capsule, blue on the left and
 * teal on the right. With `animate`, the halves slide together from 56px
 * apart, squash slightly as they meet, short lines flash around them, and
 * then the text fades in, about 0.5s in all (timings in src/index.css). When
 * the device prefers reduced motion it shows the closed capsule and text at once.
 */
export default function TakenCapsule({
  label,
  animate = false,
  compact = false,
}: {
  label: string
  animate?: boolean
  /** Smaller, for the large view's checklist rows: 20px text, a 48px capsule */
  compact?: boolean
}) {
  const half = compact ? 'h-6 w-6' : 'h-8 w-8'
  return (
    <p
      role="status"
      className={cn(
        'flex items-center font-extrabold text-primary-deep',
        compact ? 'min-h-14 gap-3 text-title' : 'min-h-16 gap-5 text-2xl',
      )}
    >
      <span aria-hidden="true" className="relative flex shrink-0 items-center">
        <span className={cn('flex', animate && 'motion-safe:animate-capsule-squash')}>
          <span className={cn(half, 'rounded-l-full bg-capsule-blue', animate && 'motion-safe:animate-capsule-left')} />
          <span className={cn(half, 'rounded-r-full bg-primary', animate && 'motion-safe:animate-capsule-right')} />
        </span>
        {animate &&
          lines.map(([angle, x, y]) => (
            <span
              key={angle}
              className="absolute top-1/2 left-1/2 motion-reduce:hidden"
              style={{ transform: `translate(${x}px, ${y}px) rotate(${angle + 90}deg)` }}
            >
              <span className="-mt-1.25 -ml-0.375 block h-2.5 w-0.75 animate-capsule-lines rounded-full bg-primary opacity-0" />
            </span>
          ))}
      </span>
      <span className={cn(animate && 'motion-safe:animate-taken-text')}>{label}</span>
    </p>
  )
}
