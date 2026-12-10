-- Nudges: an in-app reminder from one family member to another. Nothing is emailed or texted;
-- the person sees it on Family overview, in Large view and in the bell panel.
create table public.nudges (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  -- Who sent it (kept as null if that person's row is ever deleted)
  from_member_id uuid references public.family_members (id) on delete set null,
  to_member_id uuid not null references public.family_members (id) on delete cascade,
  medication_id uuid references public.medications (id) on delete set null,
  message text not null check (btrim(message) <> '' and char_length(message) <= 280),
  created_at timestamptz not null default now(),
  -- Set by "Got it"
  seen_at timestamptz
);

create index on public.nudges (family_id, created_at desc);
create index on public.nudges (to_member_id) where seen_at is null;
create index on public.nudges (from_member_id);
create index on public.nudges (medication_id);

alter table public.nudges enable row level security;

-- Only approved members of the family read its nudges
create policy "Family members read nudges" on public.nudges
  for select to authenticated
  using (family_id in (select private.my_family_ids()));

-- Sent as yourself, to an approved member of the same family, about one of its medications
create policy "Family members send nudges" on public.nudges
  for insert to authenticated
  with check (
    family_id in (select private.my_family_ids())
    and from_member_id in (select private.my_member_ids())
    and private.member_family(from_member_id) = family_id
    and to_member_id in (select private.my_family_member_ids())
    and private.member_family(to_member_id) = family_id
    and (medication_id is null or private.medication_family(medication_id) = family_id)
    and seen_at is null
  );

-- Any approved member can mark a nudge seen, so a parent without a login can tap
-- "Got it" on a tablet signed in as someone else. Only seen_at can change (see grants).
create policy "Family members mark nudges seen" on public.nudges
  for update to authenticated
  using (family_id in (select private.my_family_ids()))
  with check (family_id in (select private.my_family_ids()));

revoke all on public.nudges from anon, authenticated;
grant select,
  insert (family_id, from_member_id, to_member_id, medication_id, message),
  update (seen_at)
  on public.nudges to authenticated;
grant all on public.nudges to service_role;

-- Live updates for the banner and the bell
alter publication supabase_realtime add table public.nudges;
