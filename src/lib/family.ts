/**
 * Supabase reads and writes for the family, returning the types in types/models.ts.
 * Screens use these through the hooks in src/hooks.
 */
import type { CalendarColor, CheckIn, Family, Member, PendingJoinRequest } from '../types/models'
import { getMyMemberships, homePath } from './membership'
import { supabase } from './supabase'

export type Role = Member['role']

export type FamilyContextValue = {
  family: Family
  /** Approved members only, coordinators first */
  members: Member[]
  /** The signed-in member */
  currentMember: Member
  /** Members a coordinator added who can't sign in */
  withoutLogin: string[]
}

export const fullName = (member: Member) => `${member.firstName} ${member.lastName}`.trim()

/**
 * Loads the user's family. Someone who isn't an approved member gets the path they
 * belong on instead. With several families, the most recently requested one is used.
 */
export async function fetchFamily(userId: string): Promise<FamilyContextValue | { redirect: string }> {
  const memberships = await getMyMemberships(userId)
  const mine = memberships.find((m) => m.status === 'approved')
  if (!mine) return { redirect: homePath(memberships) }

  const [family, people] = await Promise.all([
    supabase.from('families').select('id, name, invite_code, created_by').eq('id', mine.family_id).single(),
    // Only approved members: pending and removed people stay off the screens
    supabase
      .from('family_members')
      .select('id, user_id, first_name, last_name, relationship, role, calendar_color')
      .eq('family_id', mine.family_id)
      .eq('status', 'approved')
      .order('requested_at'),
  ])
  if (family.error) throw family.error
  if (people.error) throw people.error

  const members = people.data
    .map(
      (p): Member => ({
        id: p.id,
        firstName: p.first_name,
        lastName: p.last_name,
        role: p.role === 'coordinator' ? 'coordinator' : 'member',
        relationship: p.relationship ?? undefined,
        calendarColor: p.calendar_color as CalendarColor, // the database allows only these values
      }),
    )
    .sort((a, b) => Number(b.role === 'coordinator') - Number(a.role === 'coordinator'))
  const currentMember = members.find((m) => m.id === mine.id)
  if (!currentMember) throw new Error('Own member row missing')

  return {
    family: {
      id: family.data.id,
      name: family.data.name,
      inviteCode: family.data.invite_code,
      memberIds: members.map((m) => m.id),
      createdByMemberId: family.data.created_by ?? '',
    },
    members,
    currentMember,
    withoutLogin: people.data.filter((p) => p.user_id === null).map((p) => p.id),
  }
}

/** Only coordinators are allowed to see these. */
export async function fetchJoinRequests(family: Family): Promise<PendingJoinRequest[]> {
  const { data, error } = await supabase
    .from('family_members')
    .select('id, first_name, last_name, email, requested_at')
    .eq('family_id', family.id)
    .eq('status', 'pending')
    .order('requested_at')
  if (error) throw error
  return data.map((p) => ({
    id: p.id,
    fullName: `${p.first_name} ${p.last_name}`.trim(),
    email: p.email ?? '',
    requestedAt: p.requested_at,
    inviteCode: family.inviteCode,
  }))
}

/** Medication counts per member, and check-ins sent on `today` ("YYYY-MM-DD"), newest first. */
export async function fetchMemberActivity(memberIds: string[], today: string) {
  const [medications, checkIns] = await Promise.all([
    supabase.from('medications').select('family_member_id').in('family_member_id', memberIds),
    supabase
      .from('check_ins')
      .select('id, family_member_id, message, sent_at')
      .in('family_member_id', memberIds)
      .gte('sent_at', new Date(`${today}T00:00:00`).toISOString())
      .order('sent_at', { ascending: false }),
  ])
  if (medications.error) throw medications.error
  if (checkIns.error) throw checkIns.error

  const medicationCounts: Record<string, number> = {}
  for (const { family_member_id } of medications.data) {
    medicationCounts[family_member_id] = (medicationCounts[family_member_id] ?? 0) + 1
  }
  return {
    medicationCounts,
    checkIns: checkIns.data.map(
      (c): CheckIn => ({ id: c.id, memberId: c.family_member_id, sentAt: c.sent_at, message: c.message }),
    ),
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

export const calendarColors: CalendarColor[] = ['teal', 'dusk', 'bronze', 'cornflower']

export type Profile = { firstName: string; lastName: string; calendarColor: CalendarColor }

/** Saves your own name and color. The database lets members update only their own row. */
export async function updateProfile(memberId: string, profile: Profile) {
  const { data, error } = await supabase
    .from('family_members')
    .update({ first_name: profile.firstName, last_name: profile.lastName, calendar_color: profile.calendarColor })
    .eq('id', memberId)
    .select('id')
  if (error) throw error
  if (data.length === 0) throw new NothingChanged()
}

export type NewPerson = { firstName: string; lastName: string; relationship: string }

/** Adds someone who won't sign in, such as a parent. */
export async function addMemberWithoutLogin(familyId: string, person: NewPerson, memberCount: number) {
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

/** A short message from a member. The database only accepts your own. */
export async function addCheckIn(memberId: string, message: string) {
  const { error } = await supabase.from('check_ins').insert({ family_member_id: memberId, message })
  if (error) throw error
}

/** Records an invitation. No email is sent yet. */
export async function saveInvitation(familyId: string, invitedBy: string, email: string, role: Role) {
  const { error } = await supabase
    .from('invitations')
    .insert({ family_id: familyId, invited_by: invitedBy, email, role })
  if (error) throw error
}
