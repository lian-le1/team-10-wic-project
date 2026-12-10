import { useId, type ReactNode, type SelectHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'
import {
  fieldControlClasses,
  fieldErrorClasses,
  fieldHeightClasses,
  fieldInvalidClasses,
  fieldLabelClasses,
  fieldTextSizes,
  type FieldTone,
} from './fieldStyles'

/** A labeled native <select>, styled to match TextField. */
export default function SelectField({
  label,
  options,
  placeholder,
  error,
  tone = 'default',
  className,
  ...selectProps
}: {
  label: ReactNode
  options: { value: string; label: string }[]
  /** Unselectable first option, e.g. "Select family member". Pair with defaultValue="" */
  placeholder?: string
  /** Why the value can't be saved */
  error?: string
  tone?: FieldTone
  className?: string
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className' | 'children'>) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={cn(fieldLabelClasses[tone], fieldTextSizes.md.label)}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            fieldControlClasses[tone],
            fieldTextSizes.md.control,
            fieldHeightClasses[tone],
            fieldInvalidClasses,
            'appearance-none pr-10',
          )}
          {...selectProps}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {/* Custom arrow, since appearance-none hides the browser's */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-label',
            tone === 'cornflower' ? 'text-cornflower-700' : 'text-ink',
          )}
        >
          ⌄
        </span>
      </div>
      {error && (
        <p id={errorId} className={cn(fieldErrorClasses, fieldTextSizes.md.note)}>
          {error}
        </p>
      )}
    </div>
  )
}
