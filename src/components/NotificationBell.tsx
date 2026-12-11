import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { useJoinRequests, useMemberActivity } from '../hooks/useFamilyManagement'
import { useMedications } from '../hooks/useMedications'
import { useNow } from '../hooks/useNow'
import { useNudges } from '../hooks/useNudges'
import { cn } from '../lib/cn'
import { missedOrLateDoses } from '../lib/medications'
import { sentNudgeText } from '../lib/nudge'
import { daysLeftText, refillsDueSoon } from '../lib/refill'

type Kind = 'missed' | 'refill' | 'checkIn' | 'request' | 'nudge' | 'sent'

type BellItem = { key: string; kind: Kind; text: string; to: string }

const sections: { kind: Kind; heading: string }[] = [
  { kind: 'nudge', heading: 'Nudges for you' },
  { kind: 'missed', heading: 'Missed doses' },
  { kind: 'refill', heading: 'Refill soon' },
  { kind: 'checkIn', heading: 'New check-ins' },
  { kind: 'request', heading: 'Join requests' },
  { kind: 'sent', heading: 'Recent activity' },
]

/** Your own actions: listed, but never "New" and not counted in the badge */
const isOwnActivity = (item: BellItem) => item.kind === 'sent'

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

/** Kept per family on this device: when the panel was last opened, and which items it showed. */
type BellMemory = { lastOpened?: string; seen: string[] }
const MAX_SEEN = 300
const storageKey = (familyId: string) => `carecapsule:bell:${familyId}`

function readMemory(familyId: string): BellMemory {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(familyId)) ?? 'null') as BellMemory | null
    return saved && Array.isArray(saved.seen) ? saved : { seen: [] }
  } catch {
    return { seen: [] }
  }
}

function writeMemory(familyId: string, memory: BellMemory) {
  try {
    localStorage.setItem(storageKey(familyId), JSON.stringify({ ...memory, seen: memory.seen.slice(-MAX_SEEN) }))
  } catch {
    // Storage blocked (e.g. private browsing): the count just won't be remembered
  }
}

/** Everything the bell lists, from data the app already loads (and keeps live). */
function useBellItems(checkInsSince?: string): BellItem[] {
  const { members, currentMember } = useCurrentFamily()
  const medications = useMedications()
  const activity = useMemberActivity()
  const requests = useJoinRequests()
  const nudges = useNudges()
  const now = useNow()
  const memberName = (id?: string) => members.find((m) => m.id === id)?.firstName ?? 'Someone'
  const items: BellItem[] = []
  const today = now.toDateString()

  for (const nudge of nudges.data ?? []) {
    if (nudge.seenAt || nudge.toMemberId !== currentMember.id) continue
    items.push({
      key: `nudge:${nudge.id}`,
      kind: 'nudge',
      text: `${memberName(nudge.fromMemberId)}: ${nudge.message}`,
      to: '/family',
    })
  }

  // Nudges you sent today, newest first: "You nudged Mum about the 12:00 PM Iron · 2:01 PM"
  for (const nudge of nudges.data ?? []) {
    if (nudge.fromMemberId !== currentMember.id || new Date(nudge.createdAt).toDateString() !== today) continue
    const to = members.find((m) => m.id === nudge.toMemberId)
    const medication = medications.data?.medications.find((m) => m.id === nudge.medicationId)
    items.push({
      key: `sent:${nudge.id}`,
      kind: 'sent',
      text: `${sentNudgeText(to?.relationship || to?.firstName || 'someone', nudge.message)} · ${formatTime(nudge.createdAt)}`,
      to: medication ? `/medications?member=${medication.memberId}&medication=${medication.id}` : '/family',
    })
  }

  const data = medications.data
  if (data) {
    for (const dose of missedOrLateDoses(data, now)) {
      if (dose.status !== 'missed') continue
      const medication = data.medications.find((m) => m.id === dose.medicationId)
      if (!medication) continue
      const day = new Date(dose.dueAt).toDateString() === today ? '' : 'Yesterday, '
      items.push({
        key: `missed:${dose.id}`,
        kind: 'missed',
        text: `${day}${memberName(medication.memberId)}'s ${formatTime(dose.dueAt)} ${medication.name}`,
        to: `/medications?member=${medication.memberId}&medication=${medication.id}`,
      })
    }
    for (const { medication, daysLeft } of refillsDueSoon(data)) {
      items.push({
        key: `refill:${medication.id}`,
        kind: 'refill',
        text: `${memberName(medication.memberId)}'s ${medication.name}: ${daysLeftText(daysLeft).toLowerCase()}`,
        to: `/medications?member=${medication.memberId}&medication=${medication.id}`,
      })
    }
  }

  for (const checkIn of activity.data?.checkIns ?? []) {
    if (checkIn.memberId === currentMember.id) continue
    if (checkInsSince && checkIn.sentAt <= checkInsSince) continue
    items.push({
      key: `checkIn:${checkIn.id}`,
      kind: 'checkIn',
      text: `${memberName(checkIn.memberId)}, ${formatTime(checkIn.sentAt)}: ${checkIn.message}`,
      to: '/family',
    })
  }

  for (const request of requests.data ?? []) {
    items.push({ key: `request:${request.id}`, kind: 'request', text: `${request.fullName} asked to join`, to: '/manage' })
  }

  return items
}

/**
 * The top bar's bell: a panel of missed doses, "Refill soon" medications, check-ins
 * since you last opened it, join requests (coordinators only), nudges for you and, under
 * "Recent activity", the nudges you sent today.
 * The badge counts items you haven't seen in the panel yet; "last opened" and what
 * was seen are remembered on this device. Nothing is emailed or texted.
 */
export default function NotificationBell() {
  const { family } = useCurrentFamily()
  const [memory, setMemory] = useState(() => readMemory(family.id))
  const [open, setOpen] = useState(false)
  // While open, check-ins are those since the previous opening (lastOpened has just moved to now)
  const [since, setSince] = useState<string | undefined>(memory.lastOpened)
  // What had been seen before this opening, so new items stay marked "New" while it's open
  const [seenBefore, setSeenBefore] = useState<Set<string>>(() => new Set())
  const items = useBellItems(open ? since : memory.lastOpened)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  const seen = new Set(memory.seen)
  // Everything the open panel shows counts as seen
  const unread = open ? 0 : items.filter((item) => !isOwnActivity(item) && !seen.has(item.key)).length
  const itemKeys = items.map((item) => item.key).join('|')

  // Save what the open panel shows on this device, including items arriving while it's open
  useEffect(() => {
    if (!open || !itemKeys) return
    const saved = readMemory(family.id)
    const known = new Set(saved.seen)
    const added = itemKeys.split('|').filter((key) => !known.has(key))
    if (added.length > 0) writeMemory(family.id, { ...saved, seen: [...saved.seen, ...added] })
  }, [open, itemKeys, family.id])

  const close = (returnFocus: boolean) => {
    setOpen(false)
    setMemory(readMemory(family.id))
    if (returnFocus) triggerRef.current?.focus()
  }

  const openPanel = () => {
    setSince(memory.lastOpened)
    setSeenBefore(new Set(memory.seen))
    const next = { ...memory, lastOpened: new Date().toISOString() }
    writeMemory(family.id, next)
    setMemory(next)
    setOpen(true)
  }

  // Escape closes and returns focus; a click outside closes
  const onDismiss = useEffectEvent(close)
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss(true)
    }
    const onPointer = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) onDismiss(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={unread > 0 ? `Notifications, ${unread} new` : 'Notifications'}
        onClick={() => (open ? close(false) : openPanel())}
        className="relative flex size-11 items-center justify-center rounded-full text-primary-deep hover:bg-mint-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-6"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-danger-800 px-1 text-base leading-none font-extrabold text-white"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <div
        id={panelId}
        hidden={!open}
        className={cn(
          'absolute top-full right-0 z-50 mt-2 max-h-[70vh] w-96 max-w-[calc(100vw-2.5rem)] flex-col gap-5 overflow-y-auto rounded-tile border border-mint-line bg-white p-5 shadow-float',
          open && 'flex',
        )}
      >
        <p className="text-body-lg font-extrabold text-ink">Notifications</p>
        {items.length === 0 ? (
          <p className="text-base font-semibold text-ink">You're all caught up.</p>
        ) : (
          sections.map(({ kind, heading }) => {
            const list = items.filter((item) => item.kind === kind)
            if (list.length === 0) return null
            const headingId = `${panelId}-${kind}`
            return (
              <div key={kind} className="flex flex-col gap-2">
                <p
                  id={headingId}
                  className={cn(
                    'text-base font-extrabold',
                    kind === 'missed' ? 'text-danger-800' : kind === 'refill' ? 'text-warn-800' : 'text-primary-deep',
                  )}
                >
                  {heading} ({list.length})
                </p>
                <ul aria-labelledby={headingId} className="flex flex-col gap-1">
                  {list.map((item) => (
                    <li key={item.key}>
                      <Link
                        to={item.to}
                        onClick={() => close(false)}
                        className="flex items-start gap-2 rounded-brand-sm px-2 py-2 text-base leading-normal font-semibold break-words text-ink hover:bg-mint-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <span className="min-w-0 flex-1">
                          {!isOwnActivity(item) && !seenBefore.has(item.key) && <span className="font-extrabold text-primary-deep">New · </span>}
                          {item.text}
                        </span>
                        <span aria-hidden="true" className="font-bold text-primary-deep">
                          →
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
