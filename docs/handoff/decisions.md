# Decisions — what was decided, when, and why

*Last updated 2026-12-03.* Newest first within each group. Dates are when the
decision was made or the fix landed, taken from commits, the memory export and
platform mail.

## Deploy and infrastructure

### Editing a result updates only the PR badges it affects — 2026-12-21
`isPR` is stored per result, so correcting one result can make another's badge
wrong. An edit compares the WOD's PRs before and after and changes only the badges
that differ. A full recompute was rejected: stored badges may have been earned
against results since deleted, and would vanish for no visible reason.

Changing a result to Scaled also turns off its leaderboard opt-in, so switching it
back to Rx never re-publishes it silently.

### Git auto-deploy on Vercel stays off — 2026-09-23
`vercel.json` sets `git.deploymentEnabled: false`.

Between 2026-08-27 and 2026-09-21 a Vercel Git integration was connected to the
repo. The next push built the bare repository, which has no `build` script and no
`index.html`, published the repo root, and seized the production domain.
**prforgd.com returned 404 for about two days** until the deploy was rolled back
to the 2026-08-06 build. Who connected the integration was never established — the
audit log was not reachable with the tokens available at the time.

Web therefore ships **only** from `dist/` via the Vercel CLI. Pushing to `main`
deploys nothing.

### Verify a web deploy by the bundle hash, not by a 200 — 2026-09-23
After a Vercel rollback the production alias stays **pinned**, and a later
`--prod` deploy silently gets no alias. During the outage recovery the site
returned 200 with the correct `<title>` while still serving the old bundle. Compare
the live JS bundle hash against the one you just built.

### There is no `build` script in `package.json` — long-standing
Deliberate. It exists to stop any platform from thinking it can build this repo
from source. The web artefact is produced locally by `expo export` and uploaded.

### `post-export.js` is mandatory — long-standing
Vercel will not serve files under a `node_modules` path, so the vector-icon fonts
have to be flattened into `assets/fonts/` and the bundle's references rewritten.
Skip the script and the tab bar icons disappear on web. It also injects the PWA
tags and the safe-area CSS.

### `requireCommit: true` and `autoIncrement: false` on EAS — 2026-06-15
Without `requireCommit`, eas-cli tarred the Windows working copy and uploaded
directories with 000 permissions; EAS workers then failed to extract (Android
`tar: Cannot mkdir: Permission denied`, iOS `EACCES … mkdir '.expo/web'`).
`requireCommit` forces a clean `git archive` upload with correct POSIX
permissions, at the cost of needing a committed tree before every build.
`autoIncrement` was disabled at the same time so versions come from committed
`app.json` deterministically rather than drifting per build.

### `expo-asset` and `expo-font` are direct dependencies — 2026-06-15
`expo-audio@1.1.1` declares `expo-asset: "*"`, so npm pulled newer-SDK copies of
`expo-asset`, `expo-constants` and `expo-font` as duplicates and broke prebuild.
Pinning them as direct SDK-54 deps makes npm dedupe them.

### An hourly uptime check, independent of deploys — 2026-09-23
`.github/workflows/uptime.yml`. Added straight after the two-day outage, because
nothing had noticed the site was down. It asserts a 200 **and** the expected page
title, so a wrong-but-live page fails too.

### CI typecheck is a real gate — 2026-10-12
`npx tsc --noEmit` had been advisory. It now fails the build.

## Data model and sync

### `src/data/*.ts` mirrors Supabase, and the database wins — 2026-08-06
Workouts and movements are fetched from Supabase at runtime, and the fetch
**replaces each collection wholesale**. The TypeScript files in `src/data/` are
only the offline fallback. Adding a workout or movement there without running the
matching `scripts/*.sql` makes it *vanish* for every online user. Guarded since
2026-10-12 by `src/data/__tests__/supabase-drift.test.ts`.

That test **passes silently when Supabase is unreachable** — it logs a warning and
skips. A green local run in a cloud session is therefore not drift clearance; only
CI's run counts.

### Composite primary key on `workout_results` — 2026-06-12
Sync upserted with `onConflict: 'id'`. A local workout id can already exist in the
cloud owned by a different user, which tripped RLS. The table became multi-tenant
with PK `(user_id, id)` and upserts changed to `onConflict: 'user_id,id'`.

### Per-user namespaced local storage, single reconciler — 2026-06-12
Chosen over a lighter patch when Pat asked to "make it bulletproof". AsyncStorage
keys are namespaced `<base>:<userId>` (or `:anon`) via `src/lib/localStore.ts`,
with a one-shot legacy migration on boot and an anon-into-user merge on login.
A single `syncNow()` reconciler in `src/lib/sync.ts` does push+pull+merge with
single-flight and coalescing; every mutation calls a debounced `requestSync()`.
Last-write-wins on `updated_at`; favourites use tombstones.

### A per-key mutex around read-modify-write — 2026-06-17
**The most damaging bug the project has had.** Saving a workout and the sync
reconciler both did unlocked read-modify-write on the whole results array. A sync
would snapshot local state, spend seconds on network I/O, then write its merged
set back — overwriting any workout saved during that window. Workouts silently
vanished and never reached the cloud; at least one logged workout was lost for
good.

Fixed with an async mutex (`withLock`) in `localStore.ts`, a re-read of fresh
local state immediately before the reconciler's final write, and an immediate
single-row upsert on save as defence in depth. `src/lib/__tests__/sync-race.test.ts`
reproduces the race and was verified to go red when the fix is reverted.

### Sync means merge, never replace — long-standing
Union of favourites, results combined by id, equipment last-write-wins. Nothing is
wiped by syncing.

## Leaderboard

### Rank in Postgres, not in the client — 2026-12-03
`getLeaderboard` used to fetch with neither `.order()` nor `.limit()` and rank in
the client. PostgREST caps a response at 1000 rows by default, and with no
`ORDER BY` the rows returned are an *arbitrary* subset — so past 1000 public Rx
rows on one workout the client ranked a random thousand. The genuine fastest times
could be among the dropped rows, making the board **wrong rather than merely
short**, and different between identical requests.

`public.get_leaderboard` (`scripts/create-leaderboard-rank-function.sql`) now does
the dedupe-to-best-per-athlete and the ordering inside Postgres and limits
afterwards, so correctness no longer depends on the row count. Verified against a
local Postgres 16 harness with 1601 public rows on one workout and the genuine
fastest inserted last.

Its score expression **mirrors `score()` in `src/storage/leaderboardStorage.ts`** —
change one and you must change the other.

### The client keeps an ordered fallback read — 2026-12-03
The SQL is applied by hand, and a store build can reach users before it has been
run. So the client still falls back to reading the view directly — but now with an
explicit `ORDER BY` (time ascending, then rounds/reps descending, nulls last, date
and id breaking ties) and an explicit cap. **The ordering is the point**: a clipped
read then still yields correct top ranks instead of an arbitrary subset. Its cap is
on rows, not athletes — one prolific athlete holds many rows.

### The board shows at most 500 athletes, ties break deterministically — 2026-12-03
Both are new. It previously rendered everything that came back, and tie order was
whatever PostgREST happened to return. Ties now break on the earlier date, then
username.

### The leaderboard view is security-definer, and that is intentional — 2026-07-29
`public.leaderboard_entries` is owned by postgres so it can read past the
per-user RLS on the base tables. Supabase's linter flags this; it is deliberate.
The `WHERE` clause is the privacy boundary, and the projection is narrow on
purpose: username, sex, a **computed** age division, the workout, the score, the
date. The exact birth year is never exposed, and neither is email or notes.

A consequence: the view **omits `user_id`**, so a row cannot be attributed to its
owner. That is why moderation and reporting are not buildable without a schema
change — see `open-items.md`.

### Rx only, no Scaled boards — refined 2026-07-29
Originally Rx and Scaled. Pat dropped Scaled. Divisions are Rx × male/female ×
age group. Age brackets: Open 16–34, then 35–39, 40–44, 45–49, 50–54, 55–59, 60+,
computed dynamically from `now()` in the view so they never go stale.

### Honour system, global first — 2026-06-08
No video proof. Flagging and admin moderation were deferred. Built global with
filters; gym and region filters were explicitly left for later. Identity is a
public username set once in the profile, unique on `lower(username)`, and required
before submitting.

## Access and subscriptions

### Lifetime grants use `status = 'active'`, never `'grandfathered'` — 2026-10
`'grandfathered'` is the semantically obvious value and it does **not work**.
`isGrandfathered()` caches its answer in AsyncStorage and returns early on a
cached `'false'`, so anyone who has already opened the app has `false` baked into
their device and never re-checks. A grandfathered grant would be invisible to
exactly the people the promo is for.

`canSaveWorkout()` falls through to `getSubscription()`, which checks
`status === 'active'` and is read fresh from Supabase every time with no cache.
The far-future `current_period_end` (2099-12-31) is also load-bearing — without it
`getSubscription` marks the row `expired`. Nothing in the UI branches on
subscription status, so using `'active'` on a non-Stripe account has no cosmetic
side effect.

### Email OTP instead of a confirmation link — 2026-06-17
Native email-signup confirmation was flaky: the first tap on the link often failed
to redirect and a retry worked. Rather than patch `emailRedirectTo` and the
redirect allowlist, the flow moved to a **6-digit OTP**.

The app **hard-locks to 6 digits** and has no variable-length fallback, so signup
breaks silently if Supabase's Email OTP Length is anything else. That happened once
(2026-07-27) when a migrated project defaulted to 8: the email carried 8 digits,
the input accepted 6, and new users were stuck. Fixed in the dashboard, no code
change. Hardening the app to accept 6–10 digits was offered and **declined**.

### Coupons grant extra free workouts — 2026-06-17
Reusable campaign codes with a cap and an expiry, once per user, via a
`redeem_coupon` RPC. The effective free limit is `FREE_LIMIT (10) + bonus`.
Enforcement is as honour-system as the base tier.

### Account deletion exists because Apple required it — 2026-06-10
iOS build 5 was **rejected** under Guideline 5.1.1(v) for having no account
deletion. `api/delete-account.js` and a DELETE ACCOUNT button were built and
tested against production, and the privacy policy was updated.

## UI and platform

### Bottom safe-area insets are Android-only — 2026-10-07
Only Android edge-to-edge paints the system bar over app content without
reserving room. iOS and web already reserve that space, so adding `insets.bottom`
there double-counts and makes the bars visibly too tall. The first version of the
fix applied it everywhere and had to be confined.

### Modal dismiss controls must survive a short viewport — 2026-10-23
All four modals centred their card in a non-scrolling overlay with no height cap.
When content exceeds the viewport, flexbox splits the overflow top **and** bottom,
clipping the dismiss controls off both ends with nothing to scroll. On phone
landscape web the video modals could not be closed at all.

Each card now caps its height to the viewport and scrolls its body with the
dismiss control pinned outside the scroll. `flexShrink` is set explicitly because
it defaults to `0` in React Native, which would otherwise ignore the cap.
Merged 2026-12-03 as `8758e80`, but **never verified on a device** and not yet
shipped to users — see `status.md`.

### Measure icon offsets, never eyeball them — 2026-08-04
Icon-font glyphs render low and slightly off inside their touch target. Four
successive guesses were about 9× too small. The values were derived by measuring
pixel bounding boxes from a device screenshot and converting to RN points:
chevron `translateX 1, translateY -9`; the header star `translateY -8`. They differ
because the icon sizes and `lineHeight` differ — **measure each icon separately**.

### Buttons must never wrap — 2026-07-30
Timer-screen action buttons were split into two equal-width rows with
`numberOfLines={1}` after RESUME wrapped on narrow screens. Button layout must
account for screen width.

### The landing page is a hard gate — 2026-07-29
Reversing the soft gate shipped two days earlier. Logged-out **web** visitors
always see the marketing page and cannot browse the app; only `/profile`,
`/privacy` and `/help` are reachable. Never shown on native or to signed-in users.
"Logged in" is a sticky state seeded synchronously from the persisted auth token
*and* from an OAuth callback hash, because Google redirects back to the root with
tokens in the hash before `setSession` runs — without that the gate flashed.

Testimonials were built and then **removed** at Pat's request: fake reviews are a
policy risk.

### Never call `supabase.auth.getUser()` in a hot path — 2026-07-29
supabase-js serialises auth operations behind a lock, and `getUser()` makes a
network round-trip *while holding it*. One stalled call queues every
`getSession()` behind it for ~30 seconds. The symptom was a 30-second blank app
after login, plus favourites and gear writes landing in the anon namespace instead
of the account. Use `getSession()` (a local read); reserve `getUser()` for the rare
case the token must be server-validated.

### Platform gotchas that shape the code — long-standing
`FlatList` does not render on web, so lists use `ScrollView` + `.map()`.
`Platform.OS` returns `'web'` in a phone PWA, so mobile detection uses screen
width. `Alert.alert` does nothing on web, so all alerts go through the `Toast`
component.
