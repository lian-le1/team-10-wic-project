import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import checkIcon from '../assets/icons/check-white.svg'
import { Button, ButtonLink } from '../components/ui/Button'
import Card from '../components/ui/Card'
import Icon from '../components/ui/Icon'
import SelectField from '../components/ui/SelectField'
import TextAreaField from '../components/ui/TextAreaField'
import TextField from '../components/ui/TextField'
import { members } from '../data/placeholder'

const memberOptions = members.map((member) => ({
  value: member.id,
  label: `${member.firstName} ${member.lastName}`,
}))

export default function AddMedicationPage() {
  // The inventory's "Add medication" passes ?member=<id> when a person is filtered.
  const [searchParams] = useSearchParams()
  const preselected = memberOptions.some((o) => o.value === searchParams.get('member'))
    ? searchParams.get('member')!
    : ''
  const [submitted, setSubmitted] = useState(false)

  // Saving comes with Supabase. For now the browser checks the required fields and we say nothing was stored.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <div className="flex flex-col gap-7 px-5 py-8 md:p-10">
      <div className="flex flex-col gap-2.5">
        <h1 className="text-title-lg font-extrabold text-ink sm:text-headline-xs">Add medication</h1>
        <p className="text-label leading-[1.6] font-semibold text-ink-soft">
          Enter medication details from the package and your care plan to keep everything together.
        </p>
      </div>

      <Card tone="soft" size="panel" className="gap-5">
        <h2 className="text-lead leading-normal font-extrabold text-ink">Medication details</h2>
        <p className="text-caption leading-5 font-semibold text-ink-soft">
          * Required fields. Check all details against the package and your care plan before saving.
        </p>

        <form onSubmit={handleSubmit} onChange={() => setSubmitted(false)} className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-x-4">
            <TextField
              label="Medication name *"
              name="name"
              required
              autoComplete="off"
              placeholder="e.g., Metformin"
            />
            <TextField
              label="Strength & form"
              name="strengthForm"
              autoComplete="off"
              placeholder="e.g., 500 mg · Tablet"
            />
            <SelectField
              label="Family member *"
              name="memberId"
              required
              placeholder="Select family member"
              defaultValue={preselected}
              options={memberOptions}
              className="sm:col-span-2"
            />
            <TextField
              label="Dose per administration"
              name="dose"
              autoComplete="off"
              placeholder="e.g., 1 tablet or 5 mL"
            />
            <TextField label="Route" name="route" autoComplete="off" placeholder="e.g., By mouth" />
            <TextField
              label="Frequency"
              name="frequency"
              autoComplete="off"
              placeholder="e.g., Twice daily or as needed"
            />
            <TextField
              label="Scheduled times"
              name="times"
              autoComplete="off"
              placeholder="e.g., 8:00 AM and 6:00 PM"
            />
            <TextField label="Start date" name="startDate" type="date" />
            <TextField label="Duration" name="duration" autoComplete="off" placeholder="e.g., 7 days or ongoing" />
            <TextField label="Expiration date (optional)" name="expirationDate" type="date" />
            <TextField
              label="Package instructions"
              name="label"
              autoComplete="off"
              placeholder="Enter directions exactly as written"
            />
            <TextAreaField
              label="Additional notes (optional)"
              name="notes"
              rows={2}
              placeholder="Add care instructions, refill details, or anything else to remember"
              className="sm:col-span-2"
            />
          </div>

          <div className="flex gap-3">
            <Button type="submit" size="md" icon={<Icon src={checkIcon} />} className="flex-1">
              Save medication
            </Button>
            <ButtonLink
              href={preselected ? `/medications?member=${preselected}` : '/medications'}
              variant="quiet"
              size="md"
            >
              Cancel
            </ButtonLink>
          </div>
          <p aria-live="polite" className="text-caption font-semibold text-ink-soft empty:hidden">
            {submitted && "Looks good. Saving isn't connected yet, so nothing was stored."}
          </p>
        </form>
      </Card>

      <p className="text-micro leading-normal font-semibold text-ink-soft">
        Illustrative sample information only. CareCapsule does not provide medical advice. Contact your care team with
        medication questions.
      </p>
    </div>
  )
}
