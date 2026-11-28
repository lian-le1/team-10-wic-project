import { useRef, useState, type FormEvent, type RefObject } from 'react'
import { Link } from 'react-router'
import checkIcon from '../assets/icons/check-white.svg'
import copyIcon from '../assets/icons/copy-cornflower.svg'
import ellipsisIcon from '../assets/icons/ellipsis.svg'
import mailIcon from '../assets/icons/mail-white.svg'
import shieldCheckIcon from '../assets/icons/shield-check-md.svg'
import userPlusIcon from '../assets/icons/user-plus-white.svg'
import Avatar from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import Card from '../components/ui/Card'
import Chip from '../components/ui/Chip'
import Icon from '../components/ui/Icon'
import SelectField from '../components/ui/SelectField'
import TextField from '../components/ui/TextField'
import {
  currentMemberId,
  family,
  medications,
  memberById,
  members,
  now,
  pendingJoinRequests,
  todaysCheckIns,
  type PendingJoinRequest,
} from '../data/placeholder'
import { cn } from '../lib/cn'
import { initials } from '../lib/initials'

type Tab = 'members' | 'requests' | 'settings'

/** What a member card shows; built from placeholder members, or from an accepted request. */
type MemberCardData = {
  id: string
  fullName: string
  roleLine: string
  medicationCount: number
  /** e.g. "Checked in · 10:15 AM"; undefined when they haven't checked in */
  checkIn?: string
}

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

function formatRequestedAt(iso: string) {
  const date = new Date(iso)
  const day =
    date.toDateString() === now.toDateString()
      ? 'Today'
      : date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
  return `${day} at ${formatTime(iso)}`
}

const creator = memberById(family.createdByMemberId)

// Coordinator first, then everyone else in family order.
const familyMemberCards: MemberCardData[] = [...members]
  .sort((a, b) => Number(b.role === 'coordinator') - Number(a.role === 'coordinator'))
  .map((member) => {
    const checkIn = todaysCheckIns.find((c) => c.memberId === member.id)
    const who = member.id === currentMemberId ? 'You' : member.relationship
    return {
      id: member.id,
      fullName: `${member.firstName} ${member.lastName}`,
      roleLine: [who, member.role === 'coordinator' ? 'Coordinator' : 'Member'].filter(Boolean).join(' · '),
      medicationCount: medications.filter((m) => m.memberId === member.id).length,
      checkIn: checkIn && `Checked in · ${formatTime(checkIn.sentAt)}`,
    }
  })

export default function FamilyManagementPage() {
  const [tab, setTab] = useState<Tab>('members')
  // Accept/decline only change this screen for now; with Supabase they'd update the family.
  const [requests, setRequests] = useState(pendingJoinRequests)
  const [accepted, setAccepted] = useState<MemberCardData[]>([])
  const inviteEmailRef = useRef<HTMLInputElement>(null)

  const memberCards = [...familyMemberCards, ...accepted]

  const accept = (request: PendingJoinRequest) => {
    setRequests((list) => list.filter((r) => r.id !== request.id))
    setAccepted((list) => [
      ...list,
      { id: request.id, fullName: request.fullName, roleLine: 'New · Member', medicationCount: 0 },
    ])
  }
  const decline = (request: PendingJoinRequest) => setRequests((list) => list.filter((r) => r.id !== request.id))

  const goToInvite = () => {
    inviteEmailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    inviteEmailRef.current?.focus({ preventScroll: true })
  }

  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: 'members', label: 'Members', count: memberCards.length },
    { value: 'requests', label: 'Join requests', count: requests.length },
    { value: 'settings', label: 'Family settings' },
  ]

  return (
    <div className="flex flex-col gap-7 px-5 py-8 md:p-10">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2.5">
          <h1 className="text-title-lg font-extrabold text-ink sm:text-headline-xs">Your circle of care.</h1>
          <p className="text-label leading-[1.6] font-semibold text-ink-subtle">
            {family.name} · {memberCards.length} members · Created by {creator.firstName} {creator.lastName}
          </p>
        </div>
        <Button size="md" icon={<Icon src={userPlusIcon} />} onClick={goToInvite}>
          Invite a member
        </Button>
      </div>

      <div role="tablist" aria-label="Family management" className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {tabs.map((item) => {
          const selected = tab === item.value
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              id={`tab-${item.value}`}
              aria-selected={selected}
              aria-controls="family-tabpanel"
              onClick={() => setTab(item.value)}
              className={cn(
                'whitespace-pre rounded-full transition',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                selected
                  ? 'border border-mint-line bg-mint-100 px-3 py-1.5 text-eyebrow font-bold text-primary'
                  : cn('text-label font-semibold hover:underline', item.count ? 'text-primary' : 'text-ink-subtle'),
              )}
            >
              {item.label}
              {item.count !== undefined && `  ${item.count}`}
            </button>
          )
        })}
      </div>

      <div id="family-tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="flex flex-col gap-6">
        {tab === 'members' && (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {memberCards.map((member) => (
              <li key={member.id}>
                <MemberCard member={member} />
              </li>
            ))}
          </ul>
        )}

        {tab === 'settings' ? (
          <Card tone="soft" size="panel" className="max-w-xl items-start gap-3">
            <h2 className="text-title font-extrabold text-ink">Family settings</h2>
            <p className="text-label leading-[1.6] font-semibold text-ink-soft">
              Renaming the family and choosing who can see what are on their way. For now, you can invite people and
              review join requests here.
            </p>
          </Card>
        ) : (
          <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
            <div className="flex min-w-0 flex-1 flex-col gap-6">
              <JoinRequests requests={requests} onAccept={accept} onDecline={decline} />
              <Card tone="mint" size="panel" className="gap-5">
                <div className="flex items-start gap-3">
                  <Icon src={shieldCheckIcon} />
                  <h2 className="text-base font-extrabold text-ink">Thoughtful sharing, by invitation.</h2>
                </div>
                <p className="text-caption leading-[1.6] font-semibold text-ink-muted">
                  As coordinator, you review new members and manage invitations. Share your family code only with people
                  you trust.
                </p>
              </Card>
            </div>
            <InvitePanel emailRef={inviteEmailRef} />
          </div>
        )}
      </div>

      <p className="text-micro leading-normal font-semibold text-ink-faint">
        Illustrative sample information only. CareCapsule does not provide medical advice. Contact your care team with
        medication questions.
      </p>
    </div>
  )
}

function MemberCard({ member }: { member: MemberCardData }) {
  return (
    <Card tone="soft" size="sm" className="h-full gap-4">
      <div className="flex items-center justify-between">
        <Avatar initials={initials(member.fullName)} tone={member.checkIn ? 'mint' : 'quiet'} size="profile" />
        {/* Member options (change role, remove) aren't designed yet, so this is decorative. */}
        <Icon src={ellipsisIcon} />
      </div>
      <div className="flex flex-col gap-1.75">
        <h3 className="text-body-lg leading-normal font-extrabold text-ink">{member.fullName}</h3>
        <p className="text-caption font-semibold text-ink-subtle">{member.roleLine}</p>
      </div>
      {member.medicationCount > 0 ? (
        <Link
          to={`/medications?member=${member.id}`}
          className="self-start rounded-sm text-caption font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {member.medicationCount} {member.medicationCount === 1 ? 'medication' : 'medications'}
        </Link>
      ) : (
        <p className="text-caption font-semibold text-ink-subtle">No medications yet</p>
      )}
      <p className={cn('text-micro font-semibold', member.checkIn ? 'text-ink-subtle' : 'text-ink-faint')}>
        {member.checkIn ?? 'Not checked in yet'}
      </p>
    </Card>
  )
}

function JoinRequests({
  requests,
  onAccept,
  onDecline,
}: {
  requests: PendingJoinRequest[]
  onAccept: (request: PendingJoinRequest) => void
  onDecline: (request: PendingJoinRequest) => void
}) {
  return (
    <Card tone="soft" size="panel" className="gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-title font-extrabold text-ink">
          {requests.length ? 'A new connection is waiting.' : 'No requests waiting.'}
        </h2>
        {requests.length > 0 && (
          <Chip variant="tag" tone="soft">
            {requests.length} {requests.length === 1 ? 'request' : 'requests'}
          </Chip>
        )}
      </div>

      {requests.length === 0 && (
        <p className="text-caption leading-[1.65] font-semibold text-ink-subtle">
          When someone uses your family code, their request will appear here for you to review.
        </p>
      )}

      {requests.map((request) => {
        const firstName = request.fullName.split(' ')[0]
        return (
          <div key={request.id} className="flex flex-col gap-5">
            <div className="flex items-center gap-3.5">
              <Avatar initials={initials(request.fullName)} tone="quiet" size="profile" />
              <div className="flex min-w-0 flex-col gap-1.5">
                <p className="text-base font-extrabold text-ink">{request.fullName}</p>
                <p className="text-caption font-semibold break-all text-ink-subtle">{request.email}</p>
                <p className="text-eyebrow font-semibold text-ink-subtle">
                  {formatRequestedAt(request.requestedAt)} · Code {request.inviteCode}
                </p>
              </div>
            </div>
            <p className="text-caption leading-[1.65] font-semibold text-ink-subtle">
              Only approve people you recognize. Once accepted, {firstName} can see your family's shared medication
              schedule and check-ins.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                size="md"
                icon={<Icon src={checkIcon} />}
                onClick={() => onAccept(request)}
                aria-label={`Accept ${request.fullName}'s request`}
              >
                Accept request
              </Button>
              <Button
                variant="quiet"
                size="md"
                onClick={() => onDecline(request)}
                aria-label={`Decline ${request.fullName}'s request`}
              >
                Decline
              </Button>
            </div>
          </div>
        )
      })}
    </Card>
  )
}

function InvitePanel({ emailRef }: { emailRef: RefObject<HTMLInputElement | null> }) {
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  // No email service yet: confirm on screen instead of sending.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    setSentTo(String(new FormData(form).get('email')))
    form.reset()
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(family.inviteCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard can be blocked (e.g. insecure context); the code is still visible to copy by hand.
    }
  }

  return (
    <Card tone="cornflower" size="panel" className="gap-5 xl:w-105 xl:shrink-0">
      <div className="flex flex-col gap-2.25 text-cornflower-700">
        <h2 className="text-title font-extrabold">Add someone to your circle</h2>
        <p className="text-caption leading-[1.6] font-semibold">Send a private invitation to a loved one.</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <TextField
          ref={emailRef}
          tone="cornflower"
          label="Email address"
          name="email"
          type="email"
          autoComplete="off"
          required
          placeholder="noah.turner@example.com"
          onChange={() => setSentTo(null)}
        />
        <SelectField
          tone="cornflower"
          label="Invite as"
          name="role"
          defaultValue="member"
          options={[
            { value: 'member', label: 'Family member' },
            { value: 'coordinator', label: 'Coordinator' },
          ]}
        />
        <Button type="submit" variant="cornflower" size="md" icon={<Icon src={mailIcon} />} className="w-full">
          Send invitation
        </Button>
        <p aria-live="polite" className="-mt-2 text-eyebrow font-semibold text-cornflower-700 empty:hidden">
          {sentTo && `Invitation ready for ${sentTo}. Email sending isn't connected yet.`}
        </p>
      </form>

      <div className="flex items-center gap-3 rounded-brand border border-mint-line bg-mint-50 p-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-cornflower-700">
          <p className="text-micro font-bold">OR SHARE YOUR FAMILY CODE</p>
          <p className="text-body-xl leading-normal font-extrabold">{family.inviteCode}</p>
        </div>
        <button
          type="button"
          onClick={copyCode}
          aria-label={copied ? 'Family code copied' : 'Copy family code'}
          className="flex items-center gap-1.5 rounded-sm text-eyebrow font-bold text-cornflower-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cornflower-500"
        >
          {copied && <span aria-hidden="true">Copied</span>}
          <Icon src={copyIcon} />
        </button>
      </div>

      <p className="text-micro leading-[1.6] font-semibold text-cornflower-700">
        Invited people will still need your approval before joining.
      </p>
    </Card>
  )
}
