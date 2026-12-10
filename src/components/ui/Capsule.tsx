import { useId } from 'react'
import { cn } from '../../lib/cn'

type Variant = 'brand' | 'taken' | 'upcoming' | 'missed'

/**
 * The two-tone capsule, CareCapsule's brand shape. Decorative: whatever it
 * stands for must also be said in words nearby.
 *
 * - brand / taken: split down the middle, left capsule-blue, right primary
 * - upcoming: white with a teal outline
 * - missed: the missed-dose colors (danger-100 fill, danger-400 outline); show the word "Missed" with it
 *
 * Sized by `className` (it is twice as wide as it is tall); `tilt` rotates it
 * about -40 degrees, as in the logo.
 */
export default function Capsule({
  variant = 'brand',
  tilt = false,
  className,
}: {
  variant?: Variant
  tilt?: boolean
  className?: string
}) {
  const clipId = useId()
  const twoTone = variant === 'brand' || variant === 'taken'
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 20"
      className={cn('block shrink-0 overflow-visible', tilt && '-rotate-40', className)}
    >
      {twoTone ? (
        <>
          <clipPath id={clipId}>
            <rect x="0" y="0" width="40" height="20" rx="10" />
          </clipPath>
          <g clipPath={`url(#${clipId})`}>
            <rect x="0" y="0" width="20" height="20" className="fill-capsule-blue" />
            <rect x="20" y="0" width="20" height="20" className="fill-primary" />
          </g>
        </>
      ) : (
        <rect
          x="1.25"
          y="1.25"
          width="37.5"
          height="17.5"
          rx="8.75"
          strokeWidth="2.5"
          className={variant === 'missed' ? 'fill-danger-100 stroke-danger-400' : 'fill-white stroke-primary'}
        />
      )}
    </svg>
  )
}
