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
  /** e.g. "Tablet", "Inhaler" */
  form: string
  /** Taken only when needed, so it never appears on the daily schedule */
  asNeeded: boolean
  /** Directions as written on the pharmacy label */
  label: string
  /** "YYYY-MM-DD" */
  startDate: string
  /** "YYYY-MM-DD"; undefined means ongoing */
  endDate?: string
  /** "YYYY-MM-DD" from the package */
  expirationDate: string
  supply: { remaining: number; unit: string }
  lastReviewed: { on: string; byMemberId: string }
}

/** A clinician the family can contact about someone's medications. */
export type CareContact = {
  id: string
  name: string
  role: string
  phone: string
  /** Members this contact looks after */
  memberIds: string[]
}

/** A side effect or concern saved to raise with the care team. */
export type HealthNote = {
  id: string
  memberId: string
  medicationId?: string
  /** ISO date-time */
  createdAt: string
  text: string
}

export type DoseStatus = 'taken' | 'upcoming'

export type ScheduledDose = {
  id: string
  medicationId: string
  /** ISO date-time the dose is due */
  dueAt: string
  status: DoseStatus
  /** ISO date-time it was actually taken, when known */
  takenAt?: string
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
  {
    id: 'leo',
    firstName: 'Leo',
    lastName: 'Morgan',
    role: 'member',
    relationship: 'Brother',
    calendarColor: 'cornflower',
  },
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

const reviewedByEmma = { on: '2026-10-20', byMemberId: 'emma' }

export const medications: Medication[] = [
  {
    id: 'lisinopril',
    memberId: 'david',
    name: 'Lisinopril',
    strength: '10 mg',
    form: 'Tablet',
    asNeeded: false,
    label: '1 tablet daily',
    startDate: '2026-10-01',
    expirationDate: '2027-03-31',
    supply: { remaining: 24, unit: 'tablets' },
    lastReviewed: reviewedByEmma,
  },
  {
    id: 'metformin',
    memberId: 'david',
    name: 'Metformin',
    strength: '500 mg',
    form: 'Tablet',
    asNeeded: false,
    label: '1 tablet twice daily with meals',
    startDate: '2026-10-01',
    expirationDate: '2027-05-31',
    supply: { remaining: 46, unit: 'tablets' },
    lastReviewed: reviewedByEmma,
  },
  {
    id: 'vitamin-d3',
    memberId: 'olivia',
    name: 'Vitamin D3',
    strength: '1,000 IU',
    form: 'Softgel',
    asNeeded: false,
    label: '1 softgel daily with food',
    startDate: '2026-10-01',
    expirationDate: '2027-08-31',
    supply: { remaining: 58, unit: 'softgels' },
    lastReviewed: reviewedByEmma,
  },
  {
    id: 'cetirizine',
    memberId: 'olivia',
    name: 'Cetirizine',
    strength: '10 mg',
    form: 'Tablet',
    asNeeded: false,
    label: '1 tablet once daily',
    startDate: '2026-10-01',
    endDate: '2026-11-30',
    expirationDate: '2027-01-31',
    supply: { remaining: 12, unit: 'tablets' },
    lastReviewed: reviewedByEmma,
  },
  {
    id: 'ferrous-sulfate',
    memberId: 'emma',
    name: 'Ferrous sulfate',
    strength: '325 mg',
    form: 'Tablet',
    asNeeded: false,
    label: '1 tablet daily',
    startDate: '2026-10-01',
    endDate: '2026-12-31',
    expirationDate: '2027-06-30',
    supply: { remaining: 30, unit: 'tablets' },
    lastReviewed: reviewedByEmma,
  },
  {
    id: 'albuterol',
    memberId: 'leo',
    name: 'Albuterol',
    strength: '90 mcg',
    form: 'Inhaler',
    asNeeded: true,
    label: '2 puffs every 4–6 hours as needed',
    startDate: '2026-09-15',
    expirationDate: '2027-09-30',
    supply: { remaining: 140, unit: 'puffs' },
    lastReviewed: reviewedByEmma,
  },
]

export const careContacts: CareContact[] = [
  {
    id: 'shah',
    name: 'Dr. Priya Shah',
    role: 'Primary care',
    phone: '(202) 555-0142',
    memberIds: ['david', 'olivia', 'emma'],
  },
  { id: 'reyes', name: 'Dr. Marcus Reyes', role: 'Pulmonology', phone: '(202) 555-0187', memberIds: ['leo'] },
]

/** Saved concerns. Empty for now: the inventory screen starts with "No issues shared yet". */
export const healthNotes: HealthNote[] = []

/** When today's taken doses were actually logged (they're otherwise assumed taken on time). */
export const doseLog: { medicationId: string; dueAt: string; takenAt: string }[] = [
  { medicationId: 'lisinopril', dueAt: '2026-10-26T08:00:00', takenAt: '2026-10-26T08:05:00' },
  { medicationId: 'metformin', dueAt: '2026-10-26T08:00:00', takenAt: '2026-10-26T08:05:00' },
  { medicationId: 'vitamin-d3', dueAt: '2026-10-26T09:00:00', takenAt: '2026-10-26T09:10:00' },
]

// Lookups, so screens don't repeat `.find` everywhere.
export const memberById = (id: string) => members.find((member) => member.id === id)!
export const medicationById = (id: string) => medications.find((medication) => medication.id === id)!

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
 * taken (at the logged time, or on time), the rest as upcoming. Medications
 * past their end date drop off. With Supabase this becomes a query on a doses table.
 */
export function dosesForDate(date: Date): ScheduledDose[] {
  const day = dateKey(date)
  return doseSchedules
    .filter((schedule) => {
      const { endDate } = medicationById(schedule.medicationId)
      return schedule.startsOn <= day && (!endDate || day <= endDate)
    })
    .map((schedule, index) => {
      const dueAt = `${day}T${schedule.time}:00`
      const taken = new Date(dueAt) < now
      const logged = doseLog.find((entry) => entry.medicationId === schedule.medicationId && entry.dueAt === dueAt)
      return {
        id: `${day}-${index}`,
        medicationId: schedule.medicationId,
        dueAt,
        status: taken ? 'taken' : 'upcoming',
        takenAt: taken ? (logged?.takenAt ?? dueAt) : undefined,
      }
    })
}

/** On the medication list today: started, and not past its end date. */
export const isActiveMedication = (medication: Medication) =>
  medication.startDate <= dateKey(now) && (!medication.endDate || dateKey(now) <= medication.endDate)

export const todaysDoses = dosesForDate(now)

export const todaysCheckIns: CheckIn[] = [
  { id: 'c1', memberId: 'david', sentAt: '2026-10-26T08:05:00', message: 'Morning meds taken. Feeling good!' },
  { id: 'c2', memberId: 'olivia', sentAt: '2026-10-26T09:10:00', message: 'All good. See you at dinner!' },
  { id: 'c3', memberId: 'emma', sentAt: '2026-10-26T10:15:00', message: 'Here if anyone needs me.' },
]

export const currentMember = memberById(currentMemberId)
