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
}

export type Family = {
  id: string
  name: string
  memberIds: string[]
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
  { id: 'emma', firstName: 'Emma', lastName: 'Morgan', role: 'coordinator' },
  { id: 'david', firstName: 'David', lastName: 'Morgan', role: 'member' },
  { id: 'olivia', firstName: 'Olivia', lastName: 'Morgan', role: 'member' },
  { id: 'leo', firstName: 'Leo', lastName: 'Morgan', role: 'member' },
]

/** The signed-in member */
export const currentMemberId = 'emma'

export const family: Family = {
  id: 'morgan',
  name: 'Morgan family',
  memberIds: members.map((member) => member.id),
}

export const medications: Medication[] = [
  { id: 'lisinopril', memberId: 'david', name: 'Lisinopril', strength: '10 mg', asNeeded: false },
  { id: 'metformin', memberId: 'david', name: 'Metformin', strength: '500 mg', asNeeded: false },
  { id: 'vitamin-d3', memberId: 'olivia', name: 'Vitamin D3', strength: '1,000 IU', asNeeded: false },
  { id: 'cetirizine', memberId: 'olivia', name: 'Cetirizine', strength: '10 mg', asNeeded: false },
  { id: 'ferrous-sulfate', memberId: 'emma', name: 'Ferrous sulfate', strength: '325 mg', asNeeded: false },
  { id: 'albuterol', memberId: 'leo', name: 'Albuterol', strength: '90 mcg', asNeeded: true },
]

export const todaysDoses: ScheduledDose[] = [
  { id: 'd1', medicationId: 'lisinopril', dueAt: '2026-10-26T08:00:00', status: 'taken' },
  { id: 'd2', medicationId: 'metformin', dueAt: '2026-10-26T08:00:00', status: 'taken' },
  { id: 'd3', medicationId: 'vitamin-d3', dueAt: '2026-10-26T09:00:00', status: 'taken' },
  { id: 'd4', medicationId: 'ferrous-sulfate', dueAt: '2026-10-26T12:00:00', status: 'upcoming' },
  { id: 'd5', medicationId: 'metformin', dueAt: '2026-10-26T18:00:00', status: 'upcoming' },
  { id: 'd6', medicationId: 'cetirizine', dueAt: '2026-10-26T20:00:00', status: 'upcoming' },
]

export const todaysCheckIns: CheckIn[] = [
  { id: 'c1', memberId: 'david', sentAt: '2026-10-26T08:05:00', message: 'Morning meds taken. Feeling good!' },
  { id: 'c2', memberId: 'olivia', sentAt: '2026-10-26T09:10:00', message: 'All good. See you at dinner!' },
  { id: 'c3', memberId: 'emma', sentAt: '2026-10-26T10:15:00', message: 'Here if anyone needs me.' },
]

// Lookups, so screens don't repeat `.find` everywhere.
export const memberById = (id: string) => members.find((member) => member.id === id)!
export const medicationById = (id: string) => medications.find((medication) => medication.id === id)!
export const currentMember = memberById(currentMemberId)
