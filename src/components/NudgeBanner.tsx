import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { useMarkNudgeSeen, useNudges } from '../hooks/useNudges'
import { cn } from '../lib/cn'
import { fullName } from '../lib/family'
import { initials } from '../lib/initials'
import type { Nudge } from '../types/models'
import Avatar from './ui/Avatar'
import { Button } from './ui/Button'

const formatWhen = (iso: string) => {
  const date = new Date(iso)
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  return date.toDateString() === new Date().toDateString()
    ? time
    : `${date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}, ${time}`
}

/**
 * Unseen nudges for `memberIds`, newest first, each with "Got it" (marks it seen).
 * Family overview passes the signed-in member; Large view passes the person on screen,
 * so a parent without a login sees theirs on a shared tablet. `large` uses 20px+ text
 * and a 64px button. Shows nothing when there are no unseen nudges.
 */
export default function NudgeBanner({ memberIds, large = false }: { memberIds: string[]; large?: boolean }) {
  const nudges = useNudges()
  const unseen = (nudges.data ?? []).filter((n) => !n.seenAt && memberIds.includes(n.toMemberId))
  if (unseen.length === 0) return null

  return (
    <section aria-label="Nudges" className="flex flex-col gap-3">
      {unseen.map((nudge) => (
        <NudgeCard key={nudge.id} nudge={nudge} large={large} showRecipient={memberIds.length > 1} />
      ))}
    </section>
  )
}

function NudgeCard({ nudge, large, showRecipient }: { nudge: Nudge; large: boolean; showRecipient: boolean }) {
  const { members, currentMember } = useCurrentFamily()
  const seen = useMarkNudgeSeen()
  const from = members.find((m) => m.id === nudge.fromMemberId)
  const to = members.find((m) => m.id === nudge.toMemberId)
  const fromName = !from ? 'Someone in your family' : from.id === currentMember.id ? 'You' : from.firstName
  const toName = to?.id === currentMember.id ? 'you' : to?.firstName

  return (
    <div
      role="status"
      className={cn(
        'flex flex-wrap items-center gap-4 rounded-tile border-2 border-primary bg-mint-50',
        large ? 'p-6' : 'p-4',
      )}
    >
      {from && (
        <Avatar initials={initials(fullName(from))} color={from.calendarColor} size={large ? 'lg' : 'md'} />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className={cn('font-bold text-primary-deep', large ? 'text-title' : 'text-base')}>
          A nudge from {fromName}
          {showRecipient && toName && ` for ${toName}`}
          <span className="font-semibold">
            {' · '}
            <time dateTime={nudge.createdAt}>{formatWhen(nudge.createdAt)}</time>
          </span>
        </p>
        <p className={cn('font-bold break-words text-ink', large ? 'text-headline-xs' : 'text-body-lg')}>
          {nudge.message}
        </p>
        {seen.isError && (
          <p role="alert" className={cn('font-semibold text-danger-800', large ? 'text-title' : 'text-base')}>
            That didn't save. Check your connection and try again.
          </p>
        )}
      </div>
      {large ? (
        <button
          type="button"
          disabled={seen.isPending}
          aria-label={`Got it: ${nudge.message}`}
          onClick={() => seen.mutate(nudge.id)}
          className="min-h-16 rounded-full bg-primary-deep px-8 text-title-lg font-extrabold text-white hover:bg-primary disabled:opacity-60 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          {seen.isPending ? 'Saving…' : 'Got it'}
        </button>
      ) : (
        <Button
          size="md"
          disabled={seen.isPending}
          aria-label={`Got it: ${nudge.message}`}
          onClick={() => seen.mutate(nudge.id)}
        >
          {seen.isPending ? 'Saving…' : 'Got it'}
        </Button>
      )}
    </div>
  )
}
