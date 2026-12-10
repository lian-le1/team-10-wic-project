/**
 * The shapes the screens work with. The Supabase layer (src/lib) returns these;
 * the database's own row types are in database.ts.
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
  /** Amount per administration, e.g. "1 tablet" */
  dose?: string
  /** e.g. "By mouth" */
  route?: string
  /** As entered, e.g. "Twice daily" */
  frequency?: string
  notes?: string
  /** Taken only when needed, so it never appears on the daily schedule */
  asNeeded: boolean
  /** Directions as written on the pharmacy label */
  label: string
  /** "YYYY-MM-DD" */
  startDate: string
  /** "YYYY-MM-DD"; undefined means ongoing */
  endDate?: string
  /** "YYYY-MM-DD" from the package */
  expirationDate?: string
  supply?: { remaining: number; unit: string }
  lastReviewed?: { on: string; byMemberId: string }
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

/**
 * 'due': its time has passed but nobody has logged it yet, within the grace period.
 * 'missed': still not logged once the grace period (MISSED_AFTER_MINUTES) is over.
 */
export type DoseStatus = 'taken' | 'upcoming' | 'due' | 'missed'

export type ScheduledDose = {
  id: string
  medicationId: string
  /** ISO date-time the dose is due */
  dueAt: string
  status: DoseStatus
  /** ISO date-time it was actually taken, when known */
  takenAt?: string
  /** Member who recorded it as taken, when known */
  takenBy?: string
  /** Taken, but logged after the grace period */
  late?: boolean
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

/** An in-app reminder from one family member to another. Nothing is emailed or texted. */
export type Nudge = {
  id: string
  /** Undefined if the sender's record is gone */
  fromMemberId?: string
  toMemberId: string
  medicationId?: string
  message: string
  /** ISO date-time */
  createdAt: string
  /** ISO date-time "Got it" was tapped; undefined while unseen */
  seenAt?: string
}
