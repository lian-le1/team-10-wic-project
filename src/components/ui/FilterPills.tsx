import { cn } from '../../lib/cn'

type Variant = 'soft' | 'outline'

const variantClasses: Record<Variant, { checked: string; unchecked: string }> = {
  /** Calendar: quiet unselected pills, selected one lifted with a shadow */
  soft: {
    checked: 'bg-primary font-bold text-white shadow-pill',
    unchecked: 'border border-mint-line bg-surface text-ink-soft hover:bg-mint-50',
  },
  /** Medication inventory: teal-outlined unselected pills */
  outline: {
    checked: 'bg-primary font-bold text-white',
    unchecked: 'border border-primary bg-white font-semibold text-primary hover:bg-mint-50',
  },
}

/** A row of pill buttons where exactly one is selected, e.g. "All family / David / Olivia". */
export default function FilterPills<T extends string>({
  label,
  options,
  value,
  onChange,
  variant = 'soft',
}: {
  /** Accessible name for the group */
  label: string
  options: { value: T; label: string; count?: number }[]
  value: T
  onChange: (value: T) => void
  variant?: Variant
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2.5">
      {options.map((option) => {
        const checked = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-full py-2.5 text-caption whitespace-pre transition',
              variant === 'outline' ? 'px-4.5' : 'px-4',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              checked ? variantClasses[variant].checked : variantClasses[variant].unchecked,
            )}
          >
            {option.label}
            {option.count !== undefined && `  ${option.count}`}
          </button>
        )
      })}
    </div>
  )
}
