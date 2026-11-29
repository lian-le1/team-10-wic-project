/** The signed-in user's own place in a family: approved, waiting, or none. */
import { supabase } from './supabase'

/** The user's family_members rows, newest request first. */
export async function getMyMemberships(userId: string) {
  // Filter by user: approved members can also read everyone else in their family
  const { data, error } = await supabase
    .from('family_members')
    .select('id, family_id, status, first_name, last_name, requested_at')
    .eq('user_id', userId)
    .order('requested_at', { ascending: false })
  if (error) throw error
  return data
}

/** Where someone belongs after signing in. */
export function homePath(memberships: { status: string }[]) {
  if (memberships.some((m) => m.status === 'approved')) return '/family'
  if (memberships.some((m) => m.status === 'pending')) return '/request-sent'
  return '/join'
}

/** Withdraws a pending request. Resolves to false if it was no longer pending. */
export async function cancelRequest(membershipId: string) {
  // Member rows are never deleted: a cancelled request is marked "removed"
  const { data, error } = await supabase
    .from('family_members')
    .update({ status: 'removed' })
    .eq('id', membershipId)
    .eq('status', 'pending')
    .select('id')
  if (error) throw error
  return data.length > 0
}

/**
 * Call after a new join request. Saves its code on the account, because pending people
 * can't read the family itself and need the code to look its name up again. Only one
 * request stays open, so the saved code always belongs to it.
 */
export async function rememberRequest(userId: string, code: string) {
  const { error } = await supabase.auth.updateUser({ data: { join_code: code } })
  if (error) throw error
  const pending = (await getMyMemberships(userId)).filter((m) => m.status === 'pending')
  await Promise.all(pending.slice(1).map((m) => cancelRequest(m.id)))
}
