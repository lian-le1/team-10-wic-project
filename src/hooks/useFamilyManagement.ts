import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dateKey } from '../lib/dates'
import { useAuth } from '../lib/auth'
import {
  acceptRequest,
  addCheckIn,
  addMemberWithoutLogin,
  changeRole,
  declineRequest,
  fetchJoinRequests,
  fetchMemberActivity,
  removeMember,
  saveInvitation,
  updateProfile,
  type NewPerson,
  type Profile,
} from '../lib/family'
import { useCurrentFamily } from './useCurrentFamily'
import { familyKey } from './useFamilyQuery'
import { useNow } from './useNow'

/** Pending join requests. Only fetched for coordinators. */
export function useJoinRequests() {
  const { user } = useAuth()
  const { family, currentMember } = useCurrentFamily()
  return useQuery({
    queryKey: [...familyKey(user!.id), 'requests', family.id],
    queryFn: () => fetchJoinRequests(family),
    enabled: currentMember.role === 'coordinator',
  })
}

/** Medication counts and today's check-ins for the member cards. */
export function useMemberActivity() {
  const { user } = useAuth()
  const { family } = useCurrentFamily()
  const today = dateKey(useNow())
  return useQuery({
    // The date is part of the key, so check-ins reset after midnight
    queryKey: [...familyKey(user!.id), 'activity', family.id, family.memberIds, today],
    queryFn: () => fetchMemberActivity(family.memberIds, today),
    placeholderData: keepPreviousData,
  })
}

/** A change to the family. Everything about the family reloads afterwards, even after a refusal. */
function useFamilyMutation<Variables>(mutationFn: (variables: Variables) => Promise<void>) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: familyKey(user!.id) }),
  })
}

export type MemberChange =
  | { type: 'accept' | 'decline' | 'remove'; id: string }
  | { type: 'role'; id: string; role: 'coordinator' | 'member' }

/** Accept or decline a request, change a role, or remove a member. */
export function useChangeMember() {
  return useFamilyMutation((change: MemberChange) => {
    if (change.type === 'role') return changeRole(change.id, change.role)
    const actions = { accept: acceptRequest, decline: declineRequest, remove: removeMember }
    return actions[change.type](change.id)
  })
}

export function useAddMember() {
  const { family, members } = useCurrentFamily()
  return useFamilyMutation((person: NewPerson) => addMemberWithoutLogin(family.id, person, members.length))
}

export function useSendCheckIn() {
  const { currentMember } = useCurrentFamily()
  return useFamilyMutation((message: string) => addCheckIn(currentMember.id, message))
}

/** Your own first name, last name and calendar color. */
export function useUpdateProfile() {
  const { currentMember } = useCurrentFamily()
  return useFamilyMutation((profile: Profile) => updateProfile(currentMember.id, profile))
}

export function useSendInvitation() {
  const { family, currentMember } = useCurrentFamily()
  return useFamilyMutation(({ email, role }: { email: string; role: 'coordinator' | 'member' }) =>
    saveInvitation(family.id, currentMember.id, email, role),
  )
}
