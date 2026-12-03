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
- **Leaderboard backlog**, all greenfield:
  - Gym / region filters — `profiles` has no such columns, so this needs a
    migration, a view rewrite, UI capture and a backfill decision.
  - Moderation — no scaffolding, and the view omits `user_id`, so rows cannot be
    attributed to an owner for reporting.
  - `getLeaderboard` sets neither `.order()` nor `.limit()`, so past Supabase's
    1000-row cap it ranks an arbitrary subset and can show wrong rankings rather
    than a short list. Latent until a single WOD passes 1000 public Rx results.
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
