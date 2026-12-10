import { useAuth } from '../lib/auth'
import AppLayout from './AppLayout'
import Layout from './Layout'
import RequireMember from './RequireMember'
import { LoadingState } from './ui/QueryState'

/**
 * Help, Privacy and Terms: inside the app (with the sidebar) for a signed-in family
 * member, and on the public site for everyone else, including people still waiting
 * to be approved.
 */
export default function InfoPagesLayout() {
  const { user, loading } = useAuth()
  if (loading) return <LoadingState label="Loading…" className="p-10" />
  if (!user) return <Layout />
  return (
    <RequireMember otherwise={<Layout />}>
      <AppLayout />
    </RequireMember>
  )
}
