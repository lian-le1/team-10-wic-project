import { useId, useState, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

/**
 * Content tucked behind a button that shows and hides it (aria-expanded, keyboard
 * accessible), closed by default. The content stays mounted while hidden, so a
 * half-written form keeps its text.
 *
 * - look "heading": a full-width collapsible heading (pass `headingLevel`)
 * - look "button": an outline pill, e.g. "More options"
 */
export default function Disclosure({
  title,
  look = 'heading',
  headingLevel,
  className,
  children,
}: {
  title: ReactNode
  look?: 'heading' | 'button'
  headingLevel?: 2 | 3 | 4
  className?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  const button = (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      onClick={() => setOpen((value) => !value)}
      className={cn(
        'flex items-center gap-3 font-sans transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        look === 'heading'
          ? 'w-full justify-between rounded-sm text-left text-title font-extrabold text-ink'
          : 'min-h-12 self-start rounded-full border border-primary bg-white px-5 text-base font-bold text-primary-deep hover:bg-mint-50',
      )}
    >
      <span>{title}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn('size-5 shrink-0 transition-transform', open && 'rotate-180')}
      >
        <path d="M5 7.5l5 5 5-5" />
      </svg>
    </button>
  )
  const Heading = headingLevel ? (`h${headingLevel}` as const) : null

  return (
    <div className={cn('flex flex-col', className)}>
      {Heading ? <Heading className="font-sans">{button}</Heading> : button}
      <div id={panelId} hidden={!open} className="pt-5">
        {children}
      </div>
    </div>
  )
}
