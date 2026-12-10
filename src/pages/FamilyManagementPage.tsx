import { useEffect, useRef, useState, type FormEvent } from 'react'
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
import EmptyScreen from '../components/ui/EmptyScreen'
import Icon from '../components/ui/Icon'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/QueryState'
import SelectField from '../components/ui/SelectField'
import TextField from '../components/ui/TextField'
import type { Member, PendingJoinRequest } from '../types/models'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import {
  useAddMember,
  useChangeMember,
  useJoinRequests,
  useMemberActivity,
  useSendInvitation,
  type MemberChange,
} from '../hooks/useFamilyManagement'
import { cn } from '../lib/cn'
import { fullName, refusalMessage, type Role } from '../lib/family'
import { initials } from '../lib/initials'

type Tab = 'members' | 'requests' | 'settings'

/** The "Add someone" panel: closed, asking whether they'll use the app, or showing one of the two forms */
type AddStep = 'closed' | 'ask' | 'invite' | 'no-login'

/** Accepts, declines, changes or removes someone, then shows `done` or why it was refused. */
type Act = (change: MemberChange, done: string) => void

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
  const { family, members, currentMember: me, withoutLogin } = useCurrentFamily()
  const isCoordinator = me.role === 'coordinator'
  const requests = useJoinRequests()
  const activity = useMemberActivity()
  const change = useChangeMember()
  // Held here, not in the forms, so a refusal stays visible if the form disappears
  const addMember = useAddMember()
  const invitation = useSendInvitation()
  const [done, setDone] = useState('')
  const [tab, setTab] = useState<Tab>('members')
  const [addStep, setAddStep] = useState<AddStep>('closed')

  // Someone demoted while on the requests tab drops back to the members
  const activeTab = tab === 'requests' && !isCoordinator ? 'members' : tab
  const creator = members.find((m) => m.id === family.createdByMemberId)

  const act: Act = (memberChange, message) => {
    setDone('')
    change.mutate(memberChange, { onSuccess: () => setDone(message) })
  }
  const busy = change.isPending
  // The forms show their own errors, unless losing the coordinator role has removed them
  const refusal = change.error ?? (isCoordinator ? null : (addMember.error ?? invitation.error))

  const openAdd = (step: AddStep) => {
    addMember.reset()
    invitation.reset()
    setAddStep(step)
  }

  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: 'members', label: 'Members', count: members.length },
    ...(isCoordinator ? [{ value: 'requests' as const, label: 'Join requests', count: requests.data?.length }] : []),
    { value: 'settings', label: 'Family settings' },
  ]

  return (
    <div className="flex flex-col gap-7 px-5 py-8 md:p-10">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2.5">
          <h1 className="text-title-lg font-extrabold text-ink sm:text-headline-xs">Your circle of care.</h1>
          <p className="text-label leading-[1.6] font-semibold text-ink-subtle">
            {family.name} · {members.length} {members.length === 1 ? 'member' : 'members'}
            {creator && ` · Created by ${fullName(creator)}`}
          </p>
        </div>
        {isCoordinator && activeTab !== 'settings' && (
          <Button
            size="md"
            icon={<Icon src={userPlusIcon} />}
            aria-expanded={addStep !== 'closed'}
            onClick={() => openAdd(addStep === 'closed' ? 'ask' : 'closed')}
          >
            Add someone
          </Button>
        )}
      </div>

      {isCoordinator && addStep !== 'closed' && (
        <AddSomeone
          step={addStep}
          onStep={setAddStep}
          onClose={() => setAddStep('closed')}
          addMember={addMember}
          invitation={invitation}
        />
      )}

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
                  ? 'border border-mint-line bg-mint-100 px-3 py-1.5 text-eyebrow font-bold text-primary-deep'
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
        className="rounded-brand-sm border border-mint-line bg-mint-100 p-4 text-label font-bold text-ink empty:hidden"
      >
        {busy ? 'Saving…' : !refusal && done}
      </p>
      {refusal && (
        <ErrorState
          message={refusalMessage(refusal)}
          className="rounded-brand-sm border border-cornflower-300 bg-cornflower-50 p-4"
        />
      )}

      <div id="family-tabpanel" role="tabpanel" aria-labelledby={`tab-${activeTab}`} className="flex flex-col gap-6">
        {activeTab === 'members' && (
          <>
            {activity.isPending && <LoadingState label="Loading medications and check-ins…" />}
            {activity.isError && (
              <ErrorState
                message="We couldn't load medications and check-ins."
                onRetry={() => void activity.refetch()}
              />
            )}
            <ul className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {members.map((member) => (
                <li key={member.id}>
                  <MemberCard
                    member={member}
                    hasLogin={!withoutLogin.includes(member.id)}
                    medicationCount={activity.data && (activity.data.medicationCounts[member.id] ?? 0)}
                    checkedInAt={activity.data?.checkIns.find((c) => c.memberId === member.id)?.sentAt}
                    activityLoaded={activity.data !== undefined}
                    isSelf={member.id === me.id}
                    canManage={isCoordinator}
                    busy={busy}
                    act={act}
                  />
                </li>
              ))}
            </ul>
            {members.length === 1 && (
              <Card size="panel">
                <EmptyScreen
                  drawing="envelope"
                  title="Your circle is just you so far"
                  headingLevel={2}
                  action={
                    isCoordinator && (
                      <Button size="xl" onClick={() => openAdd('invite')}>
                        Invite a family member
                      </Button>
                    )
                  }
                >
                  Invite the people who help: siblings, a neighbor, a carer. Care is easier together.
                  {!isCoordinator && ' Share the family code below with them.'}
                </EmptyScreen>
              </Card>
            )}
          </>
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
              {isCoordinator &&
                (requests.data ? (
                  <JoinRequests requests={requests.data} busy={busy} act={act} />
                ) : (
                  <Card tone="soft" size="panel">
                    {requests.isError ? (
                      <ErrorState message="We couldn't load join requests." onRetry={() => void requests.refetch()} />
                    ) : (
                      <LoadingState label="Loading join requests…" />
                    )}
                  </Card>
                ))}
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
              <FamilyCode code={family.inviteCode} heading={isCoordinator ? 'SHARE YOUR FAMILY CODE' : 'FAMILY CODE'} />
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
  hasLogin,
  medicationCount,
  checkedInAt,
  activityLoaded,
  isSelf,
  canManage,
  busy,
  act,
}: {
  member: Member
  /** False for people a coordinator added who can't sign in */
  hasLogin: boolean
  /** Undefined until loaded */
  medicationCount?: number
  /** ISO date-time of today's latest check-in */
  checkedInAt?: string
  activityLoaded: boolean
  isSelf: boolean
  canManage: boolean
  busy: boolean
  act: Act
}) {
  const name = fullName(member)
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const roleLine = [
    isSelf ? 'You' : member.relationship,
    member.role === 'coordinator' ? 'Coordinator' : 'Member',
    !hasLogin && 'No login',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Card tone="soft" size="sm" className="gap-4">
      <div className="flex items-center justify-between">
        <Avatar initials={initials(name)} color={member.calendarColor} size="profile" />
        {canManage && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={`Manage ${name}`}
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
        <h3 className="text-body-lg leading-normal font-extrabold wrap-break-word text-ink">{name}</h3>
        <p className="text-caption font-semibold text-ink-subtle">{roleLine}</p>
      </div>
      {activityLoaded && (
        <>
          <p className="text-caption font-semibold text-ink-subtle">
            {medicationCount
              ? `${medicationCount} ${medicationCount === 1 ? 'medication' : 'medications'}`
              : 'No medications yet'}
          </p>
          <p className={cn('text-micro font-semibold', checkedInAt ? 'text-ink-subtle' : 'text-ink-faint')}>
            {checkedInAt ? `Checked in · ${formatTime(checkedInAt)}` : 'Not checked in yet'}
          </p>
        </>
      )}

      {canManage && open && (
        <div className="flex flex-col gap-3 border-t border-mint-200 pt-4">
          {/* Someone without a login can't be a coordinator. You can change your own role, not remove yourself. */}
          {hasLogin && (
            <SelectField
              label="Role"
              value={member.role}
              disabled={busy}
              options={roleOptions}
              onChange={(event) => {
                const role = event.target.value as Role
                act({ type: 'role', id: member.id, role }, `${member.firstName}'s role was updated.`)
              }}
            />
          )}
          {!isSelf &&
            (confirming ? (
              <>
                <p className="text-caption leading-normal font-semibold text-ink">
                  Remove {member.firstName}? Their records are kept but hidden
                  {hasLogin && ', and they lose access'}.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => act({ type: 'remove', id: member.id }, `${name} was removed from the family.`)}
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

function JoinRequests({ requests, busy, act }: { requests: PendingJoinRequest[]; busy: boolean; act: Act }) {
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
        <EmptyState>When someone uses your family code, their request will appear here for you to review.</EmptyState>
      )}

      {requests.map((request) => (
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
            Only approve people you recognize. Once accepted, {request.fullName.split(' ')[0]} can see your family's shared
            medication schedule and check-ins.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              size="md"
              icon={<Icon src={checkIcon} />}
              disabled={busy}
              onClick={() => act({ type: 'accept', id: request.id }, `${request.fullName} joined the family.`)}
              aria-label={`Accept ${request.fullName}'s request`}
            >
              Accept request
            </Button>
            <Button
              variant="quiet"
              size="md"
              disabled={busy}
              onClick={() => act({ type: 'decline', id: request.id }, `${request.fullName}'s request was declined.`)}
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

/** One "Add someone" flow: first "Will they use CareCapsule themselves?", then the invitation or no-login form. */
function AddSomeone({
  step,
  onStep,
  onClose,
  addMember,
  invitation,
}: {
  step: Exclude<AddStep, 'closed'>
  onStep: (step: AddStep) => void
  onClose: () => void
  addMember: ReturnType<typeof useAddMember>
  invitation: ReturnType<typeof useSendInvitation>
}) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  // Opening the panel moves focus to it; picking an answer then focuses that form's first field
  useEffect(() => {
    if (step === 'ask') headingRef.current?.focus()
  }, [step])

  const choices: { value: 'invite' | 'no-login'; label: string }[] = [
    { value: 'invite', label: 'Yes: send an invitation' },
    { value: 'no-login', label: 'No: add them without a login' },
  ]

  return (
    <Card tone="soft" size="panel" className="gap-6">
      <div className="flex items-start justify-between gap-4">
        <h2 ref={headingRef} tabIndex={-1} className="text-title-lg font-extrabold text-ink focus:outline-none">
          Add someone
        </h2>
        <Button variant="quiet" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
      <div className="flex flex-col gap-3">
        <p id="add-someone-question" className="text-body-lg font-bold text-ink">
          Will they use CareCapsule themselves?
        </p>
        <div role="radiogroup" aria-labelledby="add-someone-question" className="flex flex-wrap gap-3">
          {choices.map((choice) => {
            const checked = step === choice.value
            return (
              <button
                key={choice.value}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => onStep(choice.value)}
                className={cn(
                  'min-h-14 rounded-full border-3 px-6 text-body-lg font-extrabold transition focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary',
                  checked
                    ? 'border-primary-deep bg-primary-deep text-white'
                    : 'border-primary bg-white text-primary-deep hover:bg-mint-50',
                )}
              >
                {choice.label}
              </button>
            )
          })}
        </div>
      </div>
      {step === 'invite' && <InviteForm invitation={invitation} />}
      {step === 'no-login' && <AddMemberForm addMember={addMember} />}
    </Card>
  )
}

function AddMemberForm({ addMember }: { addMember: ReturnType<typeof useAddMember> }) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const read = (name: string) => String(data.get(name)).trim()
    const person = { firstName: read('firstName'), lastName: read('lastName'), relationship: read('relationship') }
    if (!person.firstName) return
    addMember.mutate(person, { onSuccess: () => form.reset() })
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-base leading-[1.6] font-semibold text-ink-soft">
        For a loved one who won't use the app, such as a parent. Your family can keep their medications for them.
      </p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-x-4">
          <TextField label="First name" name="firstName" autoComplete="off" required autoFocus />
          <TextField label="Last name (optional)" name="lastName" autoComplete="off" />
          <TextField
            label="Relationship (optional)"
            name="relationship"
            autoComplete="off"
            placeholder="e.g. Dad"
            className="sm:col-span-2"
          />
        </div>
        <Button
          type="submit"
          size="md"
          icon={<Icon src={userPlusIcon} />}
          disabled={addMember.isPending}
          className="self-start"
        >
          {addMember.isPending ? 'Adding…' : 'Add to family'}
        </Button>
        {addMember.isError && <ErrorState message={refusalMessage(addMember.error)} />}
        <p role="status" className="text-caption font-bold text-primary empty:hidden">
          {addMember.isSuccess && `${addMember.variables.firstName} was added to the family.`}
        </p>
      </form>
    </div>
  )
}

function InviteForm({ invitation }: { invitation: ReturnType<typeof useSendInvitation> }) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get('email')).trim()
    invitation.mutate({ email, role: data.get('role') as Role }, { onSuccess: () => form.reset() })
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-base leading-[1.6] font-semibold text-ink-soft">
        Record an invitation, then share your family code with them so they can ask to join.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <TextField
          autoFocus
          label="Email address"
          name="email"
          type="email"
          autoComplete="off"
          required
          placeholder="noah.turner@example.com"
          onChange={() => invitation.reset()}
        />
        <SelectField label="Invite as" name="role" defaultValue="member" options={roleOptions} />
        <Button
          type="submit"
          size="md"
          icon={<Icon src={mailIcon} />}
          disabled={invitation.isPending}
          className="self-start"
        >
          {invitation.isPending ? 'Saving…' : 'Send invitation'}
        </Button>
        {invitation.isError && <ErrorState message={refusalMessage(invitation.error)} className="-mt-2" />}
        <p role="status" className="-mt-2 text-base font-semibold text-primary-deep empty:hidden">
          {invitation.isSuccess &&
            `Invitation saved for ${invitation.variables.email}. No email is sent yet, so share your family code with them yourself.`}
        </p>
      </form>
    </div>
  )
}

/**
 * The family code with a visible "Copy code" button: "Copied!" for 2 seconds, or, if the
 * browser blocks the clipboard, the code is selected with "Press Ctrl+C to copy".
 */
function FamilyCode({ code, heading }: { code: string; heading: string }) {
  const [result, setResult] = useState<'copied' | 'blocked' | null>(null)
  const codeRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (result !== 'copied') return
    const timer = setTimeout(() => setResult(null), 2000)
    return () => clearTimeout(timer)
  }, [result])

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setResult('copied')
    } catch {
      // Clipboard blocked (e.g. an insecure page): select the code so it can be copied by hand
      const selection = window.getSelection()
      if (codeRef.current && selection) {
        const range = document.createRange()
        range.selectNodeContents(codeRef.current)
        selection.removeAllRanges()
        selection.addRange(range)
      }
      setResult('blocked')
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-brand border border-mint-line bg-mint-50 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-cornflower-700">
          <p className="text-micro font-bold">{heading}</p>
          <p ref={codeRef} className="text-body-xl leading-normal font-extrabold break-all select-all">
            {code}
          </p>
        </div>
        <Button variant="outline" size="md" icon={<Icon src={copyIcon} />} onClick={copyCode}>
          Copy code
        </Button>
      </div>
      <p role="status" className="text-base font-bold text-primary-deep empty:hidden">
        {result === 'copied' ? 'Copied!' : result === 'blocked' ? 'Press Ctrl+C to copy' : ''}
      </p>
    </div>
  )
}
