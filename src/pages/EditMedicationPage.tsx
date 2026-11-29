import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import MedicationForm from '../components/MedicationForm'
import { ButtonLink } from '../components/ui/Button'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/QueryState'
import type { Medication } from '../types/models'
import { useMedications, useUpdateMedication } from '../hooks/useMedications'
import { toFormValues } from '../lib/medicationForm'

export default function EditMedicationPage() {
  const { id } = useParams()
  const { data, isPending, refetch } = useMedications()
  const medication = data?.medications.find((m) => m.id === id)

  return (
    <div className="flex flex-col gap-7 px-5 py-8 md:p-10">
      <h1 className="text-title-lg font-extrabold text-ink sm:text-headline-xs">Edit medication</h1>

      {!data ? (
        isPending ? (
          <LoadingState label="Loading the medication…" />
        ) : (
          <ErrorState message="We couldn't load this medication. Check your connection." onRetry={() => void refetch()} />
        )
      ) : !medication ? (
        <div className="flex flex-col items-start gap-3">
          <EmptyState>This medication isn't on your family's list. It may have been deleted.</EmptyState>
          <ButtonLink href="/medications" variant="quiet" size="md">
            Back to medications
          </ButtonLink>
        </div>
      ) : (
        <EditForm
          key={medication.id}
          medication={medication}
          times={data.schedules.filter((s) => s.medicationId === medication.id).map((s) => s.time)}
        />
      )}

      <p className="text-micro leading-normal font-semibold text-ink-soft">
        CareCapsule does not provide medical advice. Contact your care team with medication questions.
      </p>
    </div>
  )
}

function EditForm({ medication, times }: { medication: Medication; times: string[] }) {
  // What the form opened with
  const [original] = useState(() => ({ medication, values: toFormValues(medication, times) }))
  const save = useUpdateMedication()
  const navigate = useNavigate()
  const back = `/medications?member=${medication.memberId}&medication=${medication.id}`

  return (
    <MedicationForm
      initial={original.values}
      lockMember
      submitLabel="Save changes"
      pending={save.isPending}
      saveError={
        save.isError
          ? "We couldn't save all your changes. Check your connection and try again. The medication may have been deleted."
          : undefined
      }
      cancelHref={back}
      onSave={(changed, values) => {
        // Splitting the combined field again could rearrange an untouched strength and form
        const untouched = values.strengthForm === original.values.strengthForm
        const { strength, form } = untouched ? original.medication : changed
        save.mutate(
          {
            id: medication.id,
            previousStartDate: original.medication.startDate,
            medication: { ...changed, strength, form },
          },
          { onSuccess: () => navigate(back) },
        )
      }}
    />
  )
}
