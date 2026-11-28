import { useId, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'
import { fieldControlClasses, fieldLabelClasses, type FieldTone } from './fieldStyles'

/** A labeled multi-line text box, styled to match TextField. */
export default function TextAreaField({
  label,
  tone = 'default',
  className,
  rows = 3,
  ...textareaProps
}: {
  label: ReactNode
  tone?: FieldTone
  className?: string
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'>) {
  const id = useId()

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className={fieldLabelClasses[tone]}>
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        className={cn(fieldControlClasses[tone], 'min-h-19 resize-y py-3.5 leading-normal')}
        {...textareaProps}
      />
    </div>
  )
}
