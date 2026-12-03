import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../lib/auth'
import {
  addHealthNote,
  addMedication,
  deleteMedication,
  fetchMedications,
  markDoseTaken,
  undoDoseTaken,
  updateMedication,
  updateSupply,
} from '../lib/medications'
import { useCurrentFamily } from './useCurrentFamily'
import { familyKey } from './useFamilyQuery'

/** The family's medications with their schedules, dose logs, health notes and care contacts. */
export function useMedications() {
  const { user } = useAuth()
  const { family } = useCurrentFamily()
  return useQuery({
    queryKey: [...familyKey(user!.id), 'medications', family.id, family.memberIds],
    queryFn: () => fetchMedications(family.id, family.memberIds),
    // When someone joins or leaves, keep showing the page (and any typing) while it reloads
    placeholderData: keepPreviousData,
  })
}

/** A change to medication records. They reload afterwards, even after a failure that may have saved part of it. */
function useMedicationMutation<Variables, Result>(mutationFn: (variables: Variables) => Promise<Result>) {
  const { user } = useAuth()
  const { family } = useCurrentFamily()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    // Finish reloading before the next screen opens, even if no screen is showing these right now.
    // The member cards' medication counts change too.
    onSettled: () =>
      Promise.all(
        ['medications', 'activity'].map((part) =>
          queryClient.invalidateQueries({
            queryKey: [...familyKey(user!.id), part, family.id],
            refetchType: 'all',
          }),
        ),
      ),
  })
}

export const useAddMedication = () => useMedicationMutation(addMedication)
export const useUpdateMedication = () => useMedicationMutation(updateMedication)
export const useDeleteMedication = () => useMedicationMutation(deleteMedication)
export const useUpdateSupply = () => useMedicationMutation(updateSupply)
export const useAddHealthNote = () => useMedicationMutation(addHealthNote)
export const useUndoDoseTaken = () => useMedicationMutation(undoDoseTaken)

export function useMarkDoseTaken() {
  const { currentMember } = useCurrentFamily()
  return useMedicationMutation((dose: { medicationId: string; dueAt: string }) =>
    markDoseTaken(dose.medicationId, dose.dueAt, currentMember.id),
  )
}
