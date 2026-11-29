import { useEffect, useState, type ReactNode } from 'react'
import { AuthContext, type Auth } from '../lib/auth'
import { queryClient } from '../lib/queryClient'
import { supabase } from '../lib/supabase'

/** Shares the signed-in user with the whole app. */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<Auth>({ user: null, loading: true })

  useEffect(() => {
    // Fires once with the saved session, then on every sign-in, sign-out and token refresh
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Don't leave one person's family data around for whoever signs in next
      if (event === 'SIGNED_OUT') queryClient.clear()
      setAuth({ user: session?.user ?? null, loading: false })
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return <AuthContext value={auth}>{children}</AuthContext>
}
