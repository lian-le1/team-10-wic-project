import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../lib/auth'
import { fetchFamily } from '../lib/family'

/** Every query about the signed-in user's family starts with this key. */
export const familyKey = (userId: string) => ['family', userId] as const

/**
 * The signed-in user's family, or where to send them if they aren't an approved member.
 * Only RequireMember should need this: pages use useCurrentFamily.
 */
export function useFamilyQuery() {
  const { user } = useAuth()
  const userId = user!.id // RequireAuth guards every route that uses this
  return useQuery({
    queryKey: familyKey(userId),
    queryFn: () => fetchFamily(userId),
    // Membership may have changed on the Join or Request sent screens
    refetchOnMount: 'always',
    // Realtime can't tell other members that someone was removed: the removed row is
    // no longer theirs to read. So members also check now and then.
    refetchInterval: 10_000,
  })
}
