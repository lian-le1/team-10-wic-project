import { Link, useLocation } from 'react-router'
import chevronDownIcon from '../assets/icons/chevron-down.svg'
import circleCheckIcon from '../assets/icons/circle-check.svg'
import clockIcon from '../assets/icons/clock-cobalt.svg'
import mailCheckIcon from '../assets/icons/mail-check.svg'
import Logo from '../components/Logo'
import Avatar from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import Card from '../components/ui/Card'
import Chip from '../components/ui/Chip'
import Icon from '../components/ui/Icon'
import IconBadge from '../components/ui/IconBadge'

/** What the Join screen passes along in router state after a join request is submitted. */
export type JoinRequest = {
  fullName: string
  email: string
  inviteCode: string
  familyName: string
  coordinator: string
  /** ISO timestamp of when the request was sent */
  sentAt: string
}

// Shown when the page is opened directly (no router state). Placeholder until Supabase exists.
const sampleRequest: JoinRequest = {
  fullName: 'Sophie Lane',
  email: 'sophie.lane@example.com',
  inviteCode: 'MORGAN-26',
  familyName: 'Morgan family',
  coordinator: 'Emma Morgan',
  sentAt: new Date().toISOString(),
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function formatSentAt(iso: string) {
  const sent = new Date(iso)
  const time = sent.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const isToday = sent.toDateString() === new Date().toDateString()
  return isToday ? `Today, ${time}` : `${sent.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`
}

export default function RequestSentPage() {
  const request = (useLocation().state as JoinRequest | null) ?? sampleRequest
  const coordinatorFirstName = request.coordinator.split(' ')[0]

  const steps = [
    { icon: circleCheckIcon, title: 'Account created', detail: 'Your personal space is ready.' },
    {
      icon: circleCheckIcon,
      title: `Request sent · ${formatSentAt(request.sentAt)}`,
      detail: `Invitation code: ${request.inviteCode}`,
    },
    {
      icon: clockIcon,
      title: 'Family approval',
      detail: "Your family's information stays private until you're accepted.",
    },
  ]

  return (
    <div className="flex min-h-screen flex-col items-center gap-10 bg-linear-to-r from-canvas to-canvas-tint pb-10">
      <header className="flex h-16 w-full items-center justify-between px-5 md:h-24 md:px-10 lg:px-gutter">
        <Logo />
        {/* Account menu isn't built yet, so the chevron is decorative for now. */}
        <div className="flex items-center gap-3">
          <Avatar initials={initials(request.fullName)} />
          <span className="hidden text-label font-semibold text-ink sm:inline">{request.fullName}</span>
          <Icon src={chevronDownIcon} />
        </div>
      </header>

      <main className="flex w-full flex-col items-center gap-10 px-5">
        <Card tone="soft" size="lg" shadow="raised" className="w-full max-w-170 items-center gap-7">
          <IconBadge tone="blue" className="size-22">
            <Icon src={mailCheckIcon} />
          </IconBadge>

          <Chip variant="status" tone="cornflower">
            Waiting for family approval
          </Chip>

          <div className="flex flex-col gap-7 text-center">
            <h1 className="text-title-lg font-extrabold text-navy sm:text-headline-sm sm:leading-normal">
              You've made the first connection.
            </h1>
            <p className="text-base leading-[1.7] font-semibold wrap-break-word text-slate">
              Your request to join the {request.familyName} is on its way to {coordinatorFirstName}. We'll email{' '}
              {request.email} when you're accepted.
            </p>
          </div>

          <div className="flex w-full items-center gap-3.5 rounded-tile border border-blue-200 bg-blue-50 p-5">
            <Avatar initials={initials(request.familyName)} tone="blue" size="lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="text-base font-bold text-navy">{request.familyName}</p>
              <p className="text-caption font-semibold text-blue-400">{request.coordinator} · Family coordinator</p>
            </div>
            <Icon src={clockIcon} />
          </div>

          <ol aria-label="Request progress" className="flex w-full flex-col gap-5.5">
            {steps.map((step) => (
              <li key={step.title} className="flex items-start gap-3.5">
                <Icon src={step.icon} />
                <div className="flex flex-col gap-1.25">
                  <p className="text-label font-bold text-navy">{step.title}</p>
                  <p className="text-caption leading-normal font-semibold text-blue-400">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>

          {/* No backend yet; wire this up to re-check the request once Supabase exists. */}
          <Button variant="cobalt" size="lg" className="w-full">
            Check request status
          </Button>

          <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-caption">
            <Link
              to="/join"
              className="rounded-sm font-bold text-cobalt underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt"
            >
              Use a different invitation code
            </Link>
            {/* Cancelling only leaves the page for now; there's no stored request to delete yet. */}
            <Link
              to="/"
              className="rounded-sm font-semibold text-blue-400 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt"
            >
              Cancel request
            </Link>
          </div>
        </Card>

        <p className="text-center text-caption font-semibold text-blue-400">
          No need to keep this page open. We'll let you know when you're in.
        </p>
      </main>
    </div>
  )
}
