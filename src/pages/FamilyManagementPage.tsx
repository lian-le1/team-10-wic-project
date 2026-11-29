import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { Navigate } from 'react-router'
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
import { useAuth } from '../lib/auth'
import { cn } from '../lib/cn'
import {
  acceptRequest,
  addMemberWithoutLogin,
  changeRole,
  declineRequest,
  loadFamily,
  refusalMessage,
  removeMember,
  saveInvitation,
  type FamilyData,
  type FamilyMember,
  type Role,
} from '../lib/family'
import { initials } from '../lib/initials'

type Tab = 'members' | 'requests' | 'settings'

/** Runs a change, reloads the family, and reports a refusal. Resolves to true on success. */
type Act = (change: () => Promise<void>, done?: string) => Promise<boolean>

const roleOptions: { value: Role; label: string }[] = [
  { value: 'member', label: 'Family member' },
  { value: 'coordinator', label: 'Coordinator' },
]

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

function formatRequestedAt(iso: string) {
  const date = new Date(iso)
  const day =
    date.toDateString() === new Date().toDateString()
      ? 'Today'
      : date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
  return `${day} at ${formatTime(iso)}`
}

export default function FamilyManagementPage() {
  const { user } = useAuth()
  const userId = user!.id // RequireAuth guards this route
  const [data, setData] = useState<FamilyData | null>(null)
  const [redirect, setRedirect] = useState('')
  const [loadFailed, setLoadFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ text: string; failed: boolean } | null>(null)
  const [tab, setTab] = useState<Tab>('members')
  const inviteEmailRef = useRef<HTMLInputElement>(null)

  const reload = useCallback(
    () =>
      loadFamily(userId).then(
        (result) => {
          if ('redirect' in result) setRedirect(result.redirect)
          else setData(result)
          setLoadFailed(false)
        },
        () => setLoadFailed(true),
      ),
    [userId],
  )

  useEffect(() => {
    void reload()
  }, [reload])

  if (redirect) return <Navigate to={redirect} replace />
  if (!data) {
    return (
      <p role="status" className="p-10 text-label font-semibold text-ink-soft">
        {loadFailed ? "We couldn't load your family. Check your connection and refresh the page." : 'Loading…'}
      </p>
    )
  }

  const { family, me, members, requests } = data
  const isCoordinator = me.role === 'coordinator'
  // Someone demoted while on the requests tab drops back to the members
  const activeTab = tab === 'requests' && !isCoordinator ? 'members' : tab

  const act: Act = async (change, done) => {
    setBusy(true)
    setNotice(null)
    let succeeded = false
    try {
      await change()
      succeeded = true
      if (done) setNotice({ text: done, failed: false })
    } catch (error) {
      setNotice({ text: refusalMessage(error), failed: true })
    }
    // Reload either way: after a refusal the screen may be out of date
    await reload()
    setBusy(false)
    return succeeded
  }

  const goToInvite = () => {
    inviteEmailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    inviteEmailRef.current?.focus({ preventScroll: true })
  }

  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: 'members', label: 'Members', count: members.length },
    ...(isCoordinator ? [{ value: 'requests' as const, label: 'Join requests', count: requests.length }] : []),
    { value: 'settings', label: 'Family settings' },
  ]

  return (
    <div className="flex flex-col gap-7 px-5 py-8 md:p-10">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2.5">
          <h1 className="text-title-lg font-extrabold text-ink sm:text-headline-xs">Your circle of care.</h1>
          <p className="text-label leading-[1.6] font-semibold text-ink-subtle">
            {family.name} · {members.length} {members.length === 1 ? 'member' : 'members'}
            {family.creatorName && ` · Created by ${family.creatorName}`}
          </p>
        </div>
        {isCoordinator && activeTab !== 'settings' && (
          <Button size="md" icon={<Icon src={userPlusIcon} />} onClick={goToInvite}>
            Invite a member
          </Button>
        )}
      </div>

      <div role="tablist" aria-label="Family management" className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {tabs.map((item) => {
          const selected = activeTab === item.value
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

      <p
        role="status"
        className={cn(
          'rounded-brand-sm border p-4 text-label font-bold empty:hidden',
          notice?.failed ? 'border-cornflower-300 bg-cornflower-50 text-cornflower-700' : 'border-mint-line bg-mint-100 text-ink',
        )}
      >
        {notice?.text}
        {loadFailed && ' This screen may be out of date. Refresh the page.'}
      </p>

      <div id="family-tabpanel" role="tabpanel" aria-labelledby={`tab-${activeTab}`} className="flex flex-col gap-6">
        {activeTab === 'members' && (
          <ul className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {members.map((member) => (
              <li key={member.id}>
                <MemberCard
                  member={member}
                  isSelf={member.id === me.id}
                  canManage={isCoordinator}
                  busy={busy}
                  act={act}
                />
              </li>
            ))}
          </ul>
        )}

        {activeTab === 'settings' ? (
          <Card tone="soft" size="panel" className="max-w-xl items-start gap-3">
            <h2 className="text-title font-extrabold text-ink">Family settings</h2>
            <p className="text-label leading-[1.6] font-semibold text-ink-soft">
              Renaming the family and choosing who can see what are on their way.
            </p>
          </Card>
        ) : (
          <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
            <div className="flex min-w-0 flex-1 flex-col gap-6">
              {isCoordinator && <JoinRequests requests={requests} code={family.inviteCode} busy={busy} act={act} />}
              {isCoordinator && activeTab === 'members' && (
                <AddMemberForm familyId={family.id} memberCount={members.length} busy={busy} act={act} />
              )}
              <Card tone="mint" size="panel" className="gap-5">
                <div className="flex items-start gap-3">
                  <Icon src={shieldCheckIcon} />
                  <h2 className="text-base font-extrabold text-ink">Thoughtful sharing, by invitation.</h2>
                </div>
                <p className="text-caption leading-[1.6] font-semibold text-ink-muted">
                  {isCoordinator
                    ? 'As coordinator, you review new members and manage invitations.'
                    : 'Your coordinator reviews every new member.'}{' '}
                  Share your family code only with people you trust.
                </p>
              </Card>
            </div>
            <Card tone="cornflower" size="panel" className="gap-5 xl:w-105 xl:shrink-0">
              {isCoordinator && (
                <InviteForm familyId={family.id} memberId={me.id} emailRef={inviteEmailRef} busy={busy} act={act} />
              )}
              <FamilyCode code={family.inviteCode} heading={isCoordinator ? 'OR SHARE YOUR FAMILY CODE' : 'FAMILY CODE'} />
              <p className="text-micro leading-[1.6] font-semibold text-cornflower-700">
                People who use the code still need a coordinator's approval before joining.
              </p>
            </Card>
          </div>
        )}
      </div>

      <p className="text-micro leading-normal font-semibold text-ink-faint">
        CareCapsule does not provide medical advice. Contact your care team with medication questions.
      </p>
    </div>
  )
}

function MemberCard({
  member,
  isSelf,
  canManage,
  busy,
  act,
}: {
  member: FamilyMember
  isSelf: boolean
  canManage: boolean
  busy: boolean
  act: Act
}) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const roleLine = [
    isSelf ? 'You' : member.relationship,
    member.role === 'coordinator' ? 'Coordinator' : 'Member',
    !member.hasLogin && 'No login',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Card tone="soft" size="sm" className="gap-4">
      <div className="flex items-center justify-between">
        <Avatar initials={initials(member.fullName)} tone={member.checkedInAt ? 'mint' : 'quiet'} size="profile" />
        {canManage && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={`Manage ${member.fullName}`}
            onClick={() => {
              setOpen((value) => !value)
              setConfirming(false)
            }}
            className="rounded-full p-1 hover:bg-mint-50 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Icon src={ellipsisIcon} />
          </button>
        )}
      </div>
      <div className="flex flex-col gap-1.75">
        <h3 className="text-body-lg leading-normal font-extrabold wrap-break-word text-ink">{member.fullName}</h3>
        <p className="text-caption font-semibold text-ink-subtle">{roleLine}</p>
      </div>
      <p className="text-caption font-semibold text-ink-subtle">
        {member.medicationCount === 0
          ? 'No medications yet'
          : `${member.medicationCount} ${member.medicationCount === 1 ? 'medication' : 'medications'}`}
      </p>
      <p className={cn('text-micro font-semibold', member.checkedInAt ? 'text-ink-subtle' : 'text-ink-faint')}>
        {member.checkedInAt ? `Checked in · ${formatTime(member.checkedInAt)}` : 'Not checked in yet'}
      </p>

      {canManage && open && (
        <div className="flex flex-col gap-3 border-t border-mint-200 pt-4">
          {/* Someone without a login can't be a coordinator. You can change your own role, not remove yourself. */}
          {member.hasLogin && (
            <SelectField
              label="Role"
              value={member.role}
              disabled={busy}
              options={roleOptions}
              onChange={(event) => {
                const role = event.target.value as Role
                void act(() => changeRole(member.id, role), `${member.firstName}'s role was updated.`)
              }}
            />
          )}
          {!isSelf &&
            (confirming ? (
              <>
                <p className="text-caption leading-normal font-semibold text-ink">
                  Remove {member.firstName}? Their records are kept but hidden
                  {member.hasLogin && ', and they lose access'}.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void act(() => removeMember(member.id), `${member.fullName} was removed from the family.`)
                    }
                  >
                    Yes, remove
                  </Button>
                  <Button variant="quiet" size="sm" onClick={() => setConfirming(false)}>
                    Keep
                  </Button>
                </div>
              </>
            ) : (
              <Button variant="quiet" size="sm" onClick={() => setConfirming(true)}>
                Remove from family
              </Button>
            ))}
        </div>
      )}
    </Card>
  )
}

function JoinRequests({
  requests,
  code,
  busy,
  act,
}: {
  requests: FamilyMember[]
  code: string
  busy: boolean
  act: Act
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

      {requests.map((request) => (
        <div key={request.id} className="flex flex-col gap-5">
          <div className="flex items-center gap-3.5">
            <Avatar initials={initials(request.fullName)} tone="quiet" size="profile" />
            <div className="flex min-w-0 flex-col gap-1.5">
              <p className="text-base font-extrabold text-ink">{request.fullName}</p>
              <p className="text-caption font-semibold break-all text-ink-subtle">{request.email}</p>
              <p className="text-eyebrow font-semibold text-ink-subtle">
                {formatRequestedAt(request.requestedAt)} · Code {code}
              </p>
            </div>
          </div>
          <p className="text-caption leading-[1.65] font-semibold text-ink-subtle">
            Only approve people you recognize. Once accepted, {request.firstName} can see your family's shared
            medication schedule and check-ins.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              size="md"
              icon={<Icon src={checkIcon} />}
              disabled={busy}
              onClick={() => void act(() => acceptRequest(request.id), `${request.fullName} joined the family.`)}
              aria-label={`Accept ${request.fullName}'s request`}
            >
              Accept request
            </Button>
            <Button
              variant="quiet"
              size="md"
              disabled={busy}
              onClick={() => void act(() => declineRequest(request.id), `${request.fullName}'s request was declined.`)}
              aria-label={`Decline ${request.fullName}'s request`}
            >
              Decline
            </Button>
          </div>
        </div>
      ))}
    </Card>
  )
}

function AddMemberForm({
  familyId,
  memberCount,
  busy,
  act,
}: {
  familyId: string
  memberCount: number
  busy: boolean
  act: Act
}) {
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const read = (name: string) => String(data.get(name)).trim()
    const person = { firstName: read('firstName'), lastName: read('lastName'), relationship: read('relationship') }
    if (!person.firstName) return
    const added = await act(
      () => addMemberWithoutLogin(familyId, person, memberCount),
      `${person.firstName} was added to the family.`,
    )
    if (added) form.reset()
  }

  return (
    <Card tone="soft" size="panel" className="gap-5">
      <div className="flex flex-col gap-2.25">
        <h2 className="text-title font-extrabold text-ink">Add someone without a login</h2>
        <p className="text-caption leading-[1.6] font-semibold text-ink-subtle">
          For a loved one who won't use the app, such as a parent. Your family can keep their medications for them.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-x-4">
          <TextField label="First name" name="firstName" autoComplete="off" required />
          <TextField label="Last name (optional)" name="lastName" autoComplete="off" />
          <TextField
            label="Relationship (optional)"
            name="relationship"
            autoComplete="off"
            placeholder="e.g. Dad"
            className="sm:col-span-2"
          />
        </div>
        <Button type="submit" size="md" icon={<Icon src={userPlusIcon} />} disabled={busy} className="self-start">
          Add to family
        </Button>
      </form>
    </Card>
  )
}

function InviteForm({
  familyId,
  memberId,
  emailRef,
  busy,
  act,
}: {
  familyId: string
  memberId: string
  emailRef: RefObject<HTMLInputElement | null>
  busy: boolean
  act: Act
}) {
  const [savedFor, setSavedFor] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get('email')).trim()
    setSavedFor('')
    if (await act(() => saveInvitation(familyId, memberId, email, data.get('role') as Role))) {
      setSavedFor(email)
      form.reset()
    }
  }

  return (
    <>
      <div className="flex flex-col gap-2.25 text-cornflower-700">
        <h2 className="text-title font-extrabold">Add someone to your circle</h2>
        <p className="text-caption leading-[1.6] font-semibold">Record an invitation for a loved one.</p>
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
          onChange={() => setSavedFor('')}
        />
        <SelectField tone="cornflower" label="Invite as" name="role" defaultValue="member" options={roleOptions} />
        <Button
          type="submit"
          variant="cornflower"
          size="md"
          icon={<Icon src={mailIcon} />}
          disabled={busy}
          className="w-full"
        >
          Send invitation
        </Button>
        <p role="status" className="-mt-2 text-eyebrow font-semibold text-cornflower-700 empty:hidden">
          {savedFor &&
            `Invitation saved for ${savedFor}. No email is sent yet, so share your family code with them yourself.`}
        </p>
      </form>
    </>
  )
}

function FamilyCode({ code, heading }: { code: string; heading: string }) {
  const [copied, setCopied] = useState(false)

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard can be blocked (e.g. insecure context); the code is still visible to copy by hand.
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-brand border border-mint-line bg-mint-50 p-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-cornflower-700">
        <p className="text-micro font-bold">{heading}</p>
        <p className="text-body-xl leading-normal font-extrabold break-all">{code}</p>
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
  )
}
