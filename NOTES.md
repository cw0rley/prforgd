# PRForgd — project notes

Running state of the project: what it is, where it stands, what is outstanding, and
the decisions that are easy to undo by accident. Keep it current — see the pull
request rule in `CLAUDE.md`.

## What this is

A CrossFit workout logging app: Hero WODs, timers, round splits, PRs and a public
leaderboard. One Expo / React Native codebase ships to iOS, Android and the web at
prforgd.com. Supabase holds auth, data and the leaderboard view; Stripe handles
subscriptions through the serverless functions in `api/`; EAS builds the native
apps; Vercel serves the web build.

## Where it stands

Version **1.0.7** everywhere — iOS build 33, Android versionCode 19.

- **Web** — live on prforgd.com. The hourly uptime check is green (last pass
  2026-12-03); it asserts both a 200 and the expected page title.
- **iOS** — 1.0.7 approved and live on the App Store, released 2026-10-08. Last
  confirmed 2026-10-23 and not re-verified since. No-auth check:
  `curl "https://itunes.apple.com/lookup?id=6774586516"`
- **Android** — versionCode 19 is built but sits on the Play **internal** track
  only. Held there deliberately so a teammate could confirm an Android
  system-nav-bar overlap fix on a real device.

## What's left

- **Promote Android vc19 to production.** Play Console → Testing → Internal
  testing → the vc19 release → Promote release → Production. Waiting on the
  device confirmation above.
- **PR #1 is open and unmerged** — modal dismiss controls are unreachable in short
  viewports (phone landscape). CI is green; it wants a look on a real phone in
  landscape, particularly the note modal with the keyboard up.
- **Play large-screen / portrait-lock warning.** The tablet case is roughly a day.
  Phone landscape is the expensive half: the timer screen pins a ~250px bottom
  band against ~350px of landscape viewport, which leaves the description a
  sliver. That is a layout rework, not a flag flip.
- **Run `scripts/create-leaderboard-rank-function.sql` in Supabase.** The client
  half of the ranking fix is merged, but the half that actually removes the
  1000-row cap is a hand-applied function. Until it is run the app is on the
  fallback read, which only ranks the top of the board correctly.
  `src/storage/__tests__/leaderboard-live.test.ts` warns on every run until it is
  deployed, and PostgREST may need a schema-cache reload to see it (Settings →
  API). Afterwards, open a real WOD's board once: ordering should be unchanged
  except among results that were previously tied.
- **Leaderboard backlog**, all greenfield:
  - Gym / region filters — `profiles` has no such columns, so this needs a
    migration, a view rewrite, UI capture and a backfill decision.
  - Moderation — no scaffolding, and the view omits `user_id`, so rows cannot be
    attributed to an owner for reporting.
- **Bootleggers promo** (the rugby team get free lifetime access).
  `scripts/grant-lifetime-access.sql` is correct and ready; it needs the real
  email list pasted in. Recipients must sign up first — the grant keys off
  `auth.users`.

## Key decisions

- **Web ships only from `dist/`, via the Vercel CLI.** `npx expo export --platform
  web`, then `node scripts/post-export.js` (not optional — it flattens the
  vector-icon fonts Vercel refuses to serve; skip it and the tab bar icons
  vanish), then deploy `dist/`. Pushing to `main` does **not** deploy the web app.
- **Git auto-deploy is off on purpose** (`git.deploymentEnabled: false` in
  `vercel.json`). A Git-sourced build has no build command and publishes the repo
  root, which has no `index.html` — that took prforgd.com down for two days in
  September 2026.
- **Verify a web deploy by the JS bundle hash**, not by a 200 and the right
  `<title>`. After a rollback the production alias stays pinned and `--prod`
  silently gets no alias; both of those checks passed while the old bundle was
  still being served.
- **`src/data/*.ts` mirrors Supabase** and the runtime fetch replaces each
  collection wholesale, so adding a movement or workout there without running the
  matching `scripts/*.sql` makes it vanish for online users. Guarded by
  `src/data/__tests__/supabase-drift.test.ts`. That test **passes silently when
  Supabase is unreachable**, so a green local run is not drift clearance.
- **The leaderboard ranks in Postgres, not in the client.**
  `public.get_leaderboard` (`scripts/create-leaderboard-rank-function.sql`)
  dedupes to each athlete's best with `distinct on` and orders by a score
  expression that mirrors `score()` in `src/storage/leaderboardStorage.ts` —
  change one and you must change the other. It ranks across every matching row
  before it limits, so correctness no longer depends on the result set staying
  under PostgREST's 1000-row cap. It returns `setof public.leaderboard_entries`,
  so recreating that view with different columns breaks the function until it is
  re-run.
- **The client keeps a fallback read of the view, and its `ORDER BY` is the
  point.** The SQL is applied by hand and a store build can reach users before it
  has been, so `getLeaderboard` falls back to reading the view directly. Without
  an `ORDER BY`, PostgREST returns an *arbitrary* subset past the cap, so the
  fastest times can be among the dropped rows — a wrong board, not a short one,
  and a different one between identical requests. Ordered best-first, a clipped
  read still yields correct top ranks. Its cap is on rows (2000), not athletes:
  one prolific athlete holds many rows.
- **The board shows at most 500 athletes, and ties break deterministically.**
  Both are new with the ranking fix — it used to render everything that came
  back, and tie order was whatever PostgREST happened to return. Ties now break
  on the earlier date, then username.
- **Supabase is not reachable from a cloud session** (the environment's network
  policy denies the project host), so the live leaderboard and drift tests only
  really run in CI or on a real machine. The SQL was verified instead against a
  local Postgres 16 harness: the real view and function scripts, 1601 public rows
  on one WOD, and the ranking compared against an independent reference.
- **Bottom safe-area insets are Android-only.** iOS and web already reserve that
  space; adding `insets.bottom` there double-counts and makes the bars too tall.
- **Lifetime grants use `status = 'active'`, never `'grandfathered'`.**
  `isGrandfathered()` caches `'false'` in AsyncStorage and never re-checks, so a
  grandfathered grant is invisible to anyone who has already opened the app. The
  `'active'` path is read fresh from Supabase every time. The far-future
  `current_period_end` is also load-bearing, or `getSubscription` marks it expired.
- **CI only runs on `main` and on pull requests.** A push to a feature branch
  triggers nothing, so silence on a branch is not a green build.

## Not in git

`.env.local` (Supabase and Stripe keys) and `google-service-account.json`. Both
are backed up encrypted in `G:\My Drive\_Code\_Assets\secrets-*.zip`, and both can
be regenerated from the Supabase, Stripe and Google Cloud dashboards.
