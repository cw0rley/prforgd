# Test plan — what's covered, how to run it, and known bugs

*Last updated 2026-12-03.*

## How to run

```bash
npm install          # node_modules is absent on a fresh checkout
npx tsc --noEmit     # the typecheck gate
npm test             # jest --forceExit
```

`--forceExit` is deliberate: Jest warns that a worker did not exit gracefully,
which is expected here and not a failure.

## What CI runs

`.github/workflows/test.yml` runs the typecheck and the suite:

- on pushes **to `main` only**
- on **all pull requests**
- weekly, on a Monday cron
- on manual dispatch

**A push to a feature branch triggers nothing.** Silence on a branch is not a
green build — only the PR run counts. This has misled at least one session.

`.github/workflows/uptime.yml` checks prforgd.com hourly and asserts both a 200
and the expected page title, so a live-but-wrong page fails too. It is independent
of deploys.

## Coverage

Testing is **targeted rather than broad**. There is no component-rendering
infrastructure — no React Native Testing Library, no snapshot tests, no E2E. What
exists covers the things that have actually gone wrong.

| Suite | What it protects |
| --- | --- |
| `src/lib/__tests__/sync-race.test.ts` | The save/sync read-modify-write race that silently destroyed logged workouts. Verified to go **red** when the fix is reverted. |
| `src/data/__tests__/supabase-drift.test.ts` | That `src/data/*.ts` has not drifted from the Supabase `workouts` / `movements` tables — the failure mode where adding a workout to the TypeScript file without running the SQL makes it vanish for online users. |
| `src/storage/__tests__/leaderboard-rank.test.ts` | The leaderboard ranking and tie-breaking logic. |
| `src/storage/__tests__/leaderboard-live.test.ts` | The leaderboard read end-to-end against the live project; also **warns on every run until `create-leaderboard-rank-function.sql` has been applied**. |
| `src/lib/__tests__/videoModalSize.test.ts` | That the video modal fits a range of real viewports, including phone landscape with browser chrome. |

### The drift test passes when it cannot run

`supabase-drift.test.ts` logs `[drift] Supabase unreachable, skipping drift
checks` and **reports green** when it cannot reach the database. A cloud session
cannot reach Supabase at all, so a green local run there is not drift clearance.
Only CI's run, or a run from Pat's machine, actually exercises it. The same applies
to `leaderboard-live.test.ts`.

This is a deliberate trade — the alternative is a suite that fails offline — but it
means "tests passed" needs qualifying depending on where they ran.

## Manual verification that cannot be automated here

- **Device landscape.** The merged modal fix's whole purpose is layout correctness
  in a short viewport and **none of it has been seen on a device.** The note modal
  with the keyboard raised is the case most worth checking.
- **A real leaderboard board** after the SQL function is applied: ordering should
  be unchanged except among previously tied results.
- **Web deploys**, by comparing the live JS bundle hash — not by a 200 and the
  right title, which both passed during the September outage while the old bundle
  was still serving.
- **Sync on a physical device**, which is how the 2026-06-17 data-loss fix was
  finally confirmed.

## Known bugs and rough edges

### Open

- **Modal dismiss controls unreachable in a short viewport.** Fixed on `main`
  (PR #1, `8758e80`) but **not yet shipped**, so it is still live for users until
  web is deployed and a native build goes out. Worst on phone-landscape web, where
  the video modals cannot be closed at all. `PRModal` and the save-note modal are
  on the core logging path. The fix itself has never run on a device.
- **Leaderboard correctness depends on a hand-applied function.** Until
  `create-leaderboard-rank-function.sql` is run, the app uses the ordered fallback
  read, which guarantees the top of the board but not a full correct ranking past
  PostgREST's cap.
- **Play large-screen / portrait-lock warning**, non-blocking since July 2026.
- **Free-tier enforcement is honour-system.** The limit is checked against the
  local result count, not a server-side ledger. Known and accepted.
- **Signup breaks if Supabase's Email OTP Length is not 6.** The app hard-locks to
  6 digits with no fallback. It has bitten once. Hardening was offered and
  declined, so this remains a live trap on any project migration.

### Fixed, but worth knowing the failure mode

- **Workouts silently vanishing** (2026-06-17) — the save/sync race. The most
  damaging bug the project has had; at least one logged workout was lost
  permanently. Now covered by a regression test.
- **~30-second blank app after login** (2026-07-29) — `getUser()` holding the
  supabase-js auth lock. Also caused favourites and gear writes to land in the
  anon namespace.
- **prforgd.com 404 for two days** (2026-09-21 → 2026-09-23) — a Vercel Git
  integration publishing the repo root. Now prevented by
  `git.deploymentEnabled: false` and watched by the uptime check.
- **Bottom bars too tall on iOS and web** (2026-10-07) — the Android inset fix
  applied on all platforms.
- **Stray "SCALED" label** in log mode (2026-09-23) — a missing `rxBtnSizer`
  style.
- **iOS video lockup** (2026-07-07) — fixed by moving from `WebBrowser` to
  `Linking.openURL`.
- **Flaky native email confirmation** (2026-06-15) — superseded by the OTP flow.
- **EAS build failures from Windows** (2026-06-15) — permissions and a duplicate
  dependency tree; see `decisions.md`.
