/**
 * How scheduled doses went over a recent stretch of days, per medication, for
 * the doctor-visit summary. Uses the same rules as everywhere else (dosesOn):
 * on time, taken late (logged after the grace period) or missed. Doses still
 * upcoming or within their grace period aren't counted yet.
 */
import { dosesOn, type MedicationData } from './medications'

/** The summary covers today and the days before it, this many days in all. */
export const HISTORY_DAYS = 30

export type DoseCounts = { scheduled: number; onTime: number; late: number; missed: number }

/** Counts for each medication with at least one counted dose, keyed by medication id. */
export function doseHistory(data: MedicationData, now: Date, days = HISTORY_DAYS) {
  const counts = new Map<string, DoseCounts>()
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    for (const dose of dosesOn(data, date, now)) {
      if (dose.status !== 'taken' && dose.status !== 'missed') continue
      const entry = counts.get(dose.medicationId) ?? { scheduled: 0, onTime: 0, late: 0, missed: 0 }
      entry.scheduled++
      if (dose.status === 'missed') entry.missed++
      else if (dose.late) entry.late++
      else entry.onTime++
      counts.set(dose.medicationId, entry)
    }
  }
  return counts
}

/** The first day the history covers, as a Date at local midnight. */
export const historyStart = (now: Date, days = HISTORY_DAYS) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1))
