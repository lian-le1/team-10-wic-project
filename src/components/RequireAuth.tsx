import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../lib/auth'

/** Wraps the logged-in routes: signed-out visitors go to the Welcome screen. */
export default function RequireAuth() {
  const { user, loading } = useAuth()

  if (loading) return <p className="p-10 text-label font-semibold text-ink-soft">Loading…</p>
  if (!user) return <Navigate to="/" replace />
  return <Outlet />
}
