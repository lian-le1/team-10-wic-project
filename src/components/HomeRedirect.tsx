import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { getMyMemberships, homePath } from '../lib/membership'

/** Sends a signed-in user to the overview, Request sent or Join, depending on their family. */
export default function HomeRedirect({ userId }: { userId: string }) {
  const [path, setPath] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let current = true
    getMyMemberships(userId)
      .then((memberships) => current && setPath(homePath(memberships)))
      .catch(() => current && setFailed(true))
    return () => {
      current = false
    }
  }, [userId])

  if (path) return <Navigate to={path} replace />
  return (
    <p role="status" className="p-10 text-label font-semibold text-ink-soft">
      {failed ? "We couldn't load your family. Check your connection and refresh the page." : 'Loading…'}
    </p>
  )
}
