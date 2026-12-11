import type { Nudge } from '../types/models'
import { supabase } from './supabase'

/** What "Send a nudge" shows once it's saved. */
export const nudgeConfirmation = (firstName: string) => `Nudge sent to ${firstName}`

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

/** "Just a reminder about your 6:00 PM Metformin" */
export const doseNudgeMessage = (dueAt: string, medicationName: string) =>
  `Just a reminder about your ${formatTime(dueAt)} ${medicationName}`

export const checkInNudgeMessage = 'Just a reminder to send the family a check-in today'

/**
 * A sent nudge as the sender's "Recent activity" shows it: "You nudged Mum about the 12:00 PM Iron",
 * "You nudged Dad to send a check-in", or the message itself for anything else.
 */
export function sentNudgeText(toName: string, message: string) {
  const dose = message.match(/^Just a reminder about your (.+)$/)
  if (dose) return `You nudged ${toName} about the ${dose[1]}`
  if (message === checkInNudgeMessage) return `You nudged ${toName} to send a check-in`
  return `You nudged ${toName}: ${message}`
}

/** How far back seen nudges are kept on screen (unseen ones always are) */
const RECENT_DAYS = 7

/** The family's unseen nudges, plus those seen in the last week, newest first. */
export async function fetchNudges(familyId: string): Promise<Nudge[]> {
  const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000).toISOString()
  const { data, error } = await supabase
    .from('nudges')
    .select('id, from_member_id, to_member_id, medication_id, message, created_at, seen_at')
    .eq('family_id', familyId)
    .or(`seen_at.is.null,created_at.gte.${since}`)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error
  return data.map((n) => ({
    id: n.id,
    fromMemberId: n.from_member_id ?? undefined,
    toMemberId: n.to_member_id,
    medicationId: n.medication_id ?? undefined,
    message: n.message,
    createdAt: n.created_at,
    seenAt: n.seen_at ?? undefined,
  }))
}

export type NewNudge = { toMemberId: string; medicationId?: string; message: string }

/** Saves a nudge from `fromMemberId`. The database checks that both people are in the family. */
export async function sendNudge(familyId: string, fromMemberId: string, nudge: NewNudge) {
  const { error } = await supabase.from('nudges').insert({
    family_id: familyId,
    from_member_id: fromMemberId,
    to_member_id: nudge.toMemberId,
    medication_id: nudge.medicationId ?? null,
    message: nudge.message,
  })
  if (error) throw error
}

/** "Got it": any family member can mark a nudge seen (e.g. a parent on a shared tablet). */
export async function markNudgeSeen(id: string) {
  const { error } = await supabase.from('nudges').update({ seen_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}
