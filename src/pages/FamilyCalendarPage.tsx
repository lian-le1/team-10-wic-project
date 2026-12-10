import { useState } from 'react'
import { Link } from 'react-router'
import chevronLeftIcon from '../assets/icons/chevron-left.svg'
import chevronRightIcon from '../assets/icons/chevron-right.svg'
import plusIcon from '../assets/icons/plus-white.svg'
import calendarDaysIcon from '../assets/icons/calendar-days-teal.svg'
import downloadIcon from '../assets/icons/download-white.svg'
import DoseSections from '../components/DoseSections'
import PersonPicker from '../components/PersonPicker'
import { MissedDoseActions, MissedIcon } from '../components/MissedDose'
import { Button, ButtonLink } from '../components/ui/Button'
import Card from '../components/ui/Card'
import FilterPills from '../components/ui/FilterPills'
import Icon from '../components/ui/Icon'
import { ErrorState, LoadingState } from '../components/ui/QueryState'
import { dateKey } from '../lib/dates'
import type { CalendarColor, DoseSchedule, Medication, Member, ScheduledDose } from '../types/models'
import type { PersonChoice } from '../hooks/useLargeView'
import { doseEventAt, familyDoseEvents, googleCalendarUrl, icsDataUrl, scheduleFileName } from '../lib/calendarExport'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { useMedications } from '../hooks/useMedications'
import { useNow } from '../hooks/useNow'
import { cn } from '../lib/cn'
import { dosesOn, type MedicationData } from '../lib/medications'

type View = 'month' | 'week' | 'day'
/** 'all' or a member id */
type Filter = string

const dotClasses: Record<CalendarColor, string> = {
  teal: 'bg-primary',
  dusk: 'bg-dusk',
  bronze: 'bg-bronze',
  cornflower: 'bg-cornflower-400',
}

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

const sameDay = (a: Date, b: Date) => dateKey(a) === dateKey(b)
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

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

/** What the calendar draws from: the family's medications, its people and the current time. */
type Schedule = { data: MedicationData; members: Member[]; now: Date }

/** A day's doses with their medication and person, limited to the active filter. */
function visibleDoses({ data, members, now }: Schedule, date: Date, filter: Filter) {
  return dosesOn(data, date, now).flatMap((dose) => {
    const medication = data.medications.find((m) => m.id === dose.medicationId)!
    const member = members.find((m) => m.id === medication.memberId)
    if (!member || (filter !== 'all' && member.id !== filter)) return []
    return [{ ...dose, medication, member }]
  })
}

export default function FamilyCalendarPage() {
  const { members } = useCurrentFamily()
  const { data, isPending, refetch } = useMedications()
  const [filter, setFilter] = useState<Filter>('all')
  const [view, setView] = useState<View>('month')
  const [selected, setSelected] = useState(() => new Date())
  const [exporting, setExporting] = useState(false)
  // Ticks each minute, so "today" and taken doses stay current
  const today = useNow()
  const schedule: Schedule | undefined = data && { data, members, now: today }
  const filterOptions: { value: Filter; label: string }[] = [
    { value: 'all', label: 'All family' },
    ...members.map((member) => ({ value: member.id, label: member.firstName })),
  ]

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
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            size="md"
            icon={<Icon src={calendarDaysIcon} />}
            aria-expanded={exporting}
            aria-controls="calendar-export-panel"
            onClick={() => setExporting((value) => !value)}
          >
            Add to your calendar
          </Button>
          <ButtonLink
            href={filter === 'all' ? '/medications/new' : `/medications/new?member=${filter}`}
            size="md"
            icon={<Icon src={plusIcon} />}
            className="shadow-button"
          >
            Add medication
          </ButtonLink>
        </div>
      </div>

      <div id="calendar-export-panel" hidden={!exporting}>
        {exporting && <CalendarExportPanel data={data} members={members} initial={filter} />}
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <FilterPills label="Show medications for" options={filterOptions} value={filter} onChange={setFilter} />
        <ViewToggle value={view} onChange={setView} />
      </div>

      {!schedule ? (
        isPending ? (
          <LoadingState label="Loading the schedule…" />
        ) : (
          <ErrorState message="We couldn't load the schedule. Check your connection." onRetry={() => void refetch()} />
        )
      ) : (
        <>
          <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
            <Card tone="soft" size="panel" className="min-w-0 flex-1 gap-5.5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <h2 className="text-lead leading-normal font-extrabold text-ink" aria-live="polite">
                    {title}
                  </h2>
                  {view === 'day' && <DaySummary schedule={schedule} date={selected} filter={filter} />}
                </div>
                <div className="flex items-center gap-4.5">
                  <IconButton icon={chevronLeftIcon} label={`Previous ${view}`} onClick={() => step(-1)} />
                  <button
                    type="button"
                    onClick={() => setSelected(new Date())}
                    className="rounded-sm text-caption font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Today
                  </button>
                  <IconButton icon={chevronRightIcon} label={`Next ${view}`} onClick={() => step(1)} />
                </div>
              </div>

              {view === 'day' ? (
                <DayDoseList schedule={schedule} date={selected} filter={filter} />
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
                            schedule={schedule}
                            date={date}
                            today={today}
                            filter={filter}
                            outsideMonth={view === 'month' && date.getMonth() !== selected.getMonth()}
                            selected={sameDay(date, selected)}
                            onSelect={() => setSelected(date)}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                  <Legend schedule={schedule} filter={filter} />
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
                    <DaySummary schedule={schedule} date={selected} filter={filter} />
                  </div>
                  <DayDoseList schedule={schedule} date={selected} filter={filter} />
                </Card>
                <AsNeededNotes schedule={schedule} filter={filter} />
              </div>
            )}
          </div>

          {view === 'day' && <AsNeededNotes schedule={schedule} filter={filter} />}
        </>
      )}

      <p className="text-micro leading-normal text-ink-faint">
        CareCapsule does not provide medical advice. Contact your care team with medication questions.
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
  // Built by hand: asking for a day and year without a month gives "2026 (day: 29)"
  const endLabel =
    start.getMonth() === end.getMonth()
      ? `${end.getDate()}, ${end.getFullYear()}`
      : end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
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
                ? 'bg-mint-100 text-eyebrow font-bold text-primary-deep'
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
  schedule,
  date,
  today,
  filter,
  outsideMonth,
  selected,
  onSelect,
}: {
  schedule: Schedule
  date: Date
  today: Date
  filter: Filter
  outsideMonth: boolean
  selected: boolean
  onSelect: () => void
}) {
  const doses = outsideMonth ? [] : visibleDoses(schedule, date, filter)
  // One dot per person with doses that day, in schedule order.
  const people = [...new Map(doses.map((dose) => [dose.member.id, dose.member])).values()]
  const missed = doses.filter((dose) => dose.status === 'missed').length
  const isToday = sameDay(date, today)
  const dateLabel = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-current={isToday ? 'date' : undefined}
      aria-label={[dateLabel, doses.length && doseCount(doses.length), missed && `${missed} missed`]
        .filter(Boolean)
        .join(', ')}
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
          {doseCount(doses.length)}
        </span>
      )}
      {missed > 0 && (
        <span aria-hidden="true" className="flex items-center gap-1 text-tiny font-extrabold text-danger-800">
          <MissedIcon className="size-3.5" />
          <span className="hidden sm:inline">{missed} missed</span>
        </span>
      )}
    </button>
  )
}

const doseCount = (count: number) => `${count} ${count === 1 ? 'dose' : 'doses'}`

function Legend({ schedule: { data, members }, filter }: { schedule: Schedule; filter: Filter }) {
  // People with a regular schedule get a legend entry; as-needed-only people don't.
  const scheduled = new Set(data.schedules.map((s) => s.medicationId))
  const scheduledMemberIds = new Set(data.medications.filter((m) => scheduled.has(m.id)).map((m) => m.memberId))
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

/** "6 scheduled · 3 taken · 1 missed · 2 upcoming", or a note when nothing is scheduled. */
function DaySummary({ schedule, date, filter }: { schedule: Schedule; date: Date; filter: Filter }) {
  const doses = visibleDoses(schedule, date, filter)
  const count = (status: string) => doses.filter((dose) => dose.status === status).length
  const taken = count('taken')
  const missed = count('missed')
  const due = count('due')
  const upcoming = count('upcoming')
  const who = filter === 'all' ? 'your family' : schedule.members.find((m) => m.id === filter)?.firstName

  const summary = doses.length
    ? [
        `${doses.length} scheduled`,
        taken && `${taken} taken`,
        missed && `${missed} missed`,
        due && `${due} due now`,
        upcoming && `${upcoming} upcoming`,
      ]
        .filter(Boolean)
        .join(' · ')
    : `No scheduled doses for ${who} on this day.`
  return <p className="text-eyebrow leading-normal text-dusk">{summary}</p>
}

/** The selected day's doses in Morning, Afternoon and Evening sections. */
function DayDoseList({ schedule, date, filter }: { schedule: Schedule; date: Date; filter: Filter }) {
  const doses = visibleDoses(schedule, date, filter)
  if (doses.length === 0) return null

  return (
    <DoseSections
      doses={doses.map((dose) => ({ dose, medication: dose.medication, member: dose.member }))}
      members={schedule.members}
      day={dateKey(date)}
      extra={({ dose, medication, member }) => (
        <>
          {dose.status === 'missed' && <MissedDoseActions dose={dose} medication={medication} member={member} />}
          <GoogleCalendarLink dose={dose} medication={medication} member={member} schedules={schedule.data.schedules} />
        </>
      )}
    />
  )
}

/** Opens Google Calendar's event page prefilled with this dose time, repeating daily. */
function GoogleCalendarLink({
  dose,
  medication,
  member,
  schedules,
}: {
  dose: ScheduledDose
  medication: Medication
  member: Member
  schedules: DoseSchedule[]
}) {
  const due = new Date(dose.dueAt)
  const time = `${String(due.getHours()).padStart(2, '0')}:${String(due.getMinutes()).padStart(2, '0')}`
  const event = doseEventAt(medication, member, schedules, time)
  // Nothing to add once the medication has ended
  if (!event) return null
  return (
    <a
      href={googleCalendarUrl(event)}
      target="_blank"
      rel="noopener noreferrer"
      className="self-start rounded-sm text-base font-bold text-ink underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      Add to Google Calendar
      <span className="sr-only">
        : {member.firstName}'s {medication.name} at {formatTime(dose.dueAt)}, daily (opens in a new tab)
      </span>
    </a>
  )
}

/**
 * "Add to your calendar": choose a person or everyone, then download one .ics file with all
 * their scheduled dose times as repeating events (ending on each medication's end date,
 * label directions in the description).
 */
function CalendarExportPanel({
  data,
  members,
  initial,
}: {
  data?: MedicationData
  members: Member[]
  initial: Filter
}) {
  const [person, setPerson] = useState<PersonChoice>(initial)
  const chosen = members.find((m) => m.id === person)
  const who = chosen ? chosen.firstName : 'everyone'
  const events = data ? familyDoseEvents(data, members, person) : []

  return (
    <Card size="panel" className="gap-5">
      <h2 className="text-title font-extrabold text-ink">Add to your calendar</h2>
      <PersonPicker members={members} value={person} onChange={setPerson} />
      {!data ? (
        <p className="text-base font-semibold text-ink">Loading the schedule…</p>
      ) : events.length === 0 ? (
        <p className="text-base font-semibold text-ink">No scheduled dose times for {who} to add.</p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-base leading-normal font-semibold text-ink">
            One file with {events.length} daily {events.length === 1 ? 'reminder' : 'reminders'} for {who}. Each
            repeats until its medication's end date, with the label directions included.
          </p>
          <ButtonLink
            href={icsDataUrl(events)}
            download={scheduleFileName(chosen ? chosen.firstName : 'family')}
            size="md"
            icon={<Icon src={downloadIcon} />}
            className="self-start"
          >
            Download calendar file (.ics)
          </ButtonLink>
          <p className="text-base font-semibold text-ink">In Google Calendar: Settings → Import</p>
        </div>
      )}
    </Card>
  )
}

function AsNeededNotes({ schedule: { data, members, now }, filter }: { schedule: Schedule; filter: Filter }) {
  const notes = data.medications
    .filter(
      (medication) =>
        medication.asNeeded &&
        (!medication.endDate || dateKey(now) <= medication.endDate) &&
        (filter === 'all' || medication.memberId === filter),
    )
    .flatMap((medication) => {
      const member = members.find((m) => m.id === medication.memberId)
      return member ? [{ medication, member }] : []
    })

  if (notes.length === 0) return null
  return (
    <div className="flex flex-col gap-3 text-eyebrow leading-[1.65] text-dusk">
      {notes.map(({ medication, member }) => (
        <p key={medication.id}>
          {member.firstName} · {medication.name} (as needed)
          <br />
          No fixed time.{' '}
          <Link
            to={`/medications?member=${member.id}&medication=${medication.id}`}
            className="rounded-sm font-bold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            View medication details
          </Link>{' '}
          for the recorded plan.
        </p>
      ))}
    </div>
  )
}
