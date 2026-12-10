import { cn } from '../../lib/cn'

export type FieldTone = 'default' | 'cornflower'

/**
 * Text sizes for a field's label, control and notes (hint, error). 'lg' is for
 * the Join and Sign in screens: 16px labels and notes, 18px inputs.
 */
export type FieldSize = 'md' | 'lg'
export const fieldTextSizes: Record<FieldSize, { label: string; control: string; note: string }> = {
  md: { label: 'text-caption', control: 'text-label', note: 'text-eyebrow' },
  lg: { label: 'text-base', control: 'text-body-xl', note: 'text-base' },
}

/** Label and control styles shared by TextField, SelectField and TextAreaField (sizes from fieldTextSizes). */
export const fieldLabelClasses: Record<FieldTone, string> = {
  default: 'font-bold text-ink',
  cornflower: 'font-bold text-cornflower-700',
}

export const fieldControlClasses: Record<FieldTone, string> = {
  default: cn(
    'w-full rounded-brand-sm border border-mint-line bg-white px-4 font-semibold text-ink',
    'placeholder:text-ink-faint focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-primary/30',
  ),
  cornflower: cn(
    'w-full rounded-brand-sm border border-mint-line bg-white px-3.5 font-semibold text-cornflower-700',
    'placeholder:text-cornflower-300 focus-visible:border-cornflower-500 focus-visible:outline-2 focus-visible:outline-cornflower-500/30',
  ),
}

export const fieldErrorClasses = 'leading-normal font-bold text-cornflower-700'

/** Added to a control that has an error. */
export const fieldInvalidClasses = 'aria-invalid:border-2 aria-invalid:border-cornflower-700'

/** Height of single-line controls (inputs, selects). Kept separate so a textarea can size itself. */
export const fieldHeightClasses: Record<FieldTone, string> = {
  default: 'h-12.5',
  cornflower: 'h-12',
}
