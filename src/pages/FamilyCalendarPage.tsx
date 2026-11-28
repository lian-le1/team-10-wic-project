import { useState } from 'react'
import chevronLeftIcon from '../assets/icons/chevron-left.svg'
import chevronRightIcon from '../assets/icons/chevron-right.svg'
import plusIcon from '../assets/icons/plus-white.svg'
import { Button } from '../components/ui/Button'
import Card from '../components/ui/Card'
import Icon from '../components/ui/Icon'
import {
  dateKey,
  doseSchedules,
  dosesForDate,
  medicationById,
  medications,
  memberById,
  members,
  now,
  type CalendarColor,
} from '../data/placeholder'
import { cn } from '../lib/cn'

type View = 'month' | 'week' | 'day'
/** 'all' or a member id */
type Filter = string

const dotClasses: Record<CalendarColor, string> = {
  teal: 'bg-primary',
  dusk: 'bg-dusk',
  bronze: 'bg-bronze',
  cornflower: 'bg-cornflower-400',
}

const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

const sameDay = (a: Date, b: Date) => dateKey(a) === dateKey(b)
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

/** Same day of the month, `months` away, clamped so Jan 31 + 1 month → Feb 28. */
function addMonths(date: Date, months: number) {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  return new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), lastDay))
}

/** Monday on or before `date` */
function startOfWeek(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7))
}

/** Full Monday-to-Sunday weeks covering the month of `date` */
function monthWeeks(date: Date) {
  const first = new Date(date.getFullYear(), date.getMonth(), 1)
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0)
  const weeks: Date[][] = []
  for (let start = startOfWeek(first); start <= last; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)))
  }
  return weeks
}

/** A day's doses with their medication and person, limited to the active filter. */
function visibleDoses(date: Date, filter: Filter) {
  return dosesForDate(date)
    .map((dose) => {
      const medication = medicationById(dose.medicationId)
      return { ...dose, medication, member: memberById(medication.memberId) }
    })
    .filter((dose) => filter === 'all' || dose.member.id === filter)
}

// People with a regular schedule get a legend entry; as-needed-only people (Leo) don't.
const scheduledMemberIds = new Set(doseSchedules.map((s) => medicationById(s.medicationId).memberId))

const filterOptions: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All family' },
  ...members.map((member) => ({ value: member.id, label: member.firstName })),
]

export default function FamilyCalendarPage() {
  const [filter, setFilter] = useState<Filter>('all')
  const [view, setView] = useState<View>('month')
  const [selected, setSelected] = useState(now)

  const step = (direction: 1 | -1) =>
    setSelected((date) =>
      view === 'month' ? addMonths(date, direction) : addDays(date, view === 'week' ? 7 * direction : direction),
    )

  const title =
    view === 'month'
      ? selected.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : view === 'week'
        ? weekRangeLabel(startOfWeek(selected))
        : selected.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  const weeks = view === 'month' ? monthWeeks(selected) : [weekOf(selected)]

  return (
    <div className="flex flex-col gap-7 px-5 py-8 md:p-10">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2.5">
          <h1 className="text-title-lg font-extrabold text-ink sm:text-headline-xs">
            Everyone's rhythm, in one place.
          </h1>
          <p className="text-label leading-[1.6] text-ink-soft">A shared view of your family's medication schedule.</p>
        </div>
        {/* There's no add-medication flow yet; wire this up when it exists. */}
        <Button size="md" icon={<Icon src={plusIcon} />} className="shadow-button">
          Add medication
        </Button>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <PersonFilter value={filter} onChange={setFilter} />
        <ViewToggle value={view} onChange={setView} />
      </div>

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <Card tone="soft" size="panel" className="min-w-0 flex-1 gap-5.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-2">
              <h2 className="text-lead leading-normal font-extrabold text-ink" aria-live="polite">
                {title}
              </h2>
              {view === 'day' && <DaySummary date={selected} filter={filter} />}
            </div>
            <div className="flex items-center gap-4.5">
              <IconButton icon={chevronLeftIcon} label={`Previous ${view}`} onClick={() => step(-1)} />
              <button
                type="button"
                onClick={() => setSelected(now)}
                className="rounded-sm text-caption font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Today
              </button>
              <IconButton icon={chevronRightIcon} label={`Next ${view}`} onClick={() => step(1)} />
            </div>
          </div>

          {view === 'day' ? (
            <DayDoseList date={selected} filter={filter} />
          ) : (
            <>
              <div className="flex flex-col gap-1">
                <div
                  aria-hidden="true"
                  className="grid grid-cols-7 gap-1 pb-4 text-center text-tiny font-bold text-ink-subtle"
                >
                  {weekdays.map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>
                {weeks.map((week) => (
                  <div key={dateKey(week[0])} className="grid grid-cols-7 gap-1">
                    {week.map((date) => (
                      <CalendarDay
                        key={dateKey(date)}
                        date={date}
                        filter={filter}
                        outsideMonth={view === 'month' && date.getMonth() !== selected.getMonth()}
                        selected={sameDay(date, selected)}
                        onSelect={() => setSelected(date)}
                      />
                    ))}
                  </div>
                ))}
              </div>
              <Legend filter={filter} />
            </>
          )}
        </Card>

        {view !== 'day' && (
          <div className="flex flex-col gap-5 xl:w-75 xl:shrink-0">
            <Card tone="soft" size="panel" className="gap-5">
              <div className="flex flex-col gap-2">
                <h2 className="text-title font-extrabold text-ink">
                  {selected.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </h2>
                <DaySummary date={selected} filter={filter} />
              </div>
              <DayDoseList date={selected} filter={filter} compact />
            </Card>
            <AsNeededNotes filter={filter} />
          </div>
        )}
      </div>

      {view === 'day' && <AsNeededNotes filter={filter} />}

      <p className="text-micro leading-normal text-ink-faint">
        Illustrative sample information only. CareCapsule does not provide medical advice. Contact your care team with
        medication questions.
      </p>
    </div>
  )
}

function weekOf(date: Date) {
  const start = startOfWeek(date)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

function weekRangeLabel(start: Date) {
  const end = addDays(start, 6)
  const startLabel = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const endLabel = end.toLocaleDateString('en-US', {
    month: start.getMonth() === end.getMonth() ? undefined : 'short',
    day: 'numeric',
    year: 'numeric',
  })
  return `${startLabel} – ${endLabel}`
}

function IconButton({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="rounded-full p-0.5 hover:bg-mint-50 focus-visible:outline-2 focus-visible:outline-primary"
    >
      <Icon src={icon} />
    </button>
  )
}

function PersonFilter({ value, onChange }: { value: Filter; onChange: (value: Filter) => void }) {
  return (
    <div role="radiogroup" aria-label="Show medications for" className="flex flex-wrap gap-2">
      {filterOptions.map((option) => {
        const checked = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-full px-4 py-2.5 text-caption transition',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              checked
                ? 'bg-primary font-bold text-white shadow-pill'
                : 'border border-mint-line bg-surface text-ink-soft hover:bg-mint-50',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function ViewToggle({ value, onChange }: { value: View; onChange: (value: View) => void }) {
  const options: { value: View; label: string }[] = [
    { value: 'month', label: 'Month' },
    { value: 'week', label: 'Week' },
    { value: 'day', label: 'Day' },
  ]
  return (
    <div role="radiogroup" aria-label="Calendar view" className="flex items-center gap-2">
      {options.map((option) => {
        const checked = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-full px-2.5 py-1.5 transition',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              checked
                ? 'bg-mint-100 text-eyebrow font-bold text-primary'
                : 'text-caption text-ink-subtle hover:text-primary',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function CalendarDay({
  date,
  filter,
  outsideMonth,
  selected,
  onSelect,
}: {
  date: Date
  filter: Filter
  outsideMonth: boolean
  selected: boolean
  onSelect: () => void
}) {
  const doses = outsideMonth ? [] : visibleDoses(date, filter)
  // One dot per person with doses that day, in schedule order.
  const people = [...new Map(doses.map((dose) => [dose.member.id, dose.member])).values()]
  const isToday = sameDay(date, now)
  const dateLabel = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-current={isToday ? 'date' : undefined}
      aria-label={`${dateLabel}${doses.length ? `, ${doses.length} doses` : ''}`}
      className={cn(
        'flex h-16 min-w-0 flex-col items-start gap-1.5 overflow-hidden rounded-segment p-1.5 text-left transition sm:h-24.5 sm:gap-2.5 sm:p-2.5',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
        outsideMonth
          ? 'bg-canvas'
          : selected
            ? 'border border-cornflower-300 bg-cornflower-100'
            : 'border border-mint-line bg-surface hover:border-primary',
      )}
    >
      <span
        className={cn(
          'text-caption',
          outsideMonth && 'text-ink-subtle',
          !outsideMonth &&
            (selected ? 'font-extrabold text-cornflower-700' : isToday ? 'font-extrabold text-primary' : 'text-ink'),
        )}
      >
        {date.getDate()}
      </span>
      {people.length > 0 && (
        <span aria-hidden="true" className="flex flex-wrap gap-1">
          {people.map((member) => (
            <span
              key={member.id}
              className={cn(
                'size-1.5 rounded-full',
                // Teal dots switch to blue on the selected (blue) day so they stay visible.
                selected && member.calendarColor === 'teal' ? 'bg-cornflower-500' : dotClasses[member.calendarColor],
              )}
            />
          ))}
        </span>
      )}
      {doses.length > 0 && (
        <span
          aria-hidden="true"
          className={cn('hidden text-tiny sm:block', selected ? 'text-cornflower-700' : 'text-ink-subtle')}
        >
          {doses.length} doses
        </span>
      )}
    </button>
  )
}

function Legend({ filter }: { filter: Filter }) {
  const shown = members.filter((m) => scheduledMemberIds.has(m.id) && (filter === 'all' || m.id === filter))
  if (shown.length === 0) return null
  return (
    <ul aria-label="Legend" className="flex flex-wrap gap-5">
      {shown.map((member) => (
        <li key={member.id} className="flex items-center gap-1.5 text-micro text-ink-subtle">
          <span aria-hidden="true" className={cn('size-1.75 rounded-full', dotClasses[member.calendarColor])} />
          {member.firstName}
        </li>
      ))}
    </ul>
  )
}

/** "6 scheduled · 3 taken · 3 upcoming", or a note when nothing is scheduled. */
function DaySummary({ date, filter }: { date: Date; filter: Filter }) {
  const doses = visibleDoses(date, filter)
  const taken = doses.filter((dose) => dose.status === 'taken').length
  const upcoming = doses.length - taken
  const who = filter === 'all' ? 'your family' : memberById(filter).firstName

  const summary = doses.length
    ? [`${doses.length} scheduled`, taken && `${taken} taken`, upcoming && `${upcoming} upcoming`]
        .filter(Boolean)
        .join(' · ')
    : `No scheduled doses for ${who} on this day.`
  return <p className="text-eyebrow leading-normal text-dusk">{summary}</p>
}

/** The selected day's doses. `compact` is the narrow side-panel version. */
function DayDoseList({ date, filter, compact = false }: { date: Date; filter: Filter; compact?: boolean }) {
  const doses = visibleDoses(date, filter)
  if (doses.length === 0) return null

  return (
    <ul className={cn('flex flex-col gap-5', !compact && 'sm:grid sm:grid-cols-2 lg:grid-cols-3')}>
      {doses.map((dose) => (
        <li key={dose.id} className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-3">
            <time dateTime={dose.dueAt} className="text-eyebrow font-bold text-primary">
              {formatTime(dose.dueAt)}
            </time>
            <span className="text-micro text-ink-subtle">{dose.member.firstName}</span>
          </div>
          <p className="text-caption text-ink">
            {dose.medication.name} · {dose.medication.strength}
          </p>
          {dose.status === 'taken' ? (
            <p className="text-micro font-bold text-primary">✓ Taken</p>
          ) : (
            <p className="text-micro text-dusk">Upcoming</p>
          )}
        </li>
      ))}
    </ul>
  )
}

function AsNeededNotes({ filter }: { filter: Filter }) {
  const notes = medications
    .filter((medication) => medication.asNeeded && (filter === 'all' || medication.memberId === filter))
    .map((medication) => ({ medication, member: memberById(medication.memberId) }))

  if (notes.length === 0) return null
  return (
    <div className="flex flex-col gap-3 text-eyebrow leading-[1.65] text-dusk">
      {notes.map(({ medication, member }) => (
        <p key={medication.id}>
          {member.firstName} · {medication.name} (as needed)
          <br />
          No fixed time. View medication details for the recorded plan.
        </p>
      ))}
    </div>
  )
}
