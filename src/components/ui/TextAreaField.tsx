import { useId, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'
import {
  fieldControlClasses,
  fieldErrorClasses,
  fieldInvalidClasses,
  fieldLabelClasses,
  fieldTextSizes,
  type FieldTone,
} from './fieldStyles'

/** A labeled multi-line text box, styled to match TextField. */
export default function TextAreaField({
  label,
  error,
  tone = 'default',
  className,
  rows = 3,
  ...textareaProps
}: {
  label: ReactNode
  /** Why the value can't be saved */
  error?: string
  tone?: FieldTone
  className?: string
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'>) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={cn(fieldLabelClasses[tone], fieldTextSizes.md.label)}>
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={cn(fieldControlClasses[tone], fieldTextSizes.md.control, fieldInvalidClasses, 'min-h-19 resize-y py-3.5 leading-normal')}
        {...textareaProps}
      />
      {error && (
        <p id={errorId} className={cn(fieldErrorClasses, fieldTextSizes.md.note)}>
          {error}
        </p>
      )}
    </div>
  )
}
