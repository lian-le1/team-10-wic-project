import { useId, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { dateKey } from '../lib/dates'
import { dayPartOrder, dayParts, partOfDay, type DayPart } from '../lib/dayParts'
import type { Medication, Member, ScheduledDose } from '../types/models'
import DayPartIcon from './DayPartIcon'
import { MissedBadge } from './MissedDose'
import PersonTag from './ui/PersonTag'

export type SectionDose = { dose: ScheduledDose; medication: Medication; member: Member }

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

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
      {dayPartOrder.map((part) => {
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

function Section({ part, level, children }: { part: DayPart; level: 3 | 4; children: ReactNode }) {
  const id = useId()
  const { name, range, tint, text } = dayParts[part]
  const Heading = level === 3 ? 'h3' : 'h4'
  return (
    <section aria-labelledby={id} className={cn('flex flex-col gap-1 rounded-tile px-4 pt-3.5 pb-1.5', tint)}>
      <Heading id={id} className={cn('flex items-baseline gap-2 font-display', text)}>
        <span className="self-center">
          <DayPartIcon part={part} />
        </span>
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
  part: DayPart
  members: Member[]
  day: string
  extra?: ReactNode
}) {
  const { text, line } = dayParts[part]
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

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="block size-3.5"
    >
      <path d="M4 12.5l5 5L20 6.5" />
    </svg>
  )
}
