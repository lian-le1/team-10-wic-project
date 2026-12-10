import { useId, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { dateKey } from '../lib/dates'
import type { Medication, Member, ScheduledDose } from '../types/models'
import { MissedBadge } from './MissedDose'
import PersonTag from './ui/PersonTag'

export type SectionDose = { dose: ScheduledDose; medication: Medication; member: Member }

type Part = 'morning' | 'afternoon' | 'evening'

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

/** Morning is before 12 PM, Afternoon 12 to 5 PM, Evening from 5 PM. */
function partOfDay(iso: string): Part {
  const hour = new Date(iso).getHours()
  return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
}

const parts: Record<Part, { name: string; range: string; tint: string; text: string; line: string; icon: ReactNode }> = {
  morning: {
    name: 'Morning',
    range: 'before 12 PM',
    tint: 'bg-morning-50',
    text: 'text-morning-800',
    line: 'border-morning-800/20',
    icon: <SunIcon />,
  },
  afternoon: {
    name: 'Afternoon',
    range: '12 to 5 PM',
    tint: 'bg-mint-50',
    text: 'text-primary-deep',
    line: 'border-primary-deep/20',
    icon: <HorizonSunIcon />,
  },
  evening: {
    name: 'Evening',
    range: 'after 5 PM',
    tint: 'bg-evening-50',
    text: 'text-evening-800',
    line: 'border-evening-800/20',
    icon: <MoonIcon />,
  },
}

/**
 * Doses grouped into Morning, Afternoon and Evening, each on its own soft tint;
 * a part of the day with no doses is left out. Each row shows the time, the
 * person, the medication and the status. `extra` adds content under a row,
 * such as the missed-dose actions. `day` is the doses' date (YYYY-MM-DD).
 */
export default function DoseSections({
  doses,
  members,
  day,
  headingLevel = 3,
  extra,
  className,
}: {
  doses: SectionDose[]
  /** Everyone in the family, to name who logged a dose */
  members: Member[]
  day: string
  headingLevel?: 3 | 4
  extra?: (item: SectionDose) => ReactNode
  className?: string
}) {
  const sorted = [...doses].sort((a, b) => a.dose.dueAt.localeCompare(b.dose.dueAt))
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {(['morning', 'afternoon', 'evening'] as const).map((part) => {
        const items = sorted.filter((item) => partOfDay(item.dose.dueAt) === part)
        return items.length ? (
          <Section key={part} part={part} level={headingLevel}>
            {items.map((item) => (
              <DoseRow key={item.dose.id} item={item} part={part} members={members} day={day} extra={extra?.(item)} />
            ))}
          </Section>
        ) : null
      })}
    </div>
  )
}

function Section({ part, level, children }: { part: Part; level: 3 | 4; children: ReactNode }) {
  const id = useId()
  const { name, range, tint, text, icon } = parts[part]
  const Heading = level === 3 ? 'h3' : 'h4'
  return (
    <section aria-labelledby={id} className={cn('flex flex-col gap-1 rounded-tile px-4 pt-3.5 pb-1.5', tint)}>
      <Heading id={id} className={cn('flex items-baseline gap-2 font-display', text)}>
        <span className="self-center">{icon}</span>
        <span className="text-body-xl leading-normal font-bold">{name}</span>
        <span className="font-sans text-caption font-bold">{range}</span>
      </Heading>
      <ul>{children}</ul>
    </section>
  )
}

function DoseRow({
  item: { dose, medication, member },
  part,
  members,
  day,
  extra,
}: {
  item: SectionDose
  part: Part
  members: Member[]
  day: string
  extra?: ReactNode
}) {
  const { text, line } = parts[part]
  const logger = dose.status === 'taken' && dose.takenBy && members.find((m) => m.id === dose.takenBy)
  return (
    <li className={cn('flex flex-col gap-2 border-t py-3', line)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <time dateTime={dose.dueAt} className="text-label font-extrabold text-ink">
          {formatTime(dose.dueAt)}
        </time>
        <PersonTag name={member.firstName} color={member.calendarColor} />
        <p className="min-w-0 flex-1 basis-32 text-label font-bold text-ink">
          {[medication.name, medication.strength].filter(Boolean).join(' · ')}
        </p>
        <DoseStatus dose={dose} day={day} className={text} />
      </div>
      {logger && <p className={cn('text-micro font-semibold', text)}>Logged by {logger.firstName}</p>}
      {extra}
    </li>
  )
}

function DoseStatus({ dose, day, className }: { dose: ScheduledDose; day: string; className: string }) {
  if (dose.status === 'missed') return <MissedBadge size="sm" />
  if (dose.status === 'taken') {
    const taken = new Date(dose.takenAt!)
    const when =
      dateKey(taken) === day
        ? formatTime(dose.takenAt!)
        : `${taken.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${formatTime(dose.takenAt!)}`
    return (
      <span className="flex items-center gap-1.5 text-caption font-extrabold text-primary-deep">
        <CheckIcon />
        {dose.late ? 'Taken late' : 'Taken'} {when}
      </span>
    )
  }
  return (
    <span className={cn('text-caption font-extrabold', className)}>
      {dose.status === 'upcoming' ? 'Coming up' : 'Due now'}
    </span>
  )
}

const iconProps = {
  'aria-hidden': true,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'block size-5',
} as const

function SunIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

/** Half a sun on the horizon */
function HorizonSunIcon() {
  return (
    <svg {...iconProps}>
      <path d="M7 17a5 5 0 0 1 10 0" />
      <path d="M2 17h20M5 21h14M12 5v3M4.9 9.9l1.4 1.4M19.1 9.9l-1.4 1.4" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg {...iconProps}>
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg {...iconProps} strokeWidth={3} className="block size-3.5">
      <path d="M4 12.5l5 5L20 6.5" />
    </svg>
  )
}
