-- Live updates: Realtime sends row changes for these tables to signed-in users.
-- Row Level Security decides who receives inserts and updates.
-- dose_schedules is included because editing a medication changes its times there.
alter publication supabase_realtime add table
  public.family_members,
  public.medications,
  public.dose_schedules,
  public.dose_logs,
  public.check_ins,
  public.health_notes;
