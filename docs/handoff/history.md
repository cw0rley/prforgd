# History — timeline

*Last updated 2026-12-28.* Newest first. Assembled from commit history, the
2026-09-21 memory export, GitHub pull requests and platform mail. Visible git
history is shallow (52 commits, oldest `2026-06-15`), so anything earlier comes
from the memory export rather than from commits.

## 2026-12

**2026-12-28 — handoff for a new Claude account.** Notes brought up to date and
scheduled-task prompts saved in `docs/scheduled-tasks.md`. PR #8 merged the same day.

**2026-12-22 — weekly workouts automated.** PR #7 was the first run.

**2026-12-21 — logged results became editable.** PR #6 merged (`aaff04b`).

**2026-12-03 — leaderboard ranking moved into Postgres.** PR #3 merged
(`11a3a7d`). `getLeaderboard` had neither `.order()` nor `.limit()` and ranked in
the client, so past PostgREST's 1000-row cap it ranked an arbitrary subset and
could show a *wrong* board. Adds `public.get_leaderboard`, an explicitly ordered
and capped fallback read, a 500-athlete cap and deterministic tie-breaking, plus
456 lines of tests. Verified against a local Postgres 16 harness with 1601 rows on
one workout. One CI run failed mid-PR (`2d6489d`) and was fixed before merge. The
SQL still has to be applied by hand.

**2026-12-03 — the modal fix finally merged.** PR #1 merged (`8758e80`) after six
weeks open. Re-verified against current `main` first — typecheck clean, 5 suites
and 38 tests passing — because its own CI run was six weeks old and against a base
three merges behind. Still never run on a device, and not yet shipped.

**2026-12-03 — the handoff was written.** PR #4 merged (`365079e`), splitting the
project state into seven files under `docs/handoff/`. Writing it surfaced two
things no repo doc held: the Google Play trader-status deadline of 2027-02-01, and
a pending transfer of the PRForgd Play listing to another developer account.

**2026-12-03 — `NOTES.md` added and made mandatory.** PR #2 merged (`f70bcdc`),
with a `CLAUDE.md` rule that every pull request must update it.

## 2026-11

**2026-11-18 — the PRForgd Play transfer to `Matchday LLC` completed**, per Google
support. The email doesn't name the app; it is matched by timing.

**2026-11-13 — PRForgd requested for transfer to `Matchday LLC` on Google Play.**
From the `PTC Apps` developer account. Completed 2026-11-18.

**2026-11-06 — a different app transfer completed.** Matchday 23, not PRForgd,
moved to `Matchday LLC`. Recorded here only because it is easy to mistake for the
PRForgd transfer.

**2026-11-04 — Google Play trader-status requirement announced.** Declaration due
**2027-02-01**; the stated consequence of missing it is losing the ability to
submit updates and having the developer profile and all apps removed from Play
globally.

**Early 2026-11 — two Google Play developer-support cases opened**
(`8-1359000042279`, `6-0676000041131`). Both were app transfers, now complete.

## 2026-10

**2026-10-30 — Supabase stopped auto-granting Data API access** to newly created
objects in the `public` schema. Existing objects unaffected; anything new needs an
explicit `grant`.

**2026-10-23 — modal-reachability work; PR #1 opened, merged six weeks later.** A session
found that all four modals clipped their dismiss controls off both ends of a short
viewport, making the video modals impossible to close on phone-landscape web.
Fixed across all four with tests, then sat open for six weeks pending a device
check that never happened. Merged 2026-12-03 as `8758e80` without it.

**2026-10-12 — the drift guard and a real typecheck gate.** `42f4cc2` added
`supabase-drift.test.ts`; `dc5aa90` made `npx tsc --noEmit` fail CI rather than
warn.

**2026-10-08 — iOS 1.0.7 reported released.** Recorded in a handoff, **not
corroborated**: no App Store mail about PRForgd exists after 2026-09-20.

**2026-10-07 — Android system-bar fix and the 1.0.7 version bump.** `29a46f9`
fixed the overlap and added a leaderboard toggle to WOD history; `a461219` bumped
to iOS build 32 / versionCode 19; `1d76d20` and `fc2cd30` then **confined the
bottom-inset fix to Android** after it made the bars too tall on iOS and web, and
moved iOS to build 33.

## 2026-09

**2026-09-23 — the outage was fixed and guarded.** `417624d` disabled Vercel git
auto-deploy (`git.deploymentEnabled: false`), fixed the `rxBtnSizer` stray-label
bug and documented the web deploy; `10bbb01` added the hourly uptime check.

**2026-09-21 → 2026-09-23 — prforgd.com returned 404 for about two days.** A
Vercel Git integration connected sometime after 2026-08-27 built the bare repo,
which has no build script and no `index.html`, published the repo root and seized
the production domain. Recovered by rolling back to the 2026-08-06 deploy. Who
connected the integration was never established.

**2026-09-21 — the memory export was committed** (`40a09b2`), consolidating the
per-project memory files into `MEMORY-TRANSFER.md`.

## 2026-08

**2026-08-26 → 2026-08-27 — 1.0.7 groundwork.** Version bumped 1.0.6 → 1.0.7 with
iOS build 30 (`ea14482`); a save-time optional-note modal added (`9f5d9b7`), then
kept above the keyboard with `KeyboardAvoidingView` (`64f1f6b`, builds 30 → 31,
versionCode 17 → 18); a Cluster movement added (`b58dcfc`); an internal Android
submit profile added (`059be48`); and `CLAUDE.md` written (`f56dfeb`).

**2026-08-06 — 1.0.6 fully submitted across all three surfaces.** Web live on
prforgd.com, iOS build 29 submitted for review, Android versionCode 16
auto-submitted to the Play production track.

**2026-08-04 → 2026-08-05 — measured icon centring.** Timer button wrapping fixed,
log search added, and the back-arrow chevron and header star centred using values
*measured* from a screenshot after four eyeballed guesses came out ~9× too small
(`5fa9b13`, `f5fb676`, `62853bc`). Joshua H. Reeves' dumbbell snatch weight
corrected in the database, with the static fallback and SQL committed (`aca3136`).

## 2026-07

**2026-07-29 → 2026-07-30 — the biggest feature session.** The **leaderboard
shipped feature-complete** (Rx only) across four phases in a day: `profiles` with
unique usernames, `workout_results.is_public`, the security-definer
`leaderboard_entries` view, and the leaderboard screen. Also shipped:
share-a-result, WOD-level synced favourites, per-user synced filter preferences,
and a fix for the blank user manual. The landing page was changed from a soft gate
to a **hard gate**, and a **critical `getUser()` auth-lock hang** was found and
fixed the same day it was introduced. Scaled boards were dropped and the age
brackets were set. 1.0.6 went to TestFlight; Android was not rebuilt, leaving
`app.json` at 1.0.6 with versionCode still 15.

**2026-07-27 — marketing landing page shipped**, initially as a soft gate, plus the
brand wordmark (`13ba730`). **A signup outage was fixed the same day**: the new
Supabase project had Email OTP Length 8 while the app hard-locks to 6, so new users
were stuck at the verify step.

**2026-07-16 — 1.0.5 shipped and approved.** iOS build 23 and Android versionCode
15; Apple confirmed the submission eligible for distribution that evening.
`a445c47`, `a68701a`, `79ed1e1`.

**2026-07-09 — RX toggle and navigation polish**, builds 17 → 21 across several
commits, with the RX toggle redesigned to colour-only and moved to a fixed bottom
bar.

**2026-07-07 — iOS video lockup fixed** by replacing `WebBrowser` with
`Linking.openURL` (`183341f`), and 1.0.4 resubmitted (`518557f`).

## 2026-06

**2026-06-28 — PR celebration modal added** and the Favs/My Gear filter state
persisted (`fad473c`).

**2026-06-23 → 2026-06-24 — Android production access granted** and versionCode 9
(1.0.3) confirmed in review. Two lessons recorded: when promoting, "Add from
library" the existing versionCode instead of rebuilding; and the Publishing-overview
banner does not auto-refresh, so trust Submission activity instead.

**2026-06-17 — the data-loss fix, and coupons + email OTP.** A recurring,
intermittent bug where a just-logged workout vanished and never reached the cloud
was root-caused to an unlocked read-modify-write race between save and sync, and
fixed with a per-key mutex plus a re-read before the final write (`4f86170`,
`fd2c1fe`). A Jest regression test was added and verified to go red without the
fix. At least one logged workout was lost permanently. The same day, email
confirmation moved to a 6-digit OTP and coupon codes shipped.

**2026-06-15 — build 8 approved; the sync rewrite began.** iOS build 8 (1.0.1) went
live, unblocking the deferred work, which Pat expanded into a full sync rewrite
("make it bulletproof") with per-user namespaced storage and a single reconciler.
EAS build failures from Windows were root-caused to upload permissions and a
duplicate dependency tree. The Play service-account key was set up, making Android
auto-submit work. An AMRAP countdown with a 3-2-1-GO lead-in and sounds was added.
Pat's son found the flaky native email-confirmation bug on a real phone.

**2026-06-10 — rejection, then recovery.** iOS build 5 was **rejected** under
Guideline 5.1.1(v) for having no account deletion. Account deletion was built and
tested against production the same day, the privacy policy was updated, and build 8
was submitted that evening — then verified on a physical device overnight, which
required adding `prforgd://auth/callback` to Supabase's redirect URLs. The web
login was also redesigned as a centred card.

**Before 2026-06-10 — the paywall era.** The Stripe paywall and webhook were built
and tested end-to-end, grandfathering was added for users already over the free
limit, soft-delete shipped, and SQL was consolidated into `scripts/`. This predates
the visible git history.

## Earlier

The project was originally `hero-wod-tracker` and lived at
`C:\Users\pat\Documents\Claude\Projects\Workout`. Claude Code sessions from before
2026-08 are still filed under that old path. Details are in `MEMORY-TRANSFER.md`.
