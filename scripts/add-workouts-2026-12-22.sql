-- Weekly workouts added 2026-12-22: nasty-girls, christine, alexander, kutschbach, hollywood.
-- ALREADY APPLIED to Supabase by the weekly automated run on 2026-12-22; kept as a record.
-- Idempotent (upsert on id), so re-running it is harmless. Static source: src/data/heroWods.ts.

insert into workouts (id, name, hero, description, type, time_cap, total_rounds, movements, workout, category, "group", verified)
values ('nasty-girls', 'Nasty Girls', '', 'CrossFit benchmark workout.', 'rounds-for-time', null, 3,
  ARRAY['Air Squat', 'Muscle-Up', 'Hang Power Clean'],
  E'3 Rounds For Time:\n50 Air Squats\n7 Muscle-Ups\n10 Hang Power Cleans (135/95 lb)',
  'benchmark', 'benchmark', false)
on conflict (id) do update set
  name = excluded.name, hero = excluded.hero, description = excluded.description, type = excluded.type,
  time_cap = excluded.time_cap, total_rounds = excluded.total_rounds, movements = excluded.movements,
  workout = excluded.workout, category = excluded.category, "group" = excluded."group", updated_at = now();

insert into workouts (id, name, hero, description, type, time_cap, total_rounds, movements, workout, category, "group", verified)
values ('christine', 'Christine', '', 'CrossFit benchmark workout.', 'rounds-for-time', null, 3,
  ARRAY['Row', 'Deadlift', 'Box Jump'],
  E'3 Rounds For Time:\n500m Row\n12 Deadlifts (bodyweight)\n21 Box Jumps (20 in)',
  'benchmark', 'benchmark', false)
on conflict (id) do update set
  name = excluded.name, hero = excluded.hero, description = excluded.description, type = excluded.type,
  time_cap = excluded.time_cap, total_rounds = excluded.total_rounds, movements = excluded.movements,
  workout = excluded.workout, category = excluded.category, "group" = excluded."group", updated_at = now();

insert into workouts (id, name, hero, description, type, time_cap, total_rounds, movements, workout, category, "group", verified)
values ('alexander', 'Alexander', 'SSG Alexander G. Povilaitis Jr., US Army', 'In honor of Army Staff Sgt. Alexander G. Povilaitis Jr., who died on May 31, 2012, in Zharay, Afghanistan, of wounds sustained from an improvised explosive device while supporting Operation Enduring Freedom.', 'rounds-for-time', null, 5,
  ARRAY['Back Squat', 'Power Clean'],
  E'5 Rounds For Time:\n31 Back Squats (135/95 lb)\n12 Power Cleans (185/125 lb)',
  'army', 'hero', false)
on conflict (id) do update set
  name = excluded.name, hero = excluded.hero, description = excluded.description, type = excluded.type,
  time_cap = excluded.time_cap, total_rounds = excluded.total_rounds, movements = excluded.movements,
  workout = excluded.workout, category = excluded.category, "group" = excluded."group", updated_at = now();

insert into workouts (id, name, hero, description, type, time_cap, total_rounds, movements, workout, category, "group", verified)
values ('kutschbach', 'Kutschbach', 'SSG Patrick Kutschbach, US Army', 'In honor of Army Staff Sgt. Patrick Kutschbach, 25, of the 1st Battalion, 10th Special Forces Group, who died on Nov. 10, 2007, in Bagram, Afghanistan, of injuries sustained when his vehicle was hit by a rocket-propelled grenade and small-arms fire in the Tagab Valley.', 'rounds-for-time', null, 7,
  ARRAY['Back Squat', 'Jerk'],
  E'7 Rounds For Time:\n11 Back Squats (185/125 lb)\n10 Jerks (135/95 lb)',
  'army', 'hero', false)
on conflict (id) do update set
  name = excluded.name, hero = excluded.hero, description = excluded.description, type = excluded.type,
  time_cap = excluded.time_cap, total_rounds = excluded.total_rounds, movements = excluded.movements,
  workout = excluded.workout, category = excluded.category, "group" = excluded."group", updated_at = now();

insert into workouts (id, name, hero, description, type, time_cap, total_rounds, movements, workout, category, "group", verified)
values ('hollywood', 'Hollywood', 'Sgt. Jonathan Hollingsworth, British Army', 'In honor of Sgt. Jonathan Stuart "Hollywood" Hollingsworth, 35, of Rotherham, Yorkshire, D Squadron, 22nd SAS Regiment, British Army, who was killed on Nov. 23, 2006, during a mission in Basra, Iraq.', 'for-time', null, null,
  ARRAY['Run', 'Wall Ball', 'Muscle-Up', 'Power Clean'],
  E'For Time:\n2 km Run\n22 Wall Ball Shots (30/20 lb)\n22 Muscle-Ups\n22 Wall Ball Shots (30/20 lb)\n22 Power Cleans (185/125 lb)\n22 Wall Ball Shots (30/20 lb)\n2 km Run\n\nWall ball targets: 10 ft (men), 9 ft (women).',
  'army', 'hero', false)
on conflict (id) do update set
  name = excluded.name, hero = excluded.hero, description = excluded.description, type = excluded.type,
  time_cap = excluded.time_cap, total_rounds = excluded.total_rounds, movements = excluded.movements,
  workout = excluded.workout, category = excluded.category, "group" = excluded."group", updated_at = now();

