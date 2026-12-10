import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import Eyebrow from './Eyebrow'

/** Eyebrow + heading + intro at the top of a page section: centered, or left-aligned with `align="start"`. */
export default function SectionHeading({
  eyebrow,
  title,
  description,
  id,
  align = 'center',
}: {
  eyebrow: string
  title: ReactNode
  description: ReactNode
  /** id for the heading, so the section can use aria-labelledby */
  id?: string
  /** "start" lines up with left-aligned content below it */
  align?: 'center' | 'start'
}) {
  return (
    <div className={cn('flex flex-col gap-3.5', align === 'center' ? 'items-center text-center' : 'items-start text-left')}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className="text-title-lg font-extrabold text-primary sm:text-headline">
        {title}
      </h2>
      <p className="max-w-162.5 text-body-lg font-semibold text-ink-muted">{description}</p>
    </div>
  )
}
