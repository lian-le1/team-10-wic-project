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
  className,
}: {
  name: string
  color: CalendarColor
  className?: string
}) {
  const { shade, tint } = personColor(color)
  return (
    <span
      style={{ backgroundColor: tint, color: shade }}
      className={cn('inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-0.5 text-eyebrow font-extrabold', className)}
    >
      {name}
    </span>
  )
}
