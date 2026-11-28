import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import { cn } from '../../lib/cn'
import { fieldControlClasses, fieldHeightClasses, fieldLabelClasses, type FieldTone } from './fieldStyles'

/** A labeled text input with an optional hint below it. */
export default function TextField({
  label,
  hint,
  tone = 'default',
  className,
  ref,
  ...inputProps
}: {
  label: ReactNode
  hint?: ReactNode
  /** 'cornflower' for fields inside a blue card */
  tone?: FieldTone
  className?: string
  ref?: Ref<HTMLInputElement>
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'>) {
  const id = useId()
  const hintId = `${id}-hint`

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={fieldLabelClasses[tone]}>
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        aria-describedby={hint ? hintId : undefined}
        className={cn(fieldControlClasses[tone], fieldHeightClasses[tone])}
        {...inputProps}
      />
      {hint && (
        <p id={hintId} className="text-eyebrow leading-normal font-semibold text-primary">
          {hint}
        </p>
      )}
    </div>
  )
}
