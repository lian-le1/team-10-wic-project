import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

type Drawing = 'fridge' | 'organizer' | 'envelope'

/**
 * A friendly empty screen: a simple teal line drawing (decorative, hidden from
 * screen readers), a short heading and sentence, and one large button.
 */
export default function EmptyScreen({
  drawing,
  title,
  children,
  action,
  headingLevel = 3,
  className,
}: {
  drawing: Drawing
  title: string
  children: ReactNode
  /** One large button, e.g. <Button size="xl"> or <ButtonLink size="xl"> */
  action?: ReactNode
  headingLevel?: 2 | 3
  className?: string
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const Art = drawings[drawing]
  return (
    <div className={cn('flex flex-col items-center gap-4 px-4 py-6 text-center', className)}>
      <svg
        aria-hidden="true"
        viewBox="0 0 160 120"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mb-2 block h-auto w-40 stroke-primary"
      >
        <Art />
      </svg>
      <Heading className="font-display text-title font-bold text-ink">{title}</Heading>
      <p className="max-w-sm text-body leading-normal font-semibold text-ink-soft">{children}</p>
      {action && <div className="pt-3">{action}</div>}
    </div>
  )
}

/** An empty fridge door with a blank note pinned to it */
function Fridge() {
  return (
    <>
      <rect x="52" y="6" width="56" height="108" rx="8" className="fill-mint-50" />
      <path d="M52 38h56M96 16v14M96 50v22" />
      <rect x="64" y="58" width="28" height="28" rx="2" strokeDasharray="4 3.5" className="fill-white" />
      <path d="M70 70h14M70 77h9" strokeWidth="2" className="stroke-mint-300" />
      <circle cx="78" cy="58" r="3.5" strokeWidth="2" className="fill-capsule-blue" />
    </>
  )
}

/** An open weekly pill organizer: seven compartments, the first four lids flipped up, a capsule above */
function Organizer() {
  const width = 120 / 7
  return (
    <>
      <rect x="20" y="60" width="120" height="36" rx="7" className="fill-mint-50" />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M${20 + width * (i + 1)} 60v36`} />
      ))}
      {Array.from({ length: 4 }, (_, i) => {
        const x = 20 + width * i
        return (
          <path
            key={i}
            d={`M${x + 1} 60l3-20h${width - 4}l-1 20`}
            className="fill-white"
          />
        )
      })}
      <path d={`M${20 + width * 4} 58h${width * 3 + 2}`} />
      <path d="M24 106h112" className="stroke-mint-300" />
      <g transform="rotate(-30 112 24)">
        <rect x="100" y="18" width="24" height="12" rx="6" className="fill-white" />
        <path d="M112 18v12" strokeWidth="2" />
      </g>
    </>
  )
}

/** An envelope with a letter and a heart, and a small "add" badge */
function Envelope() {
  return (
    <>
      <rect x="52" y="18" width="56" height="44" rx="2" className="fill-white" />
      <path
        d="M80 48c-8-5-12-9-12-13a5.5 5.5 0 0 1 12-2a5.5 5.5 0 0 1 12 2c0 4-4 8-12 13z"
        strokeWidth="2"
        className="fill-note-pink stroke-danger-400"
      />
      <rect x="36" y="40" width="88" height="60" rx="6" className="fill-mint-50" />
      <path d="M38 44l42 30l42-30" />
      <circle cx="124" cy="24" r="9" strokeWidth="2" strokeDasharray="3 3" className="fill-white" />
      <path d="M124 19.5v9M119.5 24h9" strokeWidth="2" />
    </>
  )
}

const drawings: Record<Drawing, () => ReactNode> = { fridge: Fridge, organizer: Organizer, envelope: Envelope }
