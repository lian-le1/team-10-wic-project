import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import { cn } from '../../lib/cn'
import {
  fieldControlClasses,
  fieldErrorClasses,
  fieldHeightClasses,
  fieldInvalidClasses,
  fieldLabelClasses,
  fieldTextSizes,
  type FieldSize,
  type FieldTone,
} from './fieldStyles'

/** A labeled text input with an optional hint and error below it. */
export default function TextField({
  label,
  hint,
  error,
  tone = 'default',
  size = 'md',
  className,
  ref,
  ...inputProps
}: {
  label: ReactNode
  hint?: ReactNode
  /** Why the value can't be saved */
  error?: string
  /** 'cornflower' for fields inside a blue card */
  tone?: FieldTone
  /** 'lg' for the Join and Sign in screens: 16px label and notes, 18px input */
  size?: FieldSize
  className?: string
  ref?: Ref<HTMLInputElement>
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'size'>) {
  const sizes = fieldTextSizes[size]
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={cn(fieldLabelClasses[tone], sizes.label)}>
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={cn(error && errorId, Boolean(hint) && hintId) || undefined}
        className={cn(fieldControlClasses[tone], sizes.control, fieldHeightClasses[tone], fieldInvalidClasses)}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className={cn(fieldErrorClasses, sizes.note)}>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={cn(sizes.note, 'leading-normal font-semibold text-primary')}>
          {hint}
        </p>
      )}
    </div>
  )
}
