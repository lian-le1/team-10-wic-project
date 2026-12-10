import { useId } from 'react'
import type { PersonChoice } from '../hooks/useLargeView'
import { cn } from '../lib/cn'
import { fullName } from '../lib/family'
import { initials } from '../lib/initials'
import type { Member } from '../types/models'
import Avatar from './ui/Avatar'

/**
 * Big buttons to choose whose doses to show: "Everyone", then one per person
 * with their magnet avatar. A radio group, so it reads as "pick one".
 * `large` is the large view's size (text 24px, buttons 64px tall).
 */
export default function PersonPicker({
  members,
  value,
  onChange,
  large = false,
}: {
  members: Member[]
  value: PersonChoice
  onChange: (id: PersonChoice) => void
  large?: boolean
}) {
  const labelId = useId()
  const options = [{ id: 'all', label: 'Everyone', member: undefined as Member | undefined }].concat(
    members.map((member) => ({ id: member.id, label: member.firstName, member })),
  )
  return (
    <div className="flex flex-col gap-3">
      <p id={labelId} className={cn('font-bold text-ink', large ? 'text-title' : 'text-label')}>
        Whose doses?
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-3">
        {options.map(({ id, label, member }) => {
          const checked = id === value
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => onChange(id)}
              className={cn(
                'flex items-center gap-3 rounded-full border-3 font-extrabold transition focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary',
                large ? 'min-h-16 px-6 text-title-lg' : 'min-h-14 px-5 text-body-lg',
                member && (large ? 'pl-2.5' : 'pl-2'),
                checked
                  ? 'border-primary-deep bg-primary-deep text-white'
                  : 'border-primary bg-white text-primary-deep hover:bg-mint-50',
              )}
            >
              {member && (
                // The white ring keeps a teal magnet visible on the selected (teal) button
                <Avatar
                  initials={initials(fullName(member))}
                  color={member.calendarColor}
                  size={large ? 'lg' : 'md'}
                  className="ring-2 ring-white"
                />
              )}
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
