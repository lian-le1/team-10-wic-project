/**
 * Supabase reads and writes for medications, returning the types in types/models.ts.
 * Screens use these through the hooks in src/hooks.
 */
import { dateKey } from './dates'
import type { CareContact, DoseSchedule, HealthNote, Medication, Member, ScheduledDose } from '../types/models'
import type { NewMedication } from './medicationForm'
import { supabase } from './supabase'

export type MedicationData = {
  medications: Medication[]
  /** Sorted by time */
  schedules: DoseSchedule[]
  logs: { medicationId: string; dueAt: string; takenAt: string; takenBy?: string }[]
  careContacts: CareContact[]
  /** Newest first */
  healthNotes: HealthNote[]
}

export async function fetchMedications(familyId: string, memberIds: string[]): Promise<MedicationData> {
  const [medications, contacts, notes] = await Promise.all([
    supabase
      .from('medications')
      .select('*, dose_schedules(time_of_day, starts_on), dose_logs(due_at, taken_at, taken_by)')
      .in('family_member_id', memberIds)
      .order('created_at')
      // Newest first, so if the server caps a long history it's the oldest that drops off
      .order('due_at', { referencedTable: 'dose_logs', ascending: false }),
    supabase
      .from('care_contacts')
      .select('id, name, role, phone, care_contact_members(family_member_id)')
      .eq('family_id', familyId)
      .order('name'),
    supabase
      .from('health_notes')
      .select('id, family_member_id, medication_id, text, created_at')
      .in('family_member_id', memberIds)
      .order('created_at', { ascending: false }),
  ])
  if (medications.error) throw medications.error
  if (contacts.error) throw contacts.error
  if (notes.error) throw notes.error

  return {
    medications: medications.data.map(
      (m): Medication => ({
        id: m.id,
        memberId: m.family_member_id,
        name: m.name,
        strength: m.strength,
        form: m.form,
        dose: m.dose ?? undefined,
        route: m.route ?? undefined,
        frequency: m.frequency ?? undefined,
        notes: m.notes ?? undefined,
        asNeeded: m.as_needed,
        label: m.label_directions,
        startDate: m.start_date,
        endDate: m.end_date ?? undefined,
        expirationDate: m.expiration_date ?? undefined,
        supply:
          m.supply_remaining === null ? undefined : { remaining: m.supply_remaining, unit: m.supply_unit ?? '' },
        lastReviewed:
          m.last_reviewed_on && m.last_reviewed_by
            ? { on: m.last_reviewed_on, byMemberId: m.last_reviewed_by }
            : undefined,
      }),
    ),
    schedules: medications.data
      .flatMap((m) =>
        m.dose_schedules.map((s) => ({
          medicationId: m.id,
          time: s.time_of_day.slice(0, 5), // "08:00:00" → "08:00"
          startsOn: s.starts_on,
        })),
      )
      .sort((a, b) => a.time.localeCompare(b.time)),
    logs: medications.data.flatMap((m) =>
      m.dose_logs.map((log) => ({
        medicationId: m.id,
        dueAt: log.due_at,
        takenAt: log.taken_at,
        takenBy: log.taken_by ?? undefined,
      })),
    ),
    careContacts: contacts.data.map((c) => ({
      id: c.id,
      name: c.name,
      role: c.role,
      phone: c.phone,
      memberIds: c.care_contact_members.map((link) => link.family_member_id),
    })),
    healthNotes: notes.data.map((n) => ({
      id: n.id,
      memberId: n.family_member_id,
      medicationId: n.medication_id ?? undefined,
      createdAt: n.created_at,
      text: n.text,
    })),
  }
}

/** The columns the form fills, apart from the person, which can't change later. */
const medicationColumns = (medication: NewMedication) => ({
  name: medication.name,
  strength: medication.strength,
  form: medication.form,
  dose: medication.dose || null,
  route: medication.route || null,
  frequency: medication.frequency || null,
  as_needed: medication.asNeeded,
  label_directions: medication.label,
  notes: medication.notes || null,
  start_date: medication.startDate,
  end_date: medication.endDate ?? null,
  expiration_date: medication.expirationDate ?? null,
})

/** Saves the medication and its daily times. Resolves to the new medication's id. */
export async function addMedication(medication: NewMedication) {
  const { data, error } = await supabase
    .from('medications')
    .insert({ family_member_id: medication.memberId, ...medicationColumns(medication) })
    .select('id')
    .single()
  if (error) throw error

  if (medication.times.length > 0) {
    const schedules = await supabase.from('dose_schedules').insert(
      medication.times.map((time) => ({
        medication_id: data.id,
        time_of_day: time,
        starts_on: medication.startDate,
      })),
    )
    if (schedules.error) {
      // Two requests, so undo the first: a medication without its times would look complete
      await supabase.from('medications').delete().eq('id', data.id)
      throw schedules.error
    }
  }
  return data.id
}

/** The database refuses some changes by quietly changing no rows. */
function expectRow(rows: unknown[]) {
  if (rows.length === 0) throw new Error('Nothing was changed')
}

/** Saves edits and brings the daily times in line. Safe to repeat if it fails partway. */
export async function updateMedication({
  id,
  previousStartDate,
  medication,
}: {
  id: string
  previousStartDate: string
  medication: NewMedication
}) {
  const updated = await supabase.from('medications').update(medicationColumns(medication)).eq('id', id).select('id')
  if (updated.error) throw updated.error
  expectRow(updated.data)

  const current = await supabase.from('dose_schedules').select('id, time_of_day, starts_on').eq('medication_id', id)
  if (current.error) throw current.error
  const { startDate, times } = medication
  const savedTimes = current.data.map((s) => s.time_of_day.slice(0, 5))

  // A newly added time starts today at the earliest, so past days don't gain unlogged doses
  const today = dateKey(new Date())
  const added = times.filter((time) => !savedTimes.includes(time))
  if (added.length > 0) {
    const { error } = await supabase.from('dose_schedules').insert(
      added.map((time) => ({
        medication_id: id,
        time_of_day: time,
        starts_on: startDate > today ? startDate : today,
      })),
    )
    if (error) throw error
  }

  for (const schedule of current.data) {
    if (!times.includes(schedule.time_of_day.slice(0, 5))) {
      const { error } = await supabase.from('dose_schedules').delete().eq('id', schedule.id)
      if (error) throw error
      continue
    }
    // Times that began with the medication follow its start date; later ones only can't precede it
    const startsOn =
      schedule.starts_on === previousStartDate || schedule.starts_on < startDate ? startDate : schedule.starts_on
    if (startsOn !== schedule.starts_on) {
      const { error } = await supabase.from('dose_schedules').update({ starts_on: startsOn }).eq('id', schedule.id)
      if (error) throw error
    }
  }
}

/** Also removes its times and dose history. Health notes stay, no longer linked to it. */
export async function deleteMedication(id: string) {
  const { data, error } = await supabase.from('medications').delete().eq('id', id).select('id')
  if (error) throw error
  expectRow(data)
}

export async function updateSupply({ id, remaining, unit }: { id: string; remaining: number; unit: string }) {
  const { data, error } = await supabase
    .from('medications')
    .update({ supply_remaining: remaining, supply_unit: unit || null })
    .eq('id', id)
    .select('id')
  if (error) throw error
  expectRow(data)
}

/**
 * Changes the recorded supply by 1 (`change` is -1 or 1), not going below 0.
 * Does nothing if no supply is recorded. Resolves to whether it changed it.
 */
async function adjustSupply(medicationId: string, change: -1 | 1) {
  // Only write if the amount is still what we read, so two people can't overwrite each other
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await supabase.from('medications').select('supply_remaining').eq('id', medicationId).single()
    if (current.error) throw current.error
    const remaining = current.data.supply_remaining
    if (remaining === null || remaining + change < 0) return false

    const updated = await supabase
      .from('medications')
      .update({ supply_remaining: remaining + change })
      .eq('id', medicationId)
      .eq('supply_remaining', remaining)
      .select('id')
    if (updated.error) throw updated.error
    if (updated.data.length > 0) return true
  }
  throw new Error('The supply kept changing')
}

/** What logging a dose did, so it can be undone exactly. */
export type DoseTaken = { medicationId: string; logId: string; tookFromSupply: boolean }

/**
 * Logs one dose as taken now and lowers the supply. `dueAt` is a local date-time.
 * Resolves to null when someone else had already logged it.
 */
export async function markDoseTaken(medicationId: string, dueAt: string, takenBy: string): Promise<DoseTaken | null> {
  const log = await supabase
    .from('dose_logs')
    // Sent with its time zone; without one the database would read it as UTC
    .insert({ medication_id: medicationId, due_at: new Date(dueAt).toISOString(), taken_by: takenBy })
    .select('id')
    .single()
  // 23505: someone already logged this dose, and the supply was lowered then
  if (log.error?.code === '23505') return null
  if (log.error) throw log.error

  try {
    const tookFromSupply = await adjustSupply(medicationId, -1)
    return { medicationId, logId: log.data.id, tookFromSupply }
  } catch (error) {
    // Undo the log so trying again does both
    await supabase.from('dose_logs').delete().eq('id', log.data.id)
    throw error
  }
}

/** Reverses markDoseTaken: removes the log and puts back what it took from the supply. */
export async function undoDoseTaken({ medicationId, logId, tookFromSupply }: DoseTaken) {
  const { data, error } = await supabase.from('dose_logs').delete().eq('id', logId).select('id')
  if (error) throw error
  // Already gone, so it was undone before; don't give the supply back twice
  if (data.length > 0 && tookFromSupply) await adjustSupply(medicationId, 1)
}

/** A concern to raise with the care team. Nothing is sent to anyone. */
export async function addHealthNote(note: { memberId: string; medicationId?: string; text: string }) {
  const { error } = await supabase.from('health_notes').insert({
    family_member_id: note.memberId,
    medication_id: note.medicationId ?? null,
    text: note.text,
  })
  if (error) throw error
}

/** Whether `day` ("YYYY-MM-DD") falls between the medication's start and end dates. */
export const isOnList = ({ startDate, endDate }: Medication, day: string) =>
  startDate <= day && (!endDate || day <= endDate)

/** On the medication list today: started, and not past its end date. */
export const isActiveMedication = (medication: Medication) => isOnList(medication, dateKey(new Date()))

/**
 * "Taken 8:05 AM · Logged by Ben", or "Taken late …" after the grace period.
 * `day` is the dose's day; a log made on another day shows its date too.
 * The logger may not be the person the medication is for.
 */
export function takenText(dose: ScheduledDose, members: Member[], day: string) {
  const taken = new Date(dose.takenAt!)
  const time = taken.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const date = taken.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const when = `${dose.late ? 'Taken late' : 'Taken'} ${dateKey(taken) === day ? time : `${date}, ${time}`}`
  if (!dose.takenBy) return when
  const logger = members.find((m) => m.id === dose.takenBy)?.firstName ?? 'a former member'
  return `${when} · Logged by ${logger}`
}

/** A dose not logged this many minutes after its time counts as missed; logged after it, as taken late. */
export const MISSED_AFTER_MINUTES = 30

/** Missed doses from today and this many days before it still ask for attention. */
export const MISSED_LOOKBACK_DAYS = 1

/**
 * The scheduled doses for one day, in time order. A dose is only "taken" when it
 * was logged. One whose time has passed without a log is "due", then "missed" once
 * MISSED_AFTER_MINUTES have gone by. Days before the medication's start date have none.
 */
export function dosesOn({ medications, schedules, logs }: MedicationData, date: Date, now: Date): ScheduledDose[] {
  const day = dateKey(date)
  return schedules.flatMap((schedule): ScheduledDose[] => {
    const medication = medications.find((m) => m.id === schedule.medicationId)
    if (!medication || day < schedule.startsOn || !isOnList(medication, day)) return []

    const dueAt = `${day}T${schedule.time}:00`
    const due = new Date(dueAt).getTime()
    const missedAt = due + MISSED_AFTER_MINUTES * 60_000
    const log = logs.find((l) => l.medicationId === medication.id && new Date(l.dueAt).getTime() === due)
    return [
      {
        id: `${medication.id}-${dueAt}`,
        medicationId: medication.id,
        dueAt,
        status: log ? 'taken' : now.getTime() < due ? 'upcoming' : now.getTime() < missedAt ? 'due' : 'missed',
        takenAt: log?.takenAt,
        takenBy: log?.takenBy,
        late: log ? new Date(log.takenAt).getTime() > missedAt : undefined,
      },
    ]
  })
}

/**
 * Doses from today and the MISSED_LOOKBACK_DAYS before it that are missed or
 * were taken late, oldest first. Screens show the taken-late ones only right
 * after someone marks them, so the person sees "Taken late" in place of the button.
 */
export function missedOrLateDoses(data: MedicationData, now: Date): ScheduledDose[] {
  return Array.from({ length: MISSED_LOOKBACK_DAYS + 1 }, (_, i) =>
    dosesOn(data, new Date(now.getFullYear(), now.getMonth(), now.getDate() - MISSED_LOOKBACK_DAYS + i), now),
  )
    .flat()
    .filter((dose) => dose.status === 'missed' || dose.late)
}

const formatClock = (time: string) =>
  new Date(`2000-01-01T${time}:00`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

/** Scheduled times, e.g. "8:00 AM & 6:00 PM"; empty when there are none. */
export function scheduleTimes(data: Pick<MedicationData, 'schedules'>, medication: Medication) {
  return data.schedules
    .filter((s) => s.medicationId === medication.id)
    .map((s) => formatClock(s.time))
    .join(' & ')
}

/** e.g. "Daily · 8:00 AM", "As needed", or the recorded frequency when there are no times. */
export function scheduleLabel(data: Pick<MedicationData, 'schedules'>, medication: Medication) {
  if (medication.asNeeded) return 'As needed'
  const times = scheduleTimes(data, medication)
  if (times) return `Daily · ${times}`
  return [medication.frequency, 'No set times'].filter(Boolean).join(' · ')
}
