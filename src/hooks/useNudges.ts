import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../lib/auth'
import { fetchNudges, markNudgeSeen, sendNudge, type NewNudge } from '../lib/nudge'
import { useCurrentFamily } from './useCurrentFamily'
import { familyKey } from './useFamilyQuery'

/** The family's nudges. Live: useLiveUpdates reloads them when the nudges table changes. */
export function useNudges() {
  const { user } = useAuth()
  const { family } = useCurrentFamily()
  return useQuery({
    queryKey: [...familyKey(user!.id), 'nudges', family.id],
    queryFn: () => fetchNudges(family.id),
  })
}

function useNudgeMutation<Variables>(mutationFn: (variables: Variables) => Promise<void>) {
  const { user } = useAuth()
  const { family } = useCurrentFamily()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: [...familyKey(user!.id), 'nudges', family.id] }),
  })
}

/** Sends a nudge from the signed-in member. */
export function useSendNudge() {
  const { family, currentMember } = useCurrentFamily()
  return useNudgeMutation((nudge: NewNudge) => sendNudge(family.id, currentMember.id, nudge))
}

export function useMarkNudgeSeen() {
  return useNudgeMutation(markNudgeSeen)
}
