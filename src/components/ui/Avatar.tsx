import { cn } from '../../lib/cn'

type Tone = 'mint' | 'mint-strong' | 'mist' | 'blue'
type Size = 'md' | 'lg'

const toneClasses: Record<Tone, string> = {
  mint: 'bg-mint-100 text-primary',
  'mint-strong': 'bg-mint-200 text-primary',
  mist: 'bg-mist-100 text-mist-500',
  blue: 'border border-blue-300 bg-blue-100 text-primary',
}

const sizeClasses: Record<Size, string> = {
  md: 'size-10 text-caption',
  lg: 'size-12 text-base',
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
