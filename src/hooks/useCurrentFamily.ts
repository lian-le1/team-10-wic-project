import { createContext, useContext } from 'react'
import type { FamilyContextValue } from '../lib/family'

/** Provided by RequireMember, so it's always loaded inside the logged-in app. */
export const CurrentFamilyContext = createContext<FamilyContextValue | null>(null)

/** The family, its approved members and the signed-in member. */
export function useCurrentFamily() {
  const value = useContext(CurrentFamilyContext)
  if (!value) throw new Error('useCurrentFamily must be used inside <RequireMember>')
  return value
}
