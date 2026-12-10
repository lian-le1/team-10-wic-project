import { cn } from '../../lib/cn'
import { personColor } from '../../lib/personColor'
import type { CalendarColor } from '../../types/models'

/**
 * A small pill with a family member's name in their color: a light tint of
 * their calendar_color behind dark text in their color (AA-checked in
 * lib/personColor.ts). Always shows the name, so color is never the only cue.
 */
export default function PersonTag({
  name,
  color,
  size = 'sm',
  className,
}: {
  name: string
  color: CalendarColor
  /** lg is for the large view, where text stays 20px or larger */
  size?: 'sm' | 'lg'
  className?: string
}) {
  const { shade, tint } = personColor(color)
  return (
    <span
      style={{ backgroundColor: tint, color: shade }}
      className={cn(
        'inline-flex w-fit shrink-0 items-center rounded-full font-extrabold',
        size === 'sm' ? 'px-2.5 py-0.5 text-eyebrow' : 'px-4 py-1 text-title',
        className,
      )}
    >
      {name}
    </span>
  )
}
