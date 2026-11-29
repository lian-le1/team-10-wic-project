import type { User } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'

export type Auth = {
  /** The signed-in Supabase user, or null when signed out */
  user: User | null
  /** True until the saved session has been checked, so pages don't redirect too early */
  loading: boolean
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>')
  return auth
}
