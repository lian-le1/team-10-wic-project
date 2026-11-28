/**
 * Placeholder data for the logged-in app, kept in one place so it can be
 * swapped for Supabase queries later. Shapes here are what the screens expect;
 * the Supabase layer should return the same types.
 *
 * Illustrative sample information only — not medical advice.
 */

export type Member = {
  id: string
  firstName: string
  lastName: string
  role: 'coordinator' | 'member'
  /** How the family refers to them, e.g. "Dad" */
  relationship?: string
  /** Dot color for this person on the family calendar */
  calendarColor: CalendarColor
}

export type CalendarColor = 'teal' | 'dusk' | 'bronze' | 'cornflower'

export type Family = {
  id: string
  name: string
  memberIds: string[]
  /** Code people enter on the Join screen to ask to join */
  inviteCode: string
  createdByMemberId: string
}

/** Someone who used the family code and is waiting for the coordinator to accept them. */
export type PendingJoinRequest = {
  id: string
  fullName: string
  email: string
  /** ISO date-time */
  requestedAt: string
  inviteCode: string
}

export type Medication = {
  id: string
  memberId: string
  name: string
  /** e.g. "10 mg" or "1,000 IU" */
  strength: string
  /** Taken only when needed, so it never appears on the daily schedule */
  asNeeded: boolean
}

export type DoseStatus = 'taken' | 'upcoming'

export type ScheduledDose = {
  id: string
  medicationId: string
  /** ISO date-time the dose is due */
  dueAt: string
  status: DoseStatus
}

/** A recurring daily dose: the calendar's events are generated from these. */
export type DoseSchedule = {
  medicationId: string
  /** 24-hour "HH:MM" */
  time: string
  /** First day ("YYYY-MM-DD") this dose is on the calendar */
  startsOn: string
}

export type CheckIn = {
  id: string
  memberId: string
  /** ISO date-time */
  sentAt: string
  message: string
}

/**
 * The moment the placeholder data describes. Screens use this instead of the
 * real clock so "upcoming" and "in 1 hr 30 min" stay consistent with the sample
 * schedule. Replace with `new Date()` once data is live.
 */
export const now = new Date('2026-10-26T10:30:00')

export const members: Member[] = [
  { id: 'david', firstName: 'David', lastName: 'Morgan', role: 'member', relationship: 'Dad', calendarColor: 'teal' },
  { id: 'olivia', firstName: 'Olivia', lastName: 'Morgan', role: 'member', relationship: 'Mum', calendarColor: 'dusk' },
  { id: 'emma', firstName: 'Emma', lastName: 'Morgan', role: 'coordinator', calendarColor: 'bronze' },
  { id: 'leo', firstName: 'Leo', lastName: 'Morgan', role: 'member', relationship: 'Brother', calendarColor: 'cornflower' },
]

/** The signed-in member */
export const currentMemberId = 'emma'

export const family: Family = {
  id: 'morgan',
  name: 'Morgan family',
  memberIds: members.map((member) => member.id),
  inviteCode: 'MORGAN-26',
  createdByMemberId: 'emma',
}

export const pendingJoinRequests: PendingJoinRequest[] = [
  {
    id: 'r1',
    fullName: 'Sophie Lane',
    email: 'sophie.lane@example.com',
    requestedAt: '2026-10-26T10:20:00',
    inviteCode: 'MORGAN-26',
  },
]

export const medications: Medication[] = [
  { id: 'lisinopril', memberId: 'david', name: 'Lisinopril', strength: '10 mg', asNeeded: false },
  { id: 'metformin', memberId: 'david', name: 'Metformin', strength: '500 mg', asNeeded: false },
  { id: 'vitamin-d3', memberId: 'olivia', name: 'Vitamin D3', strength: '1,000 IU', asNeeded: false },
  { id: 'cetirizine', memberId: 'olivia', name: 'Cetirizine', strength: '10 mg', asNeeded: false },
  { id: 'ferrous-sulfate', memberId: 'emma', name: 'Ferrous sulfate', strength: '325 mg', asNeeded: false },
  { id: 'albuterol', memberId: 'leo', name: 'Albuterol', strength: '90 mcg', asNeeded: true },
]

/** Daily schedule, sorted by time. As-needed medications (Leo's Albuterol) have no entries. */
export const doseSchedules: DoseSchedule[] = [
  { medicationId: 'lisinopril', time: '08:00', startsOn: '2026-10-01' },
  { medicationId: 'metformin', time: '08:00', startsOn: '2026-10-01' },
  { medicationId: 'vitamin-d3', time: '09:00', startsOn: '2026-10-01' },
  { medicationId: 'ferrous-sulfate', time: '12:00', startsOn: '2026-10-01' },
  { medicationId: 'metformin', time: '18:00', startsOn: '2026-10-01' },
  { medicationId: 'cetirizine', time: '20:00', startsOn: '2026-10-01' },
]

/** "YYYY-MM-DD" in local time */
export function dateKey(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * The calendar's dose events for one day. Doses due before `now` count as
 * taken, the rest as upcoming. With Supabase this becomes a query on a doses table.
 */
export function dosesForDate(date: Date): ScheduledDose[] {
  const day = dateKey(date)
  return doseSchedules
    .filter((schedule) => schedule.startsOn <= day)
    .map((schedule, index) => {
      const dueAt = `${day}T${schedule.time}:00`
      return {
        id: `${day}-${index}`,
        medicationId: schedule.medicationId,
        dueAt,
        status: new Date(dueAt) < now ? 'taken' : 'upcoming',
      }
    })
}

export const todaysDoses = dosesForDate(now)

export const todaysCheckIns: CheckIn[] = [
  { id: 'c1', memberId: 'david', sentAt: '2026-10-26T08:05:00', message: 'Morning meds taken. Feeling good!' },
  { id: 'c2', memberId: 'olivia', sentAt: '2026-10-26T09:10:00', message: 'All good. See you at dinner!' },
  { id: 'c3', memberId: 'emma', sentAt: '2026-10-26T10:15:00', message: 'Here if anyone needs me.' },
]

// Lookups, so screens don't repeat `.find` everywhere.
export const memberById = (id: string) => members.find((member) => member.id === id)!
export const medicationById = (id: string) => medications.find((medication) => medication.id === id)!
export const currentMember = memberById(currentMemberId)
