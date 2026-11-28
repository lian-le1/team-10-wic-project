import { useId, type ReactNode, type SelectHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'
import { fieldControlClasses, fieldHeightClasses, fieldLabelClasses, type FieldTone } from './fieldStyles'

/** A labeled native <select>, styled to match TextField. */
export default function SelectField({
  label,
  options,
  placeholder,
  tone = 'default',
  className,
  ...selectProps
}: {
  label: ReactNode
  options: { value: string; label: string }[]
  /** Unselectable first option, e.g. "Select family member". Pair with defaultValue="" */
  placeholder?: string
  tone?: FieldTone
  className?: string
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className' | 'children'>) {
  const id = useId()

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={fieldLabelClasses[tone]}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          className={cn(fieldControlClasses[tone], fieldHeightClasses[tone], 'appearance-none pr-10')}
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
    </div>
  )
}
