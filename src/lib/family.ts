/** Data and actions for the Family management screen. */
import { getMyMemberships, homePath } from './membership'
import { supabase } from './supabase'

export type Role = 'coordinator' | 'member'

export type FamilyMember = {
  id: string
  fullName: string
  firstName: string
  email: string | null
  relationship: string | null
  role: Role
  /** False for people a coordinator added without a login */
  hasLogin: boolean
  requestedAt: string
  medicationCount: number
  /** ISO date-time of today's latest check-in, if any */
  checkedInAt?: string
}

export type FamilyData = {
  family: { id: string; name: string; inviteCode: string; creatorName?: string }
  /** The signed-in user's own member row */
  me: FamilyMember
  /** Approved members, coordinators first */
  members: FamilyMember[]
  /** Pending join requests. Always empty for non-coordinators. */
  requests: FamilyMember[]
}

/**
 * Loads the user's family. Someone who isn't an approved member gets the path they
 * belong on instead. With several families, the most recently joined one is shown.
 */
export async function loadFamily(userId: string): Promise<FamilyData | { redirect: string }> {
  const memberships = await getMyMemberships(userId)
  const mine = memberships.find((m) => m.status === 'approved')
  if (!mine) return { redirect: homePath(memberships) }

  const [family, people] = await Promise.all([
    supabase.from('families').select('id, name, invite_code, created_by').eq('id', mine.family_id).single(),
    // Removed people are never requested, so they stay hidden
    supabase
      .from('family_members')
      .select('id, user_id, first_name, last_name, email, relationship, role, status, requested_at')
      .eq('family_id', mine.family_id)
      .in('status', ['approved', 'pending'])
      .order('requested_at'),
  ])
  if (family.error) throw family.error
  if (people.error) throw people.error

  const approvedIds = people.data.filter((p) => p.status === 'approved').map((p) => p.id)
  const startOfToday = new Date(new Date().setHours(0, 0, 0, 0)).toISOString()
  const [medications, checkIns] = await Promise.all([
    supabase.from('medications').select('family_member_id').in('family_member_id', approvedIds),
    supabase
      .from('check_ins')
      .select('family_member_id, sent_at')
      .in('family_member_id', approvedIds)
      .gte('sent_at', startOfToday)
      .order('sent_at', { ascending: false }),
  ])
  if (medications.error) throw medications.error
  if (checkIns.error) throw checkIns.error

  const toMember = (p: (typeof people.data)[number]): FamilyMember => ({
    id: p.id,
    fullName: `${p.first_name} ${p.last_name}`.trim(),
    firstName: p.first_name,
    email: p.email,
    relationship: p.relationship,
    role: p.role === 'coordinator' ? 'coordinator' : 'member',
    hasLogin: p.user_id !== null,
    requestedAt: p.requested_at,
    medicationCount: medications.data.filter((m) => m.family_member_id === p.id).length,
    checkedInAt: checkIns.data.find((c) => c.family_member_id === p.id)?.sent_at,
  })

  const members = people.data
    .filter((p) => p.status === 'approved')
    .map(toMember)
    .sort((a, b) => Number(b.role === 'coordinator') - Number(a.role === 'coordinator'))
  const me = members.find((m) => m.id === mine.id)
  if (!me) throw new Error('Own member row missing')

  return {
    family: {
      id: family.data.id,
      name: family.data.name,
      inviteCode: family.data.invite_code,
      // Undefined if the creator has since been removed
      creatorName: members.find((m) => m.id === family.data.created_by)?.fullName,
    },
    me,
    members,
    // Members can read their own row, so only coordinators ever have pending ones here
    requests: me.role === 'coordinator' ? people.data.filter((p) => p.status === 'pending').map(toMember) : [],
  }
}

/** Thrown when the database quietly changes nothing, which is how it refuses most updates. */
class NothingChanged extends Error {}

/** A message for a failed or refused action. */
export function refusalMessage(error: unknown) {
  const { code, message } = (error ?? {}) as { code?: string; message?: string }
  if (error instanceof NothingChanged) {
    return "That change wasn't made. You may no longer be a coordinator, or someone else got there first."
  }
  // 42501: blocked by permissions or Row Level Security
  if (code === '42501') return "That wasn't allowed. Only a family coordinator can do this."
  if (message?.includes('at least one coordinator')) {
    return 'A family needs at least one coordinator. Make someone else a coordinator first.'
  }
  return "That didn't work. Check your connection and try again."
}

async function updateMember(id: string, from: 'approved' | 'pending', change: { status?: string; role?: Role }) {
  const { data, error } = await supabase
    .from('family_members')
    .update(change)
    .eq('id', id)
    .eq('status', from)
    .select('id')
  if (error) throw error
  if (data.length === 0) throw new NothingChanged()
}

export const acceptRequest = (id: string) => updateMember(id, 'pending', { status: 'approved' })
export const declineRequest = (id: string) => updateMember(id, 'pending', { status: 'removed' })
export const changeRole = (id: string, role: Role) => updateMember(id, 'approved', { role })
/** Marks them removed: they're hidden and lose access, and their records are kept. */
export const removeMember = (id: string) => updateMember(id, 'approved', { status: 'removed' })

const calendarColors = ['teal', 'dusk', 'bronze', 'cornflower']

/** Adds someone who won't sign in, such as a parent. */
export async function addMemberWithoutLogin(
  familyId: string,
  person: { firstName: string; lastName: string; relationship: string },
  memberCount: number,
) {
  const { error } = await supabase.from('family_members').insert({
    family_id: familyId,
    first_name: person.firstName,
    last_name: person.lastName,
    relationship: person.relationship || null,
    calendar_color: calendarColors[memberCount % calendarColors.length],
    status: 'approved',
  })
  if (error) throw error
}

/** Records an invitation. No email is sent yet. */
export async function saveInvitation(familyId: string, invitedBy: string, email: string, role: Role) {
  const { error } = await supabase
    .from('invitations')
    .insert({ family_id: familyId, invited_by: invitedBy, email, role })
  if (error) throw error
}
