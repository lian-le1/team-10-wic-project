import { cn } from '../lib/cn'
import type { DayPart } from '../lib/dayParts'

/** Sun for Morning, a sun on the horizon for Afternoon, a moon for Evening. Decorative. */
export default function DayPartIcon({ part, className }: { part: DayPart; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('block shrink-0', className ?? 'size-5')}
    >
      {part === 'morning' && (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </>
      )}
      {part === 'afternoon' && (
        <>
          <path d="M7 17a5 5 0 0 1 10 0" />
          <path d="M2 17h20M5 21h14M12 5v3M4.9 9.9l1.4 1.4M19.1 9.9l-1.4 1.4" />
        </>
      )}
      {part === 'evening' && <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />}
    </svg>
  )
}
