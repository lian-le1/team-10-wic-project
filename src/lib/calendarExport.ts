import type { DoseSchedule, Medication, Member } from '../types/models'
import { dateKey } from './dates'

/**
 * Calendar events for a medication's daily dose times, for Google Calendar
 * links and .ics downloads. Times are "floating" (no time zone), so a 8:00 AM
 * dose shows at 8:00 AM wherever the calendar is.
 */
export type DoseEvent = {
  uid: string
  title: string
  description: string
  /** 24-hour "HH:MM" */
  time: string
  /** "YYYY-MM-DD" of the first occurrence */
  startsOn: string
  /** "YYYY-MM-DD" of the last occurrence; undefined repeats forever */
  endsOn?: string
}

/** Calendar events last this long */
const DURATION_MINUTES = 15

/**
 * One repeating event per dose time, starting today or later. Empty for
 * as-needed medications, ones with no set times, and ones that have ended.
 */
export function doseEvents(medication: Medication, member: Member, schedules: DoseSchedule[]): DoseEvent[] {
  if (medication.asNeeded) return []
  const today = dateKey(new Date())
  const who = member.relationship?.trim() || member.firstName
  const title = `${who}: ${[medication.name, medication.strength].filter(Boolean).join(' ')}`
  const description = [
    medication.label ? `Label directions: ${medication.label}` : 'No label directions recorded.',
    medication.dose && `Dose: ${medication.dose}`,
    'Added from CareCapsule. Confirm the label and plan with your pharmacist.',
  ]
    .filter(Boolean)
    .join('\n\n')

  return schedules
    .filter((s) => s.medicationId === medication.id)
    .map((schedule) => {
      const startsOn = [today, medication.startDate, schedule.startsOn].sort().at(-1)!
      return {
        uid: `${medication.id}-${schedule.time.replace(':', '')}@carecapsule`,
        title,
        description,
        time: schedule.time,
        startsOn,
        endsOn: medication.endDate,
      }
    })
    .filter((event) => !event.endsOn || event.startsOn <= event.endsOn)
}

/** "YYYY-MM-DD" + "HH:MM" (+ minutes) → "YYYYMMDDTHHMMSS", local time */
function stamp(day: string, time: string, addMinutes = 0) {
  const date = new Date(`${day}T${time}:00`)
  date.setMinutes(date.getMinutes() + addMinutes)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${dateKey(date).replaceAll('-', '')}T${pad(date.getHours())}${pad(date.getMinutes())}00`
}

/** Daily repeat, ending after the last day's dose when there is an end date */
function rrule(event: DoseEvent) {
  return event.endsOn ? `RRULE:FREQ=DAILY;UNTIL=${event.endsOn.replaceAll('-', '')}T235959` : 'RRULE:FREQ=DAILY'
}

/** Google Calendar's "create event" page, prefilled with this event. */
export function googleCalendarUrl(event: DoseEvent) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${stamp(event.startsOn, event.time)}/${stamp(event.startsOn, event.time, DURATION_MINUTES)}`,
    details: event.description,
    recur: rrule(event),
  })
  // Pins the times to this device's zone, so Google doesn't shift them
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  if (zone) params.set('ctz', zone)
  return `https://calendar.google.com/calendar/render?${params}`
}

/** Escapes text for an .ics property value (RFC 5545 §3.3.11) */
const escapeText = (text: string) =>
  text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/** Folds lines longer than 75 octets (RFC 5545 §3.1) */
function fold(line: string) {
  const encoder = new TextEncoder()
  const parts: string[] = []
  let current = ''
  for (const char of line) {
    if (encoder.encode(current + char).length > (parts.length ? 74 : 75)) {
      parts.push(current)
      current = char
    } else {
      current += char
    }
  }
  parts.push(current)
  return parts.join('\r\n ')
}

/** An .ics calendar file holding every event, for Apple Calendar, Outlook and others. */
export function icsFile(events: DoseEvent[]) {
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CareCapsule//Medication schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events.flatMap((event) => [
      'BEGIN:VEVENT',
      `UID:${event.uid}`,
      `DTSTAMP:${now}`,
      `DTSTART:${stamp(event.startsOn, event.time)}`,
      `DTEND:${stamp(event.startsOn, event.time, DURATION_MINUTES)}`,
      rrule(event),
      `SUMMARY:${escapeText(event.title)}`,
      `DESCRIPTION:${escapeText(event.description)}`,
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ]
  return lines.map(fold).join('\r\n') + '\r\n'
}

/** A link target that downloads the events as an .ics file */
export const icsDataUrl = (events: DoseEvent[]) => `data:text/calendar;charset=utf-8,${encodeURIComponent(icsFile(events))}`

/** e.g. "metformin-calendar.ics" */
export const icsFileName = (medication: Medication) =>
  `${medication.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'medication'}-calendar.ics`

/**
 * Every scheduled dose time of `memberId`'s medications (or everyone's when it is 'all'), as
 * repeating events for one .ics file. Each ends on its medication's end date.
 */
export function familyDoseEvents(
  data: { medications: Medication[]; schedules: DoseSchedule[] },
  members: Member[],
  memberId: string,
): DoseEvent[] {
  return data.medications.flatMap((medication) => {
    const member = members.find((m) => m.id === medication.memberId)
    if (!member || (memberId !== 'all' && member.id !== memberId)) return []
    return doseEvents(medication, member, data.schedules)
  })
}

/** The repeating event for one dose time ("HH:MM") of a medication, if it is still scheduled. */
export function doseEventAt(medication: Medication, member: Member, schedules: DoseSchedule[], time: string) {
  return doseEvents(medication, member, schedules).find((event) => event.time === time)
}

/** e.g. "dad-medication-schedule.ics" or "family-medication-schedule.ics" */
export const scheduleFileName = (who: string) =>
  `${who.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'family'}-medication-schedule.ics`
