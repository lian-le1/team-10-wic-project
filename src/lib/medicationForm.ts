/** Validates the Add medication form and turns its free text into what the database stores. */
import { dateKey } from './dates'
import type { Medication } from '../types/models'

export type MedicationFormValues = {
  name: string
  strengthForm: string
  memberId: string
  dose: string
  route: string
  frequency: string
  times: string
  /** "YYYY-MM-DD" or "" */
  startDate: string
  duration: string
  /** "YYYY-MM-DD" or "" */
  expirationDate: string
  label: string
  notes: string
}

export type MedicationField = keyof MedicationFormValues
export type MedicationErrors = Partial<Record<MedicationField, string>>

export type NewMedication = {
  memberId: string
  name: string
  strength: string
  form: string
  dose: string
  route: string
  frequency: string
  asNeeded: boolean
  /** 24-hour "HH:MM", sorted. Empty when there are no fixed times. */
  times: string[]
  startDate: string
  /** undefined means ongoing */
  endDate?: string
  expirationDate?: string
  label: string
  notes: string
}

const AS_NEEDED = /\b(as[\s-]+(needed|required)|(when|if)\s+(needed|required)|prn)\b/i
// The calendar repeats every time every day, so these can't be given times
const NOT_DAILY =
  /\b(weekly|fortnightly|monthly|yearly|annually|every other|alternate|(a|per|each|every)\s+(week|month|year)|every\s+\w+\s+(days|weeks|months)|(mon|tues|wednes|thurs|fri|satur|sun)days?)\b/i

const FORMS =
  /\s+((?:chewable |extended-release )?(?:tablet|capsule|softgel|caplet|inhaler|liquid|solution|suspension|syrup|cream|ointment|gel|patch|injection|drops|spray|powder|lozenge|suppository|gummy)s?)$/i

/** "500 mg · Tablet" (or "500 mg tablet") → strength and form */
export function splitStrengthForm(text: string): { strength: string; form: string } {
  const value = text.trim()
  // A comma separates them too, unless it's inside a number like "1,000"
  const separator = /\s*(?:·|•|\||;|,(?!\d{3})|\s[-–—]\s)\s*/.exec(value)
  if (separator) {
    return {
      strength: value.slice(0, separator.index),
      form: value.slice(separator.index + separator[0].length),
    }
  }
  const trailing = FORMS.exec(value)
  if (trailing) return { strength: value.slice(0, trailing.index), form: trailing[1] }
  // Only one of the two: a number means it's the strength
  return /\d/.test(value) ? { strength: value, form: '' } : { strength: '', form: value }
}

/** One time as 24-hour "HH:MM", or null if it isn't clear. */
function parseTime(text: string): string | null {
  const value = text.trim().toLowerCase()
  if (value === 'noon') return '12:00'
  if (value === 'midnight') return '00:00'

  const match = /^(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?$/.exec(value)
  if (!match) return null
  const [, hourText, minuteText, period] = match
  let hour = Number(hourText)
  const minute = Number(minuteText ?? 0)
  if (minute > 59) return null

  if (period) {
    if (hour < 1 || hour > 12) return null
    hour = (hour % 12) + (period.startsWith('p') ? 12 : 0)
  } else {
    // Without AM or PM, only the 24-hour "06:00" / "18:00" style is unambiguous
    if (hourText.length !== 2 || minuteText === undefined || hour > 23) return null
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

/** "8:00 AM and 6:00 PM" → ["08:00", "18:00"] */
export function parseTimes(text: string): { times: string[] } | { error: string } {
  const parts = text
    .split(/,|;|&|\+|\band\b/i)
    .map((part) => part.trim())
    .filter(Boolean)
  const times: string[] = []
  for (const part of parts) {
    const time = parseTime(part)
    if (!time) return { error: `Couldn't read "${part}". Use times like 8:00 AM and 6:00 PM.` }
    if (times.includes(time)) return { error: `"${part}" is listed twice.` }
    times.push(time)
  }
  return { times: times.sort() }
}

const toDate = (day: string) => new Date(`${day}T00:00:00`)

/** A real calendar date in a sensible range (a date input allows years like 0026). */
function isDay(day: string) {
  return /^(19|20)\d{2}-\d{2}-\d{2}$/.test(day) && dateKey(toDate(day)) === day
}

/**
 * The last day of a course: "7 days" starting on the 1st ends on the 7th.
 * Blank or "ongoing" has no end date.
 */
export function parseDuration(text: string, startDate: string): { endDate?: string } | { error: string } {
  const value = text.trim().toLowerCase()
  if (value === '' || value === 'ongoing') return {}

  const match = /^(\d{1,5})\s*(day|week|month|year)s?$/.exec(value)
  const count = match ? Number(match[1]) : 0
  if (!match || count < 1) return { error: 'Use a length like 7 days, 2 weeks or 3 months, or "ongoing".' }

  const start = toDate(startDate)
  const unit = match[2]
  let end: Date
  if (unit === 'day' || unit === 'week') {
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + count * (unit === 'week' ? 7 : 1) - 1)
  } else {
    const months = count * (unit === 'year' ? 12 : 1)
    const first = new Date(start.getFullYear(), start.getMonth() + months, 1)
    const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    // A month without the start's day (Jan 31 → Feb) runs to that month's end
    end = new Date(
      first.getFullYear(),
      first.getMonth(),
      start.getDate() > lastDay ? lastDay : start.getDate() - 1,
    )
  }
  if (end.getFullYear() > 2099) return { error: 'That is too long. Use "ongoing" instead.' }
  return { endDate: dateKey(end) }
}

/** A saved medication as the form shows it. `times` are 24-hour "HH:MM". */
export function toFormValues(medication: Medication, times: string[]): MedicationFormValues {
  const { startDate, endDate } = medication
  // Only the end date is stored, so the duration comes back in days
  const days = endDate ? Math.round((toDate(endDate).getTime() - toDate(startDate).getTime()) / 86_400_000) + 1 : 0
  return {
    name: medication.name,
    strengthForm: [medication.strength, medication.form].filter(Boolean).join(' · '),
    memberId: medication.memberId,
    dose: medication.dose ?? '',
    route: medication.route ?? '',
    frequency: medication.frequency ?? '',
    times: times
      .map((time) => new Date(`2000-01-01T${time}:00`))
      .map((date) => date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }))
      // The browser may put a narrow space before AM/PM
      .map((time) => time.replace(/\s/g, ' '))
      .join(' and '),
    startDate,
    duration: days ? `${days} ${days === 1 ? 'day' : 'days'}` : '',
    expirationDate: medication.expirationDate ?? '',
    label: medication.label,
    notes: medication.notes ?? '',
  }
}

export function validateMedication(
  values: MedicationFormValues,
  memberIds: string[],
): { medication: NewMedication } | { errors: MedicationErrors } {
  const errors: MedicationErrors = {}
  const name = values.name.trim()
  const frequency = values.frequency.trim()
  const asNeeded = AS_NEEDED.test(frequency)

  if (!name) errors.name = 'Enter the medication name.'
  if (!memberIds.includes(values.memberId)) errors.memberId = 'Choose who takes this medication.'

  let times: string[] = []
  const parsedTimes = parseTimes(values.times)
  if ('error' in parsedTimes) errors.times = parsedTimes.error
  else times = parsedTimes.times

  if (values.times.trim() && asNeeded) {
    errors.times = 'As-needed medications have no fixed times. Clear the times or change the frequency.'
  } else if (values.times.trim() && NOT_DAILY.test(frequency)) {
    errors.times = 'The calendar only supports daily times so far. Clear the times to save this medication.'
  }

  let endDate: string | undefined
  if (!isDay(values.startDate)) {
    errors.startDate = 'Enter the start date.'
  } else {
    const duration = parseDuration(values.duration, values.startDate)
    if ('error' in duration) errors.duration = duration.error
    else endDate = duration.endDate
  }

  const { expirationDate } = values
  if (expirationDate) {
    if (!isDay(expirationDate)) errors.expirationDate = 'Enter a valid date, or leave it blank.'
    else if (isDay(values.startDate) && expirationDate < values.startDate) {
      errors.expirationDate = 'This is before the start date. Check both dates against the package.'
    }
  }

  if (Object.keys(errors).length > 0) return { errors }
  return {
    medication: {
      memberId: values.memberId,
      name,
      ...splitStrengthForm(values.strengthForm),
      dose: values.dose.trim(),
      route: values.route.trim(),
      frequency,
      asNeeded,
      times,
      startDate: values.startDate,
      endDate,
      expirationDate: expirationDate || undefined,
      label: values.label.trim(),
      notes: values.notes.trim(),
    },
  }
}
