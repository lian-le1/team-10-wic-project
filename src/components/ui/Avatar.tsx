import { cn } from '../../lib/cn'

type Tone =
  | 'mint'
  | 'mint-strong'
  | 'self'
  | 'primary'
  | 'quiet'
  | 'mist'
  | 'blue'
  | 'teal'
  | 'dusk'
  | 'cobalt'
  | 'bronze'
type Size = 'xs' | 'sm' | 'md' | 'person' | 'lg' | 'profile'

const toneClasses: Record<Tone, string> = {
  mint: 'bg-mint-100 text-primary',
  'mint-strong': 'bg-mint-200 text-primary',
  /** The signed-in member, so they stand out in shared lists */
  self: 'bg-mint-200 text-ink',
  primary: 'bg-primary text-white',
  /** Someone not yet active today, or not yet in the family */
  quiet: 'bg-mint-50 text-ink-soft',
  mist: 'bg-mist-100 text-mist-500',
  blue: 'border border-blue-300 bg-blue-100 text-primary',
  /** Solid person colors on the welcome timeline; all pass AA with white */
  teal: 'bg-primary-strong text-white',
  dusk: 'bg-dusk text-white',
  cobalt: 'bg-cobalt text-white',
  bronze: 'bg-bronze text-white',
}

const sizeClasses: Record<Size, string> = {
  xs: 'size-8 text-caption',
  sm: 'size-8.5 text-caption',
  md: 'size-10 text-caption',
  /** Person heading on the medication inventory */
  person: 'size-11 text-body-lg',
  lg: 'size-12 text-base',
  /** Large initials on member and applicant cards */
  profile: 'size-12 text-title',
}

/** A round avatar showing a family member's initials. */
export default function Avatar({
  initials,
  tone = 'mint',
  size = 'md',
  className,
}: {
  initials: string
  tone?: Tone
  size?: Size
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-extrabold',
        sizeClasses[size],
        toneClasses[tone],
        className,
      )}
    >
      {initials}
    </span>
  )
}
