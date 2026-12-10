-- CareCapsule demo family: "Morgan family (demo)". Every person and detail is invented.
--
-- Re-runnable: it first deletes the demo family and everything in it, then builds it again
-- with dates relative to now(). Run it in the Supabase SQL editor (or via the Supabase MCP)
-- shortly before a presentation so "today" matches.
--
-- Needs two existing logins: emma.demo@carecapsule.test and leo.demo@carecapsule.test.
-- Auth users are only looked up, never created or changed.
--
-- Dose times are local times in the browser, so set demo_tz below to the time zone of the
-- computer that will show the demo.

do $$
declare
  demo_tz constant text := 'America/Los_Angeles';
  demo_name constant text := 'Morgan family (demo)';
  demo_code constant text := 'DEMO-MORGAN';

  today date := (now() at time zone demo_tz)::date;
  today_start timestamptz := (today::timestamp) at time zone demo_tz;
  yesterday_start timestamptz := ((today - 1)::timestamp) at time zone demo_tz;

  emma_user uuid;
  leo_user uuid;
  fam uuid;
  emma uuid;
  leo uuid;
  dad uuid;
  mum uuid;

  lisinopril uuid;
  metformin uuid;
  atorvastatin uuid;
  vitamin_d uuid;
  iron uuid;
  cetirizine uuid;
  albuterol uuid;

  shah uuid;
  pharmacy uuid;

  -- The one dose earlier today that is left unlogged, so it shows as missed
  missed_med uuid;
  missed_time time;

  dose record;
  d int;
  due timestamptz;
  h bigint;
  bucket int;
  logger uuid;
begin
  select id into emma_user from auth.users where email = 'emma.demo@carecapsule.test';
  select id into leo_user from auth.users where email = 'leo.demo@carecapsule.test';
  if emma_user is null or leo_user is null then
    raise exception 'Create the logins emma.demo@carecapsule.test and leo.demo@carecapsule.test first';
  end if;

  -- 1. Reset: deleting the family cascades to its members, medications, schedules, dose logs,
  --    check-ins, health notes, care contacts and invitations.
  delete from public.families where name = demo_name;
  if exists (select 1 from public.families where invite_code = demo_code) then
    raise exception 'Another family already uses the code %; not touching it', demo_code;
  end if;

  -- 2. Family and members
  insert into public.families (name, invite_code, created_at)
  values (demo_name, demo_code, now() - interval '120 days')
  returning id into fam;

  insert into public.family_members
    (family_id, user_id, first_name, last_name, email, relationship, role, calendar_color, status, requested_at)
  values (fam, emma_user, 'Emma', 'Morgan', 'emma.demo@carecapsule.test', 'Daughter', 'coordinator', 'teal', 'approved',
          now() - interval '120 days')
  returning id into emma;

  insert into public.family_members
    (family_id, user_id, first_name, last_name, email, relationship, role, calendar_color, status, requested_at)
  values (fam, leo_user, 'Leo', 'Morgan', 'leo.demo@carecapsule.test', 'Son', 'member', 'cornflower', 'approved',
          now() - interval '118 days')
  returning id into leo;

  insert into public.family_members
    (family_id, first_name, last_name, relationship, role, calendar_color, status, requested_at)
  values (fam, 'David', 'Morgan', 'Dad', 'member', 'bronze', 'approved', now() - interval '120 days')
  returning id into dad;

  insert into public.family_members
    (family_id, first_name, last_name, relationship, role, calendar_color, status, requested_at)
  values (fam, 'Olivia', 'Morgan', 'Mum', 'member', 'dusk', 'approved', now() - interval '120 days')
  returning id into mum;

  update public.families set created_by = emma where id = fam;

  -- 3. Medications. Supply is set so only Metformin is within a week of running out
  --    (10 tablets at 2 a day = 5 days, so "Refill soon" shows).
  insert into public.medications
    (family_member_id, name, strength, form, dose, route, frequency, as_needed, label_directions, notes,
     start_date, expiration_date, supply_remaining, supply_unit, last_reviewed_on, last_reviewed_by)
  values (dad, 'Lisinopril', '10 mg', 'Tablet', '1 tablet', 'By mouth', 'Once daily', false,
          'Take 1 tablet by mouth once daily in the morning.', 'For blood pressure.',
          today - 400, today + 290, 46, 'tablets', today - 21, emma)
  returning id into lisinopril;

  insert into public.medications
    (family_member_id, name, strength, form, dose, route, frequency, as_needed, label_directions, notes,
     start_date, expiration_date, supply_remaining, supply_unit, last_reviewed_on, last_reviewed_by)
  values (dad, 'Metformin', '500 mg', 'Tablet', '1 tablet', 'By mouth', 'Twice daily', false,
          'Take 1 tablet by mouth twice daily with breakfast and dinner.', 'Take with food.',
          today - 240, today + 210, 10, 'tablets', today - 21, emma)
  returning id into metformin;

  insert into public.medications
    (family_member_id, name, strength, form, dose, route, frequency, as_needed, label_directions, notes,
     start_date, expiration_date, supply_remaining, supply_unit, last_reviewed_on, last_reviewed_by)
  values (dad, 'Atorvastatin', '20 mg', 'Tablet', '1 tablet', 'By mouth', 'Once daily at bedtime', false,
          'Take 1 tablet by mouth at bedtime.', null,
          today - 330, today + 340, 52, 'tablets', today - 45, emma)
  returning id into atorvastatin;

  insert into public.medications
    (family_member_id, name, strength, form, dose, route, frequency, as_needed, label_directions, notes,
     start_date, expiration_date, supply_remaining, supply_unit, last_reviewed_on, last_reviewed_by)
  values (mum, 'Vitamin D3', '25 mcg (1,000 IU)', 'Softgel', '1 softgel', 'By mouth', 'Once daily', false,
          'Take 1 softgel by mouth daily with breakfast.', null,
          today - 180, today + 420, 74, 'softgels', today - 30, leo)
  returning id into vitamin_d;

  insert into public.medications
    (family_member_id, name, strength, form, dose, route, frequency, as_needed, label_directions, notes,
     start_date, expiration_date, supply_remaining, supply_unit, last_reviewed_on, last_reviewed_by)
  values (mum, 'Iron', '65 mg', 'Tablet', '1 tablet', 'By mouth', 'Once daily', false,
          'Take 1 tablet by mouth daily with lunch. Do not take with milk or antacids.', 'Started three weeks ago.',
          today - 21, today + 365, 38, 'tablets', today - 21, emma)
  returning id into iron;

  insert into public.medications
    (family_member_id, name, strength, form, dose, route, frequency, as_needed, label_directions, notes,
     start_date, expiration_date, supply_remaining, supply_unit, last_reviewed_on, last_reviewed_by)
  values (mum, 'Cetirizine', '10 mg', 'Tablet', '1 tablet', 'By mouth', 'Once daily in the evening', false,
          'Take 1 tablet by mouth once daily in the evening. May cause drowsiness.', 'Seasonal allergies.',
          today - 60, today + 250, 24, 'tablets', today - 14, leo)
  returning id into cetirizine;

  insert into public.medications
    (family_member_id, name, strength, form, dose, route, frequency, as_needed, label_directions, notes,
     start_date, expiration_date, supply_remaining, supply_unit, last_reviewed_on, last_reviewed_by)
  values (mum, 'Albuterol inhaler', '90 mcg per puff', 'Inhaler', '2 puffs', 'Inhaled', 'As needed', true,
          'Inhale 2 puffs by mouth every 4 to 6 hours as needed for wheezing or shortness of breath.',
          'Keep one in her handbag.', today - 500, today + 150, 140, 'puffs', today - 60, emma)
  returning id into albuterol;

  -- 4. Daily dose times (as-needed Albuterol has none). Schedules start with the medication.
  insert into public.dose_schedules (medication_id, time_of_day, starts_on)
  select m.id, t.time_of_day, m.start_date
  from (values
      (lisinopril, time '08:00'),
      (metformin, time '08:00'),
      (metformin, time '18:00'),
      (atorvastatin, time '21:00'),
      (vitamin_d, time '09:00'),
      (iron, time '12:00'),
      (cetirizine, time '20:00')
    ) as t(medication_id, time_of_day)
    join public.medications m on m.id = t.medication_id;

  -- 5. Dose history for today and the 30 days before, all relative to now().
  --    Today: every dose more than 30 minutes past is taken on time except one, left unlogged
  --    so it shows as missed: Mum's 12 PM Iron once that has passed, otherwise her 9 AM Vitamin D3.
  if now() > (today + time '12:30') at time zone demo_tz then
    missed_med := iron;
    missed_time := time '12:00';
  elsif now() > (today + time '09:30') at time zone demo_tz then
    missed_med := vitamin_d;
    missed_time := time '09:00';
  end if;

  for dose in
    select s.medication_id, s.time_of_day, s.starts_on, m.name, m.family_member_id
    from public.dose_schedules s join public.medications m on m.id = s.medication_id
    where m.family_member_id in (dad, mum)
  loop
    for d in 0..30 loop
      continue when today - d < dose.starts_on;
      due := ((today - d) + dose.time_of_day) at time zone demo_tz;
      -- Nothing in the future, and nothing still inside its 30-minute window
      continue when due + interval '30 minutes' > now();
      continue when d = 0 and dose.medication_id = missed_med and dose.time_of_day = missed_time;

      -- A fixed pseudo-random number per dose, so every reset gives the same pattern
      h := abs(hashtext(dose.name || ':' || d || ':' || dose.time_of_day::text)::bigint);
      bucket := h % 100;
      -- Today and yesterday stay clean (on time), so "Needs attention" shows just today's miss
      if d <= 1 then
        bucket := 0;
      end if;

      -- About 90% on time, 6% late, 4% missed
      continue when bucket >= 96;

      logger := case (h / 100) % 10
        when 0 then emma when 1 then emma when 2 then emma when 3 then emma
        when 4 then leo when 5 then leo when 6 then leo
        else dose.family_member_id
      end;

      insert into public.dose_logs (medication_id, due_at, taken_at, taken_by)
      values (
        dose.medication_id,
        due,
        least(
          now(),
          case
            when bucket >= 90 then due + make_interval(mins => (40 + (h / 1000) % 100)::int) -- late: 40 to 139 min
            else due + make_interval(mins => ((h / 1000) % 25 - 5)::int)                      -- on time: -5 to +19 min
          end
        ),
        logger
      );
    end loop;
  end loop;

  -- 6. Check-ins from yesterday and today (today's are a little before now, never before midnight)
  insert into public.check_ins (family_member_id, message, sent_at) values
    (emma, 'Dad''s blood pressure reading was 128/80 this morning. Nice and steady.',
       yesterday_start + interval '8 hours 40 minutes'),
    (leo, 'Grabbing Mum''s allergy tablets on my way home from work.',
       yesterday_start + interval '12 hours 15 minutes'),
    (mum, 'Had a lovely nap and feel rested. Thanks for the soup, Emma!',
       yesterday_start + interval '16 hours 30 minutes'),
    (dad, 'Watched the game with Leo. Evening pills taken.',
       yesterday_start + interval '19 hours 50 minutes'),
    (dad, 'Morning pills done. Off for my walk around the park.',
       greatest(today_start + interval '1 minute', now() - interval '3 hours 10 minutes')),
    (emma, 'Called the pharmacy about Dad''s Metformin refill. They''ll text when it''s ready.',
       greatest(today_start + interval '2 minutes', now() - interval '2 hours 20 minutes')),
    (mum, 'All good here. The roses are finally blooming!',
       greatest(today_start + interval '3 minutes', now() - interval '1 hour 5 minutes')),
    (leo, 'Bringing dinner over at 6. Anyone need anything from the shop?',
       greatest(today_start + interval '4 minutes', now() - interval '15 minutes'));

  -- 7. Health notes ("issues to discuss" on the doctor-visit summary)
  insert into public.health_notes (family_member_id, medication_id, text, created_at) values
    (dad, metformin, 'Ask Dr. Shah about the Metformin dose. Sugar readings have been a bit high after dinner.',
       now() - interval '2 days'),
    (dad, lisinopril, 'Felt light-headed standing up quickly twice this week. Mention it at the next visit.',
       now() - interval '5 days'),
    (mum, iron, 'Ask whether the Iron can be taken at the same time as the Vitamin D3.',
       now() - interval '6 days'),
    (mum, null, 'Check whether the Albuterol inhaler needs replacing before winter.',
       now() - interval '12 days');

  -- 8. Care contacts (555 numbers are fictional), linked to Dad and Mum
  insert into public.care_contacts (family_id, name, role, phone)
  values (fam, 'Dr. Priya Shah', 'Primary care', '(555) 014-2290')
  returning id into shah;

  insert into public.care_contacts (family_id, name, role, phone)
  values (fam, 'Maple Street Pharmacy', 'Pharmacy', '(555) 014-7731')
  returning id into pharmacy;

  insert into public.care_contact_members (care_contact_id, family_member_id) values
    (shah, dad), (shah, mum), (pharmacy, dad), (pharmacy, mum);
end
$$;
