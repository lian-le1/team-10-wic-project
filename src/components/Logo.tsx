import { Link } from 'react-router'
import { useAuth } from '../lib/auth'
import { cn } from '../lib/cn'
import Capsule from './ui/Capsule'

/** The two-tone capsule mark and two-color wordmark, linking home: Family overview when signed in, Welcome when not. */
export default function Logo({
  size = 'md',
  onMint = false,
}: {
  size?: 'sm' | 'md'
  /** Use a deeper badge so the mark stays visible on a mint-100 background */
  onMint?: boolean
}) {
  const { user } = useAuth()
  return (
    <Link
      to={user ? '/family' : '/'}
      aria-label="CareCapsule home"
      className="inline-flex items-center gap-2.25 rounded-brand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <span
        className={cn(
          'flex shrink-0 items-center justify-center',
          onMint ? 'bg-mint-50' : 'bg-mint-100',
          size === 'md' ? 'size-9 rounded-brand' : 'size-8.5 rounded-brand-sm',
        )}
      >
        <Capsule tilt className={size === 'md' ? 'w-6' : 'w-5.5'} />
      </span>
      <span className={cn('font-extrabold', size === 'md' ? 'text-lead leading-normal' : 'text-title')}>
        <span className="text-brand-care">Care</span>
        <span className="text-brand-capsule">Capsule</span>
      </span>
    </Link>
  )
}
