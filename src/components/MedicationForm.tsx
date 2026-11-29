import { useState, type FormEvent } from 'react'
import checkIcon from '../assets/icons/check-white.svg'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { fullName } from '../lib/family'
import {
  validateMedication,
  type MedicationErrors,
  type MedicationField,
  type MedicationFormValues,
  type NewMedication,
} from '../lib/medicationForm'
import { Button, ButtonLink } from './ui/Button'
import Card from './ui/Card'
import Icon from './ui/Icon'
import { ErrorState } from './ui/QueryState'
import SelectField from './ui/SelectField'
import TextAreaField from './ui/TextAreaField'
import TextField from './ui/TextField'

/** In the order they appear, so the first error gets focus */
const fields: MedicationField[] = [
  'name',
  'strengthForm',
  'memberId',
  'dose',
  'route',
  'frequency',
  'times',
  'startDate',
  'duration',
  'expirationDate',
  'label',
  'notes',
]

/** The fields for adding or editing a medication, validated on save. */
export default function MedicationForm({
  initial,
  lockMember = false,
  submitLabel,
  pending,
  saveError,
  cancelHref,
  onSave,
}: {
  /** Starting values. Later changes to this are ignored, so a reload can't overwrite typing. */
  initial: Partial<MedicationFormValues>
  /** A saved medication can't move to another person */
  lockMember?: boolean
  submitLabel: string
  pending: boolean
  saveError?: string
  cancelHref: string
  onSave: (medication: NewMedication, values: MedicationFormValues) => void
}) {
  const { members } = useCurrentFamily()
  const memberOptions = members.map((member) => ({ value: member.id, label: fullName(member) }))
  const [errors, setErrors] = useState<MedicationErrors>({})

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const data = new FormData(form)
    const values = Object.fromEntries(
      fields.map((field) => [field, String(data.get(field) ?? '')]),
    ) as MedicationFormValues
    // Disabled fields aren't part of the form data
    if (lockMember) values.memberId = initial.memberId ?? ''

    const result = validateMedication(
      values,
      members.map((member) => member.id),
    )
    const found: MedicationErrors = 'errors' in result ? result.errors : {}
    // A half-typed date reads as blank, which would silently drop an expiration date
    const expiration = form.elements.namedItem('expirationDate') as HTMLInputElement
    if (expiration.validity.badInput) found.expirationDate = 'Finish the date, or clear it.'

    setErrors(found)
    const firstInvalid = fields.find((field) => found[field])
    if (firstInvalid) (form.elements.namedItem(firstInvalid) as HTMLElement).focus()
    if (firstInvalid || !('medication' in result)) return
    onSave(result.medication, values)
  }

  /** Editing a field clears its error, and any error that was checked against it. */
  const handleChange = (event: FormEvent<HTMLFormElement>) => {
    const { name } = event.target as HTMLInputElement
    setErrors((current) => {
      const next = { ...current }
      delete next[name as MedicationField]
      if (name === 'frequency') delete next.times
      if (name === 'startDate') {
        delete next.duration
        delete next.expirationDate
      }
      return next
    })
  }

  const field = (name: MedicationField) => ({ name, error: errors[name], defaultValue: initial[name] })

  return (
    <Card tone="soft" size="panel" className="gap-5">
      <h2 className="text-lead leading-normal font-extrabold text-ink">Medication details</h2>
      <p className="text-caption leading-5 font-semibold text-ink-soft">
        * Required fields. Check all details against the package and your care plan before saving.
      </p>

      {/* noValidate: our own messages appear next to each field instead of the browser's popups */}
      <form noValidate onSubmit={handleSubmit} onChange={handleChange} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-x-4">
          <TextField
            label="Medication name *"
            {...field('name')}
            required
            autoComplete="off"
            placeholder="e.g., Metformin"
          />
          <TextField
            label="Strength & form"
            {...field('strengthForm')}
            autoComplete="off"
            placeholder="e.g., 500 mg · Tablet"
          />
          <SelectField
            label="Family member *"
            {...field('memberId')}
            defaultValue={initial.memberId ?? ''}
            required
            disabled={lockMember}
            placeholder="Select family member"
            options={memberOptions}
            className="sm:col-span-2"
          />
          <TextField
            label="Dose per administration"
            {...field('dose')}
            autoComplete="off"
            placeholder="e.g., 1 tablet or 5 mL"
          />
          <TextField label="Route" {...field('route')} autoComplete="off" placeholder="e.g., By mouth" />
          <TextField
            label="Frequency"
            {...field('frequency')}
            autoComplete="off"
            placeholder="e.g., Twice daily or as needed"
          />
          <TextField
            label="Scheduled times"
            {...field('times')}
            autoComplete="off"
            placeholder="e.g., 8:00 AM and 6:00 PM"
          />
          <TextField label="Start date *" {...field('startDate')} type="date" required />
          <TextField label="Duration" {...field('duration')} autoComplete="off" placeholder="e.g., 7 days or ongoing" />
          <TextField label="Expiration date (optional)" {...field('expirationDate')} type="date" />
          <TextField
            label="Package instructions"
            {...field('label')}
            autoComplete="off"
            placeholder="Enter directions exactly as written"
          />
          <TextAreaField
            label="Additional notes (optional)"
            {...field('notes')}
            rows={2}
            placeholder="Add care instructions, refill details, or anything else to remember"
            className="sm:col-span-2"
          />
        </div>

        <div className="flex gap-3">
          <Button type="submit" size="md" icon={<Icon src={checkIcon} />} disabled={pending} className="flex-1">
            {pending ? 'Saving…' : submitLabel}
          </Button>
          <ButtonLink href={cancelHref} variant="quiet" size="md">
            Cancel
          </ButtonLink>
        </div>
        {saveError && <ErrorState message={saveError} />}
      </form>
    </Card>
  )
}
