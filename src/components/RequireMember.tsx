import type { ReactNode } from 'react'
import { Navigate, Outlet } from 'react-router'
import { CurrentFamilyContext } from '../hooks/useCurrentFamily'
import { useFamilyQuery } from '../hooks/useFamilyQuery'
import { useLiveUpdates } from '../hooks/useLiveUpdates'
import { ErrorState, LoadingState } from './ui/QueryState'

/**
 * Lets only approved family members into the logged-in app: pending users go to
 * Request sent, people with no family to Join. With `otherwise`, anyone who isn't
 * an approved member sees that instead (e.g. the public site). `children` replaces
 * the route's outlet, e.g. a layout that renders the outlet itself.
 */
export default function RequireMember({ otherwise, children }: { otherwise?: ReactNode; children?: ReactNode }) {
  const { data, isFetching, isFetchedAfterMount, refetch } = useFamilyQuery()

  if (data && 'redirect' in data) {
    // A cached "not a member" may be out of date (just approved), so confirm it before redirecting
    if (isFetching || !isFetchedAfterMount) return <LoadingState label="Loading your family…" className="p-10" />
    return otherwise ?? <Navigate to={data.redirect} replace />
  }

  if (!data) {
    if (isFetching) return <LoadingState label="Loading your family…" className="p-10" />
    if (otherwise) return otherwise
    return (
      <ErrorState
        message="We couldn't load your family. Check your connection."
        onRetry={() => void refetch()}
        className="p-10"
      />
    )
  }

  return (
    <CurrentFamilyContext value={data}>
      <Live>{children ?? <Outlet />}</Live>
    </CurrentFamilyContext>
  )
}

/** The pages, kept up to date for as long as an approved member is on them. */
function Live({ children }: { children: ReactNode }) {
  useLiveUpdates()
  return children
}
