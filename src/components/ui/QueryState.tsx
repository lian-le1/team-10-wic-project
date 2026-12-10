/** The loading, error and empty states every list and form uses. */
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { Button } from './Button'
import Capsule from './Capsule'

/** A gently pulsing capsule with a label; the capsule holds still when the device prefers reduced motion. */
export function LoadingState({ label = 'Loading…', className }: { label?: string; className?: string }) {
  return (
    <p role="status" className={cn('flex items-center gap-3 text-label font-semibold text-ink-soft', className)}>
      <span className="motion-safe:animate-capsule-pulse">
        <Capsule tilt className="w-7" />
      </span>
      {label}
    </p>
  )
}

export function ErrorState({
  message,
  onRetry,
  className,
}: {
  message: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div role="alert" className={cn('flex flex-col items-start gap-3', className)}>
      <p className="text-label font-bold text-cornflower-700">{message}</p>
      {onRetry && (
        <Button variant="quiet" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function EmptyState({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-caption leading-[1.65] font-semibold text-ink-subtle', className)}>{children}</p>
}
