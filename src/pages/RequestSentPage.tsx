import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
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
import { useTableChanges } from '../hooks/useLiveUpdates'
import { useAuth } from '../lib/auth'
import { initials } from '../lib/initials'
import { cancelRequest, getMyMemberships, homePath } from '../lib/membership'
import { supabase } from '../lib/supabase'

type PendingRequest = {
  /** The pending family_members row */
  id: string
  fullName: string
  inviteCode: string
  familyName: string
  coordinator: string
  /** ISO timestamp of when the request was sent */
  sentAt: string
}

const linkClasses =
  'rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt disabled:opacity-50'

const connectionProblem = 'Something went wrong. Check your connection and try again.'

function formatSentAt(iso: string) {
  const sent = new Date(iso)
  const time = sent.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const isToday = sent.toDateString() === new Date().toDateString()
  return isToday ? `Today, ${time}` : `${sent.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`
}

export default function RequestSentPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const userId = user!.id // RequireAuth guards this route
  const inviteCode = String(user!.user_metadata.join_code ?? '')

  const [request, setRequest] = useState<PendingRequest | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  /** True once the request is found to be declined or cancelled elsewhere */
  const [closed, setClosed] = useState(false)

  useEffect(() => {
    let current = true
    const load = async () => {
      const memberships = await getMyMemberships(userId)
      const pending = memberships.find((m) => m.status === 'pending')
      // Nothing waiting (approved, declined or never asked): go where they belong
      if (!pending) {
        if (current) navigate(homePath(memberships), { replace: true })
        return
      }
      const found = await supabase.rpc('find_family_by_code', { code: inviteCode })
      if (found.error) throw found.error
      const family = found.data.at(0)
      if (current) {
        setRequest({
          id: pending.id,
          fullName: `${pending.first_name} ${pending.last_name}`.trim(),
          inviteCode,
          familyName: family?.family_name ?? 'family you chose',
          coordinator: family?.coordinator_name ?? '',
          sentAt: pending.requested_at,
        })
      }
    }
    load().catch(() => current && setLoadFailed(true))
    return () => {
      current = false
    }
  }, [userId, inviteCode, navigate])

  // Move on as soon as the coordinator answers, without waiting for the button
  useTableChanges(
    ['family_members'],
    () => {
      if (!request || closed) return
      getMyMemberships(userId)
        .then((memberships) => {
          const mine = memberships.find((m) => m.id === request.id)
          if (mine?.status === 'approved') navigate('/family')
          else if (mine && mine.status !== 'pending') {
            setClosed(true)
            setMessage('This request is no longer open. You can send a new one with an invitation code.')
          }
        })
        .catch(() => {}) // "Check request status" is still there
    },
    `user_id=eq.${userId}`,
  )

  if (!request) {
    return (
      <p role="status" className="p-10 text-label font-semibold text-ink-soft">
        {loadFailed ? "We couldn't load your request. Check your connection and refresh the page." : 'Loading…'}
      </p>
    )
  }

  const coordinatorFirstName = request.coordinator.split(' ')[0] || 'your coordinator'

  const checkStatus = async () => {
    setBusy(true)
    setMessage('')
    try {
      const mine = (await getMyMemberships(userId)).find((m) => m.id === request.id)
      if (mine?.status === 'approved') return navigate('/family')
      if (mine?.status === 'pending') {
        setMessage(`Still waiting for ${coordinatorFirstName} to approve your request. Check back a little later.`)
      } else {
        setClosed(true)
        setMessage('This request is no longer open. You can send a new one with an invitation code.')
      }
    } catch {
      setMessage(connectionProblem)
    }
    setBusy(false)
  }

  const cancel = async () => {
    setBusy(true)
    setMessage('')
    try {
      // False means it was answered in the meantime, so show what happened instead
      if (!(await cancelRequest(request.id))) return checkStatus()
      navigate('/')
    } catch {
      setMessage(connectionProblem)
      setBusy(false)
    }
  }

  const steps = [
    { icon: circleCheckIcon, title: 'Account created', detail: 'Your personal space is ready.' },
    {
      icon: circleCheckIcon,
      title: `Request sent · ${formatSentAt(request.sentAt)}`,
      detail: `Invitation code: ${request.inviteCode || 'not saved'}`,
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
              {user!.email} when you're accepted.
            </p>
          </div>

          <div className="flex w-full items-center gap-3.5 rounded-tile border border-blue-200 bg-blue-50 p-5">
            <Avatar initials={initials(request.familyName)} tone="blue" size="lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="text-base font-bold text-navy">{request.familyName}</p>
              <p className="text-caption font-semibold text-blue-400">{request.coordinator || 'Your coordinator'} · Family coordinator</p>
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

          <Button variant="cobalt" size="lg" className="w-full" onClick={checkStatus} disabled={busy || closed}>
            Check request status
          </Button>
          <p role="status" className="-mt-3 text-center text-caption font-semibold text-navy empty:hidden">
            {message}
          </p>

          <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-caption">
            <Link to="/join" className={`${linkClasses} font-bold text-cobalt`}>
              Use a different invitation code
            </Link>
            {!closed && (
              <button type="button" onClick={cancel} disabled={busy} className={`${linkClasses} font-semibold text-blue-400`}>
                Cancel request
              </button>
            )}
            <button
              type="button"
              onClick={() => supabase.auth.signOut({ scope: 'local' })}
              className={`${linkClasses} font-semibold text-blue-400`}
            >
              Log out
            </button>
          </div>
        </Card>

        <p className="text-center text-caption font-semibold text-blue-400">
          No need to keep this page open. We'll let you know when you're in.
        </p>
      </main>
    </div>
  )
}
