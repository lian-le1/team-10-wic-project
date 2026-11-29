-- CareCapsule: initial schema.
-- Shapes follow the types in src/data/placeholder.ts and the forms in src/pages.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  invite_code text not null unique check (invite_code = upper(invite_code)),
  -- A family_members.id (foreign key added below, once that table exists)
  created_by uuid,
  created_at timestamptz not null default now()
);

create table public.family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  -- Null for people without a login, added by a coordinator. Deleting an account
  -- keeps the person and their records.
  user_id uuid references auth.users (id) on delete set null,
  first_name text not null check (btrim(first_name) <> ''),
  last_name text not null default '',
  -- Copied from the account so join requests can show it
  email text,
  relationship text,
  role text not null default 'member' check (role in ('coordinator', 'member')),
  calendar_color text not null default 'teal'
    check (calendar_color in ('teal', 'dusk', 'bronze', 'cornflower')),
  -- Members are never deleted: "removed" hides them and keeps their records.
  -- Declined and cancelled requests become "removed" too.
  status text not null default 'pending' check (status in ('pending', 'approved', 'removed')),
  requested_at timestamptz not null default now(),
  unique (family_id, user_id),
  constraint only_approved_can_coordinate check (status = 'approved' or role = 'member'),
  constraint coordinators_have_a_login check (user_id is not null or role = 'member'),
  constraint requests_have_a_login check (user_id is not null or status <> 'pending')
);

alter table public.families
  add constraint families_created_by_fkey
  foreign key (created_by) references public.family_members (id) on delete set null;

create table public.medications (
  id uuid primary key default gen_random_uuid(),
  family_member_id uuid not null references public.family_members (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  strength text not null default '',
  form text not null default '',
  dose text,
  route text,
  frequency text,
  as_needed boolean not null default false,
  label_directions text not null default '',
  notes text,
  start_date date not null default current_date,
  end_date date,
  expiration_date date,
  supply_remaining numeric check (supply_remaining >= 0),
  supply_unit text,
  last_reviewed_on date,
  last_reviewed_by uuid references public.family_members (id) on delete set null,
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  -- Lets health_notes require that a medication belongs to the same person
  unique (id, family_member_id)
);

create table public.dose_schedules (
  id uuid primary key default gen_random_uuid(),
  medication_id uuid not null references public.medications (id) on delete cascade,
  time_of_day time not null,
  starts_on date not null default current_date,
  unique (medication_id, time_of_day)
);

create table public.dose_logs (
  id uuid primary key default gen_random_uuid(),
  medication_id uuid not null references public.medications (id) on delete cascade,
  due_at timestamptz not null,
  taken_at timestamptz not null default now(),
  taken_by uuid references public.family_members (id) on delete set null,
  unique (medication_id, due_at)
);

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  family_member_id uuid not null references public.family_members (id) on delete cascade,
  message text not null check (btrim(message) <> ''),
  sent_at timestamptz not null default now()
);

create table public.health_notes (
  id uuid primary key default gen_random_uuid(),
  family_member_id uuid not null references public.family_members (id) on delete cascade,
  medication_id uuid,
  text text not null check (btrim(text) <> ''),
  created_at timestamptz not null default now(),
  foreign key (medication_id, family_member_id)
    references public.medications (id, family_member_id)
    on delete set null (medication_id)
);

create table public.care_contacts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  role text not null default '',
  phone text not null default ''
);

create table public.care_contact_members (
  care_contact_id uuid not null references public.care_contacts (id) on delete cascade,
  family_member_id uuid not null references public.family_members (id) on delete cascade,
  primary key (care_contact_id, family_member_id)
);

-- "Send invitation" on Family management. Saving a row does not send email.
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  email text not null check (btrim(email) <> ''),
  role text not null default 'member' check (role in ('coordinator', 'member')),
  invited_by uuid references public.family_members (id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now()
);

create index on public.invitations (family_id);
create index on public.invitations (invited_by);
create index on public.families (created_by);
create index on public.family_members (user_id);
create index on public.medications (family_member_id);
create index on public.medications (last_reviewed_by);
create index on public.dose_logs (taken_by);
create index on public.check_ins (family_member_id, sent_at desc);
create index on public.health_notes (family_member_id);
create index on public.health_notes (medication_id);
create index on public.care_contacts (family_id);
create index on public.care_contact_members (family_member_id);

-- ---------------------------------------------------------------------------
-- Helpers for the security rules.
-- They live in a schema the API does not expose. "security definer" lets them
-- read membership without the family_members rules recursing into themselves.
-- ---------------------------------------------------------------------------

create schema private;
grant usage on schema private to authenticated;

-- Families where the signed-in user is an approved member
create function private.my_family_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select family_id from public.family_members
  where user_id = (select auth.uid()) and status = 'approved';
$$;

-- Families where the signed-in user is a coordinator
create function private.my_coordinator_family_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select family_id from public.family_members
  where user_id = (select auth.uid()) and status = 'approved' and role = 'coordinator';
$$;

-- The signed-in user's own approved member rows (one per family)
create function private.my_member_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.family_members
  where user_id = (select auth.uid()) and status = 'approved';
$$;

-- Every approved member of the signed-in user's families
create function private.my_family_member_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.family_members
  where status = 'approved' and family_id in (select private.my_family_ids());
$$;

create function private.my_medication_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.medications
  where family_member_id in (select private.my_family_member_ids());
$$;

create function private.my_care_contact_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.care_contacts
  where family_id in (select private.my_family_ids());
$$;

-- Used to stop a row in one family pointing at a person in another
create function private.member_family(member_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  -- Any status, so records that mention a removed member can still be edited
  select family_id from public.family_members where id = member_id;
$$;

create function private.medication_family(medication_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select fm.family_id
  from public.medications m
  join public.family_members fm on fm.id = m.family_member_id
  where m.id = medication_id;
$$;

create function private.care_contact_family(contact_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select family_id from public.care_contacts where id = contact_id;
$$;

revoke execute on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

-- Only coordinators change role/status (apart from cancelling or re-sending your
-- own request), and a family always keeps a coordinator.
create function private.guard_family_member_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- An account was deleted: the person stays, without a login
  if old.user_id is not null and new.user_id is null then
    new.role := 'member';
    if new.status = 'pending' then
      new.status := 'removed';
    end if;
  end if;

  if new.status <> 'approved' then
    new.role := 'member';
  end if;

  -- No signed-in user means the dashboard or a server key: leave those alone.
  if (select auth.uid()) is not null then
    if (new.role, new.status) is distinct from (old.role, old.status)
      and old.family_id not in (select private.my_coordinator_family_ids())
      and not coalesce(
        old.user_id = (select auth.uid())
        and new.role = old.role
        and (old.status, new.status) in (('pending', 'removed'), ('removed', 'pending')),
        false
      )
    then
      raise exception 'Only a coordinator can change roles or membership'
        using errcode = '42501';
    end if;

    if old.role = 'coordinator' and old.status = 'approved'
      and (new.role <> 'coordinator' or new.status <> 'approved')
    then
      -- Lock the family so two coordinators can't remove each other at once
      perform 1 from public.families where id = old.family_id for update;
      if not exists (
        select 1 from public.family_members
        where family_id = old.family_id and id <> old.id
          and role = 'coordinator' and status = 'approved'
      ) then
        raise exception 'A family needs at least one coordinator';
      end if;
    end if;
  end if;

  return new;
end;
$$;

revoke execute on function private.guard_family_member_change() from public;

create trigger guard_family_member_change
  before update on public.family_members
  for each row execute function private.guard_family_member_change();

-- ---------------------------------------------------------------------------
-- Functions the app calls. These are the only way to create a family or ask to
-- join one with an account: the only direct insert is a member without a login.
-- ---------------------------------------------------------------------------

-- Join screen, "Create a family": makes the family and its first coordinator.
create function public.create_family(family_name text, full_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  account_email text;
  clean_name text := btrim(full_name);
  code_prefix text;
  new_family_id uuid;
  new_member_id uuid;
begin
  select email into account_email from auth.users where id = (select auth.uid());
  if account_email is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;

  -- e.g. MORGAN-9F2C41AB. The random part keeps codes from being guessed.
  code_prefix := coalesce(
    nullif(left(regexp_replace(upper(split_part(btrim(family_name), ' ', 1)), '[^A-Z0-9]', '', 'g'), 12), ''),
    'FAMILY'
  );

  insert into public.families (name, invite_code)
  values (
    btrim(family_name),
    code_prefix || '-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 8))
  )
  returning id into new_family_id;

  insert into public.family_members
    (family_id, user_id, first_name, last_name, email, role, status)
  values (
    new_family_id,
    (select auth.uid()),
    split_part(clean_name, ' ', 1),
    btrim(substr(clean_name, length(split_part(clean_name, ' ', 1)) + 1)),
    account_email,
    'coordinator',
    'approved'
  )
  returning id into new_member_id;

  update public.families set created_by = new_member_id where id = new_family_id;

  return new_family_id;
end;
$$;

-- Join screen, "Join a family": adds (or reopens) a pending row. Returns its status.
create function public.request_to_join(code text, full_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  account_email text;
  clean_name text := btrim(full_name);
  target_family_id uuid;
  current_status text;
begin
  select email into account_email from auth.users where id = (select auth.uid());
  if account_email is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;

  select id into target_family_id from public.families where invite_code = upper(btrim(code));
  if target_family_id is null then
    raise exception 'No family has that code';
  end if;

  insert into public.family_members
    (family_id, user_id, first_name, last_name, email, calendar_color)
  values (
    target_family_id,
    (select auth.uid()),
    split_part(clean_name, ' ', 1),
    btrim(substr(clean_name, length(split_part(clean_name, ' ', 1)) + 1)),
    account_email,
    (array['teal', 'dusk', 'bronze', 'cornflower'])[
      1 + (select count(*) from public.family_members where family_id = target_family_id) % 4
    ]
  )
  on conflict (family_id, user_id) do nothing;

  -- Someone removed or declined earlier can ask again
  update public.family_members
  set status = 'pending', requested_at = now(), email = account_email
  where family_id = target_family_id and user_id = (select auth.uid()) and status = 'removed';

  select status into current_status from public.family_members
  where family_id = target_family_id and user_id = (select auth.uid());

  return current_status;
end;
$$;

-- Join screen preview ("Morgan family · Coordinator: Emma Morgan").
-- Callable before sign-in; reveals only these two names, and only for an exact code.
create function public.find_family_by_code(code text)
returns table (family_name text, coordinator_name text)
language sql stable security definer set search_path = '' as $$
  select f.name, btrim(fm.first_name || ' ' || fm.last_name)
  from public.families f
  join public.family_members fm
    on fm.family_id = f.id and fm.role = 'coordinator' and fm.status = 'approved'
  where f.invite_code = upper(btrim(code))
  order by (fm.id = f.created_by) desc nulls last, fm.requested_at
  limit 1;
$$;

revoke execute on function public.create_family(text, text) from public, anon;
revoke execute on function public.request_to_join(text, text) from public, anon;
revoke execute on function public.find_family_by_code(text) from public;
grant execute on function public.create_family(text, text) to authenticated;
grant execute on function public.request_to_join(text, text) to authenticated;
grant execute on function public.find_family_by_code(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Table privileges: nothing for signed-out visitors. Signed-in users get only
-- the operations below, and cannot move a row to another person or family.
-- ---------------------------------------------------------------------------

revoke all on
  public.families, public.family_members, public.medications, public.dose_schedules,
  public.dose_logs, public.check_ins, public.health_notes, public.care_contacts,
  public.care_contact_members, public.invitations
from anon, authenticated;

grant select, update (name) on public.families to authenticated;
-- No delete: members are marked "removed" instead
grant select,
  insert (family_id, first_name, last_name, relationship, calendar_color, status),
  update (first_name, last_name, relationship, calendar_color, role, status)
  on public.family_members to authenticated;
grant select, insert (family_id, email, role, invited_by), update (status)
  on public.invitations to authenticated;
grant select, insert, delete,
  update (name, strength, form, dose, route, frequency, as_needed, label_directions, notes,
    start_date, end_date, expiration_date, supply_remaining, supply_unit,
    last_reviewed_on, last_reviewed_by)
  on public.medications to authenticated;
grant select, insert, delete, update (time_of_day, starts_on)
  on public.dose_schedules to authenticated;
grant select, insert, delete, update (taken_at, taken_by)
  on public.dose_logs to authenticated;
grant select, insert, delete, update (message) on public.check_ins to authenticated;
grant select, insert, delete, update (medication_id, text)
  on public.health_notes to authenticated;
grant select, insert, delete, update (name, role, phone)
  on public.care_contacts to authenticated;
grant select, insert, delete on public.care_contact_members to authenticated;

grant all on
  public.families, public.family_members, public.medications, public.dose_schedules,
  public.dose_logs, public.check_ins, public.health_notes, public.care_contacts,
  public.care_contact_members, public.invitations
to service_role;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.medications enable row level security;
alter table public.dose_schedules enable row level security;
alter table public.dose_logs enable row level security;
alter table public.check_ins enable row level security;
alter table public.health_notes enable row level security;
alter table public.care_contacts enable row level security;
alter table public.care_contact_members enable row level security;
alter table public.invitations enable row level security;

-- families
create policy "Members read their family" on public.families
  for select to authenticated
  using (id in (select private.my_family_ids()));

create policy "Coordinators rename their family" on public.families
  for update to authenticated
  using (id in (select private.my_coordinator_family_ids()))
  with check (id in (select private.my_coordinator_family_ids()));

-- family_members
create policy "Members read their family's approved members" on public.family_members
  for select to authenticated
  using (status = 'approved' and family_id in (select private.my_family_ids()));

-- Includes pending requests (with email addresses) and removed people
create policy "Coordinators read everyone in their family" on public.family_members
  for select to authenticated
  using (family_id in (select private.my_coordinator_family_ids()));

create policy "Users read their own membership or request" on public.family_members
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Coordinators add members without a login" on public.family_members
  for insert to authenticated
  with check (
    family_id in (select private.my_coordinator_family_ids())
    and user_id is null and role = 'member' and status = 'approved'
  );

-- Approve, decline, remove and restore are all updates of status
create policy "Coordinators update members" on public.family_members
  for update to authenticated
  using (family_id in (select private.my_coordinator_family_ids()))
  with check (family_id in (select private.my_coordinator_family_ids()));

create policy "Members update their own profile" on public.family_members
  for update to authenticated
  using (id in (select private.my_member_ids()))
  with check (id in (select private.my_member_ids()));

create policy "Users cancel their own pending request" on public.family_members
  for update to authenticated
  using (user_id = (select auth.uid()) and status = 'pending')
  with check (user_id = (select auth.uid()) and status = 'removed');

-- medications
create policy "Family members manage medications" on public.medications
  for all to authenticated
  using (family_member_id in (select private.my_family_member_ids()))
  with check (
    family_member_id in (select private.my_family_member_ids())
    and (
      last_reviewed_by is null
      or private.member_family(last_reviewed_by) = private.member_family(family_member_id)
    )
  );

-- dose_schedules
create policy "Family members manage dose schedules" on public.dose_schedules
  for all to authenticated
  using (medication_id in (select private.my_medication_ids()))
  with check (medication_id in (select private.my_medication_ids()));

-- dose_logs
create policy "Family members manage dose logs" on public.dose_logs
  for all to authenticated
  using (medication_id in (select private.my_medication_ids()))
  with check (
    medication_id in (select private.my_medication_ids())
    and (taken_by is null or private.member_family(taken_by) = private.medication_family(medication_id))
  );

-- check_ins: the whole family reads them, but you can only send your own
create policy "Family members read check-ins" on public.check_ins
  for select to authenticated
  using (family_member_id in (select private.my_family_member_ids()));

create policy "Members send their own check-ins" on public.check_ins
  for insert to authenticated
  with check (family_member_id in (select private.my_member_ids()));

create policy "Members edit their own check-ins" on public.check_ins
  for update to authenticated
  using (family_member_id in (select private.my_member_ids()))
  with check (family_member_id in (select private.my_member_ids()));

create policy "Members delete their own check-ins" on public.check_ins
  for delete to authenticated
  using (family_member_id in (select private.my_member_ids()));

-- health_notes
create policy "Family members manage health notes" on public.health_notes
  for all to authenticated
  using (family_member_id in (select private.my_family_member_ids()))
  with check (family_member_id in (select private.my_family_member_ids()));

-- care_contacts
create policy "Family members manage care contacts" on public.care_contacts
  for all to authenticated
  using (family_id in (select private.my_family_ids()))
  with check (family_id in (select private.my_family_ids()));

-- care_contact_members
create policy "Family members manage contact links" on public.care_contact_members
  for all to authenticated
  using (
    care_contact_id in (select private.my_care_contact_ids())
    and family_member_id in (select private.my_family_member_ids())
  )
  with check (
    care_contact_id in (select private.my_care_contact_ids())
    and family_member_id in (select private.my_family_member_ids())
    and private.member_family(family_member_id) = private.care_contact_family(care_contact_id)
  );

-- invitations
create policy "Coordinators see invitations" on public.invitations
  for select to authenticated
  using (family_id in (select private.my_coordinator_family_ids()));

create policy "Coordinators create invitations" on public.invitations
  for insert to authenticated
  with check (
    family_id in (select private.my_coordinator_family_ids())
    and invited_by in (select private.my_member_ids())
    and private.member_family(invited_by) = family_id
  );

create policy "Coordinators update invitation status" on public.invitations
  for update to authenticated
  using (family_id in (select private.my_coordinator_family_ids()))
  with check (family_id in (select private.my_coordinator_family_ids()));
