import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import { cn } from '../../lib/cn'
import {
  fieldControlClasses,
  fieldErrorClasses,
  fieldHeightClasses,
  fieldInvalidClasses,
  fieldLabelClasses,
  type FieldTone,
} from './fieldStyles'

/** A labeled text input with an optional hint and error below it. */
export default function TextField({
  label,
  hint,
  error,
  tone = 'default',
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
  className?: string
  ref?: Ref<HTMLInputElement>
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'>) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={fieldLabelClasses[tone]}>
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={cn(error && errorId, Boolean(hint) && hintId) || undefined}
        className={cn(fieldControlClasses[tone], fieldHeightClasses[tone], fieldInvalidClasses)}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className={fieldErrorClasses}>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-eyebrow leading-normal font-semibold text-primary">
          {hint}
        </p>
      )}
    </div>
  )
}
