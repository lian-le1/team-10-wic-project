import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { setLargeView } from '../hooks/useLargeView'

/** /today: turns on the large view and opens Family overview. */
export default function TodayShortcut() {
  const navigate = useNavigate()
  useEffect(() => {
    setLargeView(true)
    navigate('/family', { replace: true })
  }, [navigate])
  return null
}
