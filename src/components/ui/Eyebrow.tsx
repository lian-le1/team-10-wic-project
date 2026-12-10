import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** A section label: plain uppercase teal text, no background (primary is 4.8:1 or better on canvas and mint-50). */
export default function Eyebrow({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn('text-label font-extrabold tracking-widest text-primary uppercase', className)}>{children}</p>
}
