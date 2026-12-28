-- Weekly workouts added 2026-12-28: sean, brehm, lyla, ellen, andi.
-- ALREADY APPLIED to Supabase by the weekly automated run on 2026-12-28; kept as a record.
-- Idempotent (upsert on id), so re-running it is harmless. Static source: src/data/heroWods.ts.

insert into workouts (id, name, hero, description, type, time_cap, total_rounds, movements, workout, category, "group", verified)
values ('sean', 'Sean', 'SSG Sean M. Flannery, US Army', 'In honor of Army Staff Sgt. Sean M. Flannery, 29, of Wyomissing, PA, of Company A, 2nd Battalion, 502nd Infantry Regiment, 101st Airborne Division, who was killed by an improvised explosive device on Nov. 22, 2010, in Kandahar province, Afghanistan.', 'rounds-for-time', null, 10,
  ARRAY['Chest-to-Bar Pull-Up', 'Front Squat'],
  E'10 Rounds For Time:\n11 Chest-to-Bar Pull-Ups\n22 Front Squats (75/55 lb)',
  'army', 'hero', false)
on conflict (id) do update set
  name = excluded.name, hero = excluded.hero, description = excluded.description, type = excluded.type,
  time_cap = excluded.time_cap, total_rounds = excluded.total_rounds, movements = excluded.movements,
  workout = excluded.workout, category = excluded.category, "group" = excluded."group", updated_at = now();

insert into workouts (id, name, hero, description, type, time_cap, total_rounds, movements, workout, category, "group", verified)
values ('brehm', 'Brehm', 'Sgt. Dale G. Brehm, US Army', 'In honor of Army Sgt. Dale G. Brehm, 23, of Turlock, CA, assigned to the 2nd Battalion, 75th Ranger Regiment, who died on March 18, 2006, in Ar Ramadi, Iraq.', 'for-time', null, null,
  ARRAY['Rope Climb', 'Back Squat', 'Handstand Push-Up', 'Row'],
  E'For Time:\n10 Rope Climbs (15 ft)\n20 Back Squats (225/155 lb)\n30 Handstand Push-Ups\n40-Calorie Row',
  'army', 'hero', false)
on conflict (id) do update set
  name = excluded.name, hero = excluded.hero, description = excluded.description, type = excluded.type,
  time_cap = excluded.time_cap, total_rounds = excluded.total_rounds, movements = excluded.movements,
  workout = excluded.workout, category = excluded.category, "group" = excluded."group", updated_at = now();

insert into workouts (id, name, hero, description, type, time_cap, total_rounds, movements, workout, category, "group", verified)
values ('lyla', 'Lyla', '', 'CrossFit benchmark workout.', 'for-time', null, null,
  ARRAY['Muscle-Up', 'Clean & Jerk'],
  E'10-9-8-7-6-5-4-3-2-1 reps for time of:\nMuscle-Ups\nClean and Jerks (bodyweight)',
  'benchmark', 'girl', false)
on conflict (id) do update set
  name = excluded.name, hero = excluded.hero, description = excluded.description, type = excluded.type,
  time_cap = excluded.time_cap, total_rounds = excluded.total_rounds, movements = excluded.movements,
  workout = excluded.workout, category = excluded.category, "group" = excluded."group", updated_at = now();

insert into workouts (id, name, hero, description, type, time_cap, total_rounds, movements, workout, category, "group", verified)
values ('ellen', 'Ellen', '', 'CrossFit benchmark workout.', 'rounds-for-time', null, 3,
  ARRAY['Burpee', 'Dumbbell Snatch', 'Dumbbell Thruster'],
  E'3 Rounds For Time:\n20 Burpees\n21 Dumbbell Snatches (50/35 lb, single dumbbell)\n12 Dumbbell Thrusters (50/35 lb, two dumbbells)',
  'benchmark', 'girl', false)
on conflict (id) do update set
  name = excluded.name, hero = excluded.hero, description = excluded.description, type = excluded.type,
  time_cap = excluded.time_cap, total_rounds = excluded.total_rounds, movements = excluded.movements,
  workout = excluded.workout, category = excluded.category, "group" = excluded."group", updated_at = now();

insert into workouts (id, name, hero, description, type, time_cap, total_rounds, movements, workout, category, "group", verified)
values ('andi', 'Andi', '', 'CrossFit benchmark workout.', 'chipper', null, null,
  ARRAY['Hang Power Snatch', 'Push Press', 'Sumo Deadlift High Pull', 'Front Squat'],
  E'For Time:\n100 Hang Power Snatches\n100 Push Presses\n100 Sumo Deadlift High Pulls\n100 Front Squats\n\nAll at 65/45 lb.',
  'benchmark', 'girl', false)
on conflict (id) do update set
  name = excluded.name, hero = excluded.hero, description = excluded.description, type = excluded.type,
  time_cap = excluded.time_cap, total_rounds = excluded.total_rounds, movements = excluded.movements,
  workout = excluded.workout, category = excluded.category, "group" = excluded."group", updated_at = now();

