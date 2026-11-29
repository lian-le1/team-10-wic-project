import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import MedicationForm from '../components/MedicationForm'
import { dateKey } from '../lib/dates'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { useAddMedication } from '../hooks/useMedications'

export default function AddMedicationPage() {
  const { members } = useCurrentFamily()
  // The inventory's "Add medication" passes ?member=<id> when a person is filtered.
  const [searchParams] = useSearchParams()
  const preselected = members.find((m) => m.id === searchParams.get('member'))?.id
  const [today] = useState(() => dateKey(new Date()))
  const save = useAddMedication()
  const navigate = useNavigate()

  return (
    <div className="flex flex-col gap-7 px-5 py-8 md:p-10">
      <div className="flex flex-col gap-2.5">
        <h1 className="text-title-lg font-extrabold text-ink sm:text-headline-xs">Add medication</h1>
        <p className="text-label leading-[1.6] font-semibold text-ink-soft">
          Enter medication details from the package and your care plan to keep everything together.
        </p>
      </div>

      <MedicationForm
        initial={{ memberId: preselected, startDate: today }}
        submitLabel="Save medication"
        pending={save.isPending}
        saveError={save.isError ? "We couldn't save this medication. Check your connection and try again." : undefined}
        cancelHref={preselected ? `/medications?member=${preselected}` : '/medications'}
        onSave={(medication) =>
          save.mutate(medication, {
            onSuccess: (id) => navigate(`/medications?member=${medication.memberId}&medication=${id}`),
          })
        }
      />

      <p className="text-micro leading-normal font-semibold text-ink-soft">
        CareCapsule does not provide medical advice. Contact your care team with medication questions.
      </p>
    </div>
  )
}
