import { cn } from '../../lib/cn'

export type FieldTone = 'default' | 'cornflower'

/** Label and control styles shared by TextField and SelectField. */
export const fieldLabelClasses: Record<FieldTone, string> = {
  default: 'text-caption font-bold text-ink',
  cornflower: 'text-caption font-bold text-cornflower-700',
}

export const fieldControlClasses: Record<FieldTone, string> = {
  default: cn(
    'w-full rounded-brand-sm border border-mint-line bg-white px-4 text-label font-semibold text-ink',
    'placeholder:text-ink-faint focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-primary/30',
  ),
  cornflower: cn(
    'w-full rounded-brand-sm border border-mint-line bg-white px-3.5 text-label font-semibold text-cornflower-700',
    'placeholder:text-cornflower-300 focus-visible:border-cornflower-500 focus-visible:outline-2 focus-visible:outline-cornflower-500/30',
  ),
}

/** Height of single-line controls (inputs, selects). Kept separate so a textarea can size itself. */
export const fieldHeightClasses: Record<FieldTone, string> = {
  default: 'h-12.5',
  cornflower: 'h-12',
}
