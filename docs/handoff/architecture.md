# Architecture — stack, hosting, data, deploys, review

*Last updated 2026-12-03.*

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Expo SDK 54, React Native 0.81.5, React 19.1.0 |
| Routing | `expo-router`, file-based, six bottom tabs |
| Language | TypeScript (`npx tsc --noEmit` is the gate) |
| Tests | Jest via `ts-jest`; `npm test` runs `jest --forceExit` |
| Backend | Supabase (Postgres, auth, RLS) |
| Payments | Stripe Payment Links + a webhook |
| Transactional email | Resend |
| Web host | Vercel |
| Native builds | EAS (Expo Application Services) |
| Icons | `@expo/vector-icons` (Ionicons) |

`package.json` carries **no `build` script, on purpose** — see "Web deploy".

`expo-asset` and `expo-font` are pinned as direct dependencies at SDK-54
versions. They are not used directly; they are there to stop `expo-audio`'s
loose peer range pulling in newer-SDK duplicates that break prebuild.

## Repository layout

```
app/            expo-router screens: (tabs), log, wod, leaderboard,
                paywall, export, help, privacy
src/
  components/   shared UI (Toast, PRModal, LandingGate, AthleteProfile, …)
  data/         workout + movement definitions (MIRROR of Supabase — see decisions)
  hooks/
  lib/          supabase client, auth, sync, localStore, subscription, share
  storage/      per-user local persistence + leaderboard reads
  theme.ts      dark theme, background #001228
api/            Vercel serverless, plain JS not TS: stripe-webhook,
                welcome-email, delete-account
scripts/        Supabase SQL + one-off node scripts
docs/           developer and release docs, including this handoff
brand-kit/      logos, wordmarks, favicons
```

Only `prforgd/` is in git. On Pat's machine the repo sits inside a larger
workspace that also holds `cut-paste/`, `docs/`, `img/`, `videos/` and
`.claude-app/`. **Those folders are not in the repo and do not exist in a cloud
session** — a cloud session cannot follow the convention of writing
copy-paste text into `cut-paste/*.txt`, and should say so rather than inventing a
substitute.

## Environments

There is **no staging environment**. There is production, and there is whatever
is running on Pat's laptop. A change is verified locally, then shipped.

- **Web production** — prforgd.com (and www). Vercel project `prforgd`, under
  the `pat-9343s-projects` scope.
- **Supabase** — project ref `boyjkzbouqqvhnggcgun`. An older project
  (`uqtlqprxepcpajvrxies`) was migrated away from; references to it in old notes
  are stale. Notes on the migration: `docs/supabase-migration.md`.
- **Native** — builds run on EAS servers, not locally.

### Cloud-session limits

A cloud Claude Code session is materially more constrained than Pat's laptop, and
should say so rather than working around it silently:

- The **egress proxy denies prforgd.com, itunes.apple.com and the Supabase project
  host.** Live web state, App Store state and the database are all unreachable.
  GitHub REST works; GitHub GraphQL does not, so `gh pr create` fails and PRs must
  be opened with `gh api --method POST repos/{owner}/{repo}/pulls`.
- `.env.local` and `google-service-account.json` are gitignored and absent, so
  `eas submit` for Android cannot run.
- EAS and Vercel CLIs are not authenticated, so neither builds nor web deploys can
  be kicked off.
- `node_modules` is absent on a fresh container; `npm install` first.

## Database

Postgres on Supabase. **There is no migration runner.** Schema changes are `.sql`
files in `scripts/`, applied by hand in the Supabase SQL Editor. Some files are
one-off data fixes rather than schema — read before running.

Core tables: `workout_results`, `profiles`, `subscriptions`, `favorites`,
`user_equipment`, `user_preferences`, `coupons` / `coupon_redemptions`, `workouts`
and `movements`.

Notable shapes:

- `workout_results` has a **composite primary key `(user_id, id)`**. Local ids can
  collide across users, and a plain `id` PK caused RLS failures on sync. Upserts
  must use `onConflict: 'user_id,id'`.
- `workout_results.updated_at` drives last-write-wins sync; `deleted_at` is a
  soft-delete tombstone; `is_public` opts a row onto the leaderboard.
- `public.leaderboard_entries` is a **security-definer view** owned by postgres so
  it reads past per-user RLS. Its `WHERE` clause is the privacy boundary:
  `is_public = true and deleted_at is null and rx = true`. It exposes only
  username, sex, a *computed* age division (never the birth year), the workout,
  the score and the date.
- `public.get_leaderboard` is a function that does the ranking in SQL. It returns
  `setof public.leaderboard_entries`, so recreating that view with different
  columns breaks the function until it is re-run.

Since **2026-10-30** Supabase no longer auto-grants Data API access to newly
created objects in `public`. Anything new needs an explicit `grant` in the same
script, or PostgREST returns "permission denied". Existing objects are unaffected.
Both leaderboard scripts already carry their grants.

## Hosting and deploy

### Web — the one path that works

Vercel serves **the contents of `dist/`**, uploaded by the CLI. It does not build
from source.

```bash
rm -rf dist
npx expo export --platform web
node scripts/post-export.js        # NOT optional
cp public/manifest.json public/icon-192.png public/icon-512.png public/favicon.ico dist/
cp vercel.json dist/
cp -r api dist/
rm -rf dist/.vercel
vercel link --cwd dist/ --yes --project prforgd
vercel deploy dist/ --prod --yes
```

`scripts/post-export.js` injects the PWA meta tags and safe-area CSS, adds
`viewport-fit=cover`, and **flattens the vector-icon fonts out of their
`node_modules` path** (Vercel refuses to serve those) while rewriting the bundle's
font references. Skip it and the tab bar icons vanish on web.

`dist/vercel.json` is maintained separately from the repo-root one — keep the
`rewrites` blocks in sync.

**Pushing to `main` does not deploy the web app.** Git auto-deploy is off on
purpose; see `decisions.md`.

**Verify a deploy by the JS bundle hash**, not by a 200 and the right `<title>`.
See `decisions.md` for why.

### Native

```bash
# tree must be committed first — eas.json sets requireCommit: true
eas build --profile production --platform all
eas submit --profile production      # or --profile internal for the Play internal track
```

`eas.json` disables `autoIncrement` on the production profile, so build numbers
come from committed `app.json` deterministically. Bump `version` and
`ios.buildNumber` / `android.versionCode` by hand.

iOS submission goes to App Store Connect app `6774586516` under Apple team
`N27NV97893`. Android submission uses a Google Cloud service-account key at
`./google-service-account.json` (gitignored). **EAS Submit is free; only
`eas build` costs credits.**

## How work gets reviewed and merged

One developer, so "review" means CI plus Pat reading the diff.

- **Branch**, don't commit to `main` directly. Recent work uses short prefixes
  (`fix/`, `docs/`).
- **Open a pull request.** Every PR must update `NOTES.md` — the rule is in
  `CLAUDE.md`.
- **CI** is `.github/workflows/test.yml`: `npx tsc --noEmit` plus `npm test`. It
  runs on pushes **to `main` only**, on **all pull requests**, weekly on a Monday
  cron, and on manual dispatch. A push to a feature branch triggers nothing, so
  silence on a branch is not a green build — only the PR run counts.
- **Merge** once checks pass. Squash merge is what the recent PRs used.
- `.github/workflows/uptime.yml` checks prforgd.com hourly, independently of any
  deploy, and asserts both a 200 and the expected page title.

CI is also the only place the Supabase-dependent tests genuinely run, because the
database is unreachable from a cloud session and those tests skip rather than fail
when it is.

## Secrets — where they are, and what not to do

**Nothing secret is in this repo or in these notes.**

- `.env.local` — Supabase and Stripe keys. Gitignored.
- `google-service-account.json` — Play submit key. Gitignored, repo root.
- Apple Sign In uses a `.p8` private key; its JWT secret **expires every six
  months** and is regenerated with `scripts/generate-apple-secret.js`. Config
  identifiers are recorded in `MEMORY-TRANSFER.md`.

Both files are backed up encrypted in Pat's Google Drive
(`_Code\_Assets\secrets-*.zip`) and can otherwise be regenerated from the
Supabase, Stripe and Google Cloud dashboards. Never commit them, never paste a key
into a doc, and in a cloud session ask for a credential through the proper
mechanism rather than requesting it in chat.
