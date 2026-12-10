import { cn } from '../../lib/cn'
import { personColor } from '../../lib/personColor'
import type { CalendarColor } from '../../types/models'

type Tone =
  | 'mint'
  | 'mint-strong'
  | 'self'
  | 'primary'
  | 'quiet'
  | 'mist'
  | 'blue'
  | 'dusk'
  | 'cobalt'
  | 'bronze'
type Size = 'xs' | 'sm' | 'md' | 'person' | 'lg' | 'profile'

const toneClasses: Record<Tone, string> = {
  mint: 'bg-mint-100 text-primary-deep',
  'mint-strong': 'bg-mint-200 text-primary-deep',
  /** The signed-in member, so they stand out in shared lists */
  self: 'bg-mint-200 text-ink',
  primary: 'bg-primary text-white',
  /** Someone not yet active today, or not yet in the family */
  quiet: 'bg-mint-50 text-ink-soft',
  mist: 'bg-mist-100 text-mist-500',
  blue: 'border border-blue-300 bg-blue-100 text-primary-deep',
  /** Solid person colors on the welcome timeline; all pass AA with white */
  dusk: 'bg-dusk text-white',
  cobalt: 'bg-cobalt text-white',
  bronze: 'bg-bronze text-white',
}

const sizeClasses: Record<Size, string> = {
  xs: 'size-8 text-initials',
  sm: 'size-8.5 text-initials',
  md: 'size-10 text-initials',
  /** Person heading on the medication inventory */
  person: 'size-11 text-body-lg',
  lg: 'size-12 text-base',
  /** Large initials on member and applicant cards */
  profile: 'size-12 text-title',
}

/**
 * A round avatar showing someone's initials. Pass a family member's `color`
 * (their calendar_color) to make it their "magnet": a solid darker shade of
 * their color with white initials (AA-checked in lib/personColor.ts).
 */
export default function Avatar({
  initials,
  tone = 'mint',
  color,
  size = 'md',
  className,
}: {
  initials: string
  tone?: Tone
  color?: CalendarColor
  size?: Size
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      style={color ? { backgroundColor: personColor(color).shade } : undefined}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-extrabold',
        sizeClasses[size],
        color ? 'text-white shadow-[0_2px_4px_rgb(0_0_0/0.22)]' : toneClasses[tone],
        className,
      )}
    >
      {initials}
    </span>
  )
}
