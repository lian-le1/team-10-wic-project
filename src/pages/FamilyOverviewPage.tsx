import { useState } from 'react'
import { Link } from 'react-router'
import briefcaseMedicalIcon from '../assets/icons/briefcase-medical.svg'
import chevronUpIcon from '../assets/icons/chevron-up-cornflower.svg'
import clockIcon from '../assets/icons/clock-cornflower.svg'
import heartCornflowerIcon from '../assets/icons/heart-cornflower.svg'
import heartIcon from '../assets/icons/heart.svg'
import menuIcon from '../assets/icons/menu-cornflower.svg'
import messageCircleHeartIcon from '../assets/icons/message-circle-heart-white.svg'
import pillIcon from '../assets/icons/pill-sm.svg'
import Avatar from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import Card from '../components/ui/Card'
import Chip from '../components/ui/Chip'
import Icon from '../components/ui/Icon'
import {
  currentMember,
  currentMemberId,
  family,
  medicationById,
  medications,
  memberById,
  now,
  todaysCheckIns,
  todaysDoses,
  type Member,
} from '../data/placeholder'
import { cn } from '../lib/cn'
import { initials } from '../lib/initials'

const fullName = (member: Member) => `${member.firstName} ${member.lastName}`
const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

function greeting(date: Date) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/** "In 1 hr 30 min" when it's soon, otherwise a friendly part of the day. */
function whenLabel(dueAt: Date, from: Date) {
  const minutes = Math.round((dueAt.getTime() - from.getTime()) / 60000)
  if (minutes < 180) {
    const hours = Math.floor(minutes / 60)
    const rest = minutes % 60
    return `In ${hours ? `${hours} hr ` : ''}${rest ? `${rest} min` : ''}`.trim()
  }
  const hour = dueAt.getHours()
  if (hour < 17) return 'This afternoon'
  if (hour < 20) return 'This evening'
  return 'Tonight'
}

// Everything the screen shows, derived from the placeholder data.
const doses = todaysDoses.map((dose) => {
  const medication = medicationById(dose.medicationId)
  return { ...dose, medication, member: memberById(medication.memberId) }
})
const takenCount = doses.filter((dose) => dose.status === 'taken').length
const upcomingDoses = doses.filter((dose) => dose.status === 'upcoming')
const asNeeded = medications.filter((medication) => medication.asNeeded)
const checkedInIds = new Set(todaysCheckIns.map((checkIn) => checkIn.memberId))
const notCheckedIn = family.memberIds.filter((id) => !checkedInIds.has(id)).map(memberById)

export default function FamilyOverviewPage() {
  return (
    <div className="flex flex-col gap-7 px-5 py-8 md:p-10">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2.5">
          <h1 className="text-title-lg font-extrabold text-ink sm:text-headline-xs">
            {greeting(now)}, {currentMember.firstName} <span aria-hidden="true">☀️</span>
          </h1>
          <p className="text-label leading-[1.6] font-semibold text-primary">
            A little overview of the people you care about.
          </p>
        </div>
        {/* Check-ins can't be sent until there's a backend. */}
        <Button size="md" icon={<Icon src={messageCircleHeartIcon} />}>
          Send a check-in
        </Button>
      </div>

      <section aria-label="Today at a glance" className="grid gap-5 md:grid-cols-3">
        <Card tone="mint" size="sm" className="gap-4">
          <MetricLabel label="Today's doses" icon={pillIcon} className="text-ink-soft" />
          <MetricValue value={`${takenCount} of ${doses.length}`} caption="taken today" />
          <div
            role="progressbar"
            aria-label="Doses taken today"
            aria-valuemin={0}
            aria-valuemax={doses.length}
            aria-valuenow={takenCount}
            className="h-1.5 w-full overflow-hidden rounded-segment bg-mint-300"
          >
            <div
              className="h-full rounded-segment bg-primary"
              style={{ width: `${(takenCount / doses.length) * 100}%` }}
            />
          </div>
        </Card>
        <Card tone="cornflower" size="sm" className="gap-4">
          <MetricLabel label="Family check-ins" icon={heartCornflowerIcon} className="text-cornflower-700" />
          <MetricValue
            value={`${checkedInIds.size} of ${family.memberIds.length}`}
            caption="feeling connected"
            className="text-cornflower-700"
          />
        </Card>
        <Card tone="surface" size="sm" className="gap-4">
          <MetricLabel label="Active medications" icon={briefcaseMedicalIcon} className="text-primary" />
          <MetricValue value={String(medications.length)} caption="across your family" />
        </Card>
      </section>

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <TodaysSchedule />
        <div className="flex flex-col gap-5 xl:w-85 xl:shrink-0">
          <UpcomingMedications />
          <FamilyCheckIns />
        </div>
      </div>

      <p className="text-micro leading-normal font-semibold text-primary">
        Illustrative sample information only. CareCapsule does not provide medical advice. Contact your care team with
        medication questions.
      </p>
    </div>
  )
}

function MetricLabel({ label, icon, className }: { label: string; icon: string; className: string }) {
  return (
    <div className="flex items-start justify-between">
      <h2 className={cn('text-caption font-semibold', className)}>{label}</h2>
      <Icon src={icon} />
    </div>
  )
}

function MetricValue({ value, caption, className }: { value: string; caption: string; className?: string }) {
  return (
    <p className={cn('flex items-baseline gap-2.5', className ?? 'text-ink')}>
      <span className="text-metric font-extrabold">{value}</span>
      <span className={cn('text-caption font-semibold', !className && 'text-ink-soft')}>{caption}</span>
    </p>
  )
}

function TodaysSchedule() {
  return (
    <Card size="panel" className="min-w-0 flex-1 gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1.25">
          <h2 className="text-title font-extrabold text-ink">Today's schedule</h2>
          <p className="text-caption font-semibold text-ink-subtle">
            {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · {doses.length}{' '}
            scheduled doses
          </p>
        </div>
        <Link
          to="/family/calendar"
          className="rounded-sm text-caption font-bold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          View calendar ↗
        </Link>
      </div>

      <div>
        <div aria-hidden="true" className="hidden gap-4 pb-5 text-micro font-bold text-ink-subtle sm:flex">
          <span className="w-20.5">TIME</span>
          <span className="flex-1">PERSON &amp; MEDICATION</span>
          <span className="w-22.5">STATUS</span>
        </div>
        <ul>
          {doses.map((dose) => {
            const isSelf = dose.member.id === currentMemberId
            return (
              <li key={dose.id} className="flex items-center gap-3 border-b border-primary py-3.25 sm:gap-4">
                <time dateTime={dose.dueAt} className="w-16 shrink-0 text-caption font-semibold text-ink-subtle sm:w-20.5">
                  {formatTime(dose.dueAt)}
                </time>
                {/* The first name is shown below, so the avatar can go on narrow screens to give the name room. */}
                <span className="hidden sm:block">
                  <Avatar initials={initials(fullName(dose.member))} tone={isSelf ? 'self' : 'mint'} size="sm" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1.25">
                  <p className="text-label font-bold text-ink">
                    {dose.medication.name} · {dose.medication.strength}
                  </p>
                  <p className="text-caption font-semibold text-ink-subtle">{dose.member.firstName}</p>
                </div>
                <div className="flex shrink-0 justify-end sm:w-22.5">
                  <Chip variant="tag" tone={dose.status === 'taken' ? 'mint' : 'quiet'}>
                    {dose.status === 'taken' ? 'Taken' : 'Upcoming'}
                  </Chip>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {asNeeded.map((medication) => (
        <p key={medication.id} className="text-caption leading-normal font-semibold text-ink-subtle">
          {memberById(medication.memberId).firstName}'s {medication.name} is listed as needed and has no scheduled dose
          today.
        </p>
      ))}
    </Card>
  )
}

function UpcomingMedications() {
  const [open, setOpen] = useState(true)

  return (
    <Card tone="cornflower" size="panel" className="gap-5">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="upcoming-medications"
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center gap-2.5 rounded-sm text-left text-body-lg leading-normal font-extrabold text-cornflower-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cornflower-500"
        >
          <Icon src={menuIcon} />
          <span className="flex-1">Upcoming medications</span>
          <Icon src={chevronUpIcon} className={cn('transition-transform', !open && 'rotate-180')} />
        </button>
      </h2>
      {open && (
        <ul id="upcoming-medications" className="flex flex-col gap-5">
          {upcomingDoses.map((dose) => (
            <li key={dose.id} className="flex items-start gap-3 text-caption text-cornflower-700">
              <Icon src={clockIcon} />
              <div className="flex flex-col gap-1.25">
                <p className="font-bold">
                  {formatTime(dose.dueAt)} · {whenLabel(new Date(dose.dueAt), now)}
                </p>
                <p className="font-semibold">
                  {dose.member.firstName} · {dose.medication.name}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function FamilyCheckIns() {
  return (
    <Card size="panel" className="gap-5">
      <div className="flex items-start justify-between">
        <h2 className="text-body-xl leading-normal font-extrabold text-ink">Family check-ins</h2>
        <Icon src={heartIcon} />
      </div>
      <ul className="flex flex-col gap-5">
        {todaysCheckIns.map((checkIn) => {
          const member = memberById(checkIn.memberId)
          return (
            <li key={checkIn.id} className="flex items-start gap-2.5 text-caption">
              <Avatar initials={initials(fullName(member))} size="xs" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.25">
                <p className="font-bold text-ink">
                  {member.id === currentMemberId ? 'You' : member.firstName} · {formatTime(checkIn.sentAt)}
                </p>
                <p className="leading-normal font-semibold text-ink-soft">"{checkIn.message}"</p>
              </div>
            </li>
          )
        })}
      </ul>
      {/* Nudges need a backend; these buttons do nothing yet. */}
      {notCheckedIn.map((member) => (
        <button
          key={member.id}
          type="button"
          className="self-start rounded-sm text-left text-caption font-bold text-cobalt underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt"
        >
          {member.firstName} hasn't checked in yet · Send a nudge ↗
        </button>
      ))}
    </Card>
  )
}
