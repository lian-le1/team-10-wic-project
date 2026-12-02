/**
 * Refill countdown: how many days the recorded supply lasts at the scheduled
 * number of doses per day. Each scheduled dose is counted as using 1 of the
 * supply, which is what logging a dose takes off it (see markDoseTaken).
 */
import { dateKey } from './dates'
import type { MedicationData } from './medications'
import type { Medication } from '../types/models'

/** At or under this many days left, the medication shows "Refill soon". */
export const REFILL_SOON_DAYS = 7

export type RefillEstimate =
  /** No supply recorded */
  | { kind: 'not-recorded' }
  /** Taken as needed, so there's no daily rate to count down from */
  | { kind: 'as-needed' }
  /** Supply recorded, but no daily times to count down from */
  | { kind: 'no-schedule' }
  /** Past its end date, so it won't need a refill */
  | { kind: 'ended' }
  | { kind: 'estimate'; daysLeft: number; refillSoon: boolean }

export function refillEstimate(data: Pick<MedicationData, 'schedules'>, medication: Medication): RefillEstimate {
  if (!medication.supply) return { kind: 'not-recorded' }
  if (medication.asNeeded) return { kind: 'as-needed' }
  if (medication.endDate && medication.endDate < dateKey(new Date())) return { kind: 'ended' }
  const dosesPerDay = data.schedules.filter((s) => s.medicationId === medication.id).length
  if (dosesPerDay === 0) return { kind: 'no-schedule' }
  const daysLeft = Math.floor(medication.supply.remaining / dosesPerDay)
  return { kind: 'estimate', daysLeft, refillSoon: daysLeft <= REFILL_SOON_DAYS }
}

/** "About 12 days left", "About 1 day left", or "Less than 1 day left". */
export function daysLeftText(daysLeft: number) {
  if (daysLeft < 1) return 'Less than 1 day left'
  return `About ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`
}

/** The line shown under a medication, or undefined when there's nothing to say. */
export function refillText(estimate: RefillEstimate) {
  switch (estimate.kind) {
    case 'not-recorded':
      return 'Supply not recorded'
    case 'estimate':
      return daysLeftText(estimate.daysLeft)
    default:
      return undefined
  }
}

/** Medications whose supply runs out within REFILL_SOON_DAYS, soonest first. */
export function refillsDueSoon(data: MedicationData) {
  return data.medications
    .flatMap((medication) => {
      const estimate = refillEstimate(data, medication)
      return estimate.kind === 'estimate' && estimate.refillSoon ? [{ medication, daysLeft: estimate.daysLeft }] : []
    })
    .sort((a, b) => a.daysLeft - b.daysLeft)
}
