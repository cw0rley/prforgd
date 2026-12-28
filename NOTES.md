# PRForgd — project notes

The full handoff lives in **[`docs/handoff/`](docs/handoff/)**. It is written so a
new session, or a new person, can take over with no other context.

| File | What's in it |
| --- | --- |
| [`overview.md`](docs/handoff/overview.md) | What the app is, the business model, who's involved, the goals |
| [`architecture.md`](docs/handoff/architecture.md) | Stack, layout, environments, database, deploys, how work gets reviewed and merged |
| [`decisions.md`](docs/handoff/decisions.md) | Every significant decision and why, with dates |
| [`status.md`](docs/handoff/status.md) | What's built, what's merged, what's in progress, open pull requests |
| [`open-items.md`](docs/handoff/open-items.md) | Everything left to do, blockers, who we're waiting on |
| [`test-plan.md`](docs/handoff/test-plan.md) | Testing status, how to run it, known bugs |
| [`history.md`](docs/handoff/history.md) | Timeline of what happened, by date |

`MEMORY-TRANSFER.md` is the older raw memory export from 2026-09-21. The handoff
supersedes it for anything current, but it still holds detail the handoff
summarises — config identifiers, the icon-measuring procedure, per-feature specs.

## Right now — 2026-12-28 (moving to a new Claude account)

Everything built in Claude cloud sessions is merged to `main`. There are no open pull
requests or issues. The leftover remote branches are all from merged PRs (#1 to #8).
Uncommitted work on Pat's own computer could not be checked from the cloud.

### Done since 2026-12-03

- **PR #6:** logged results can be edited (Rx/Scaled, score, date, notes) from the Log tab
  and the WOD page. Merged 2026-12-21, no database change needed.
- **PRs #7 and #8:** ten workouts added by the weekly task. Live in Supabase.
- **Play transfer:** Google support confirmed on 2026-11-18 that the transfer to
  `Matchday LLC` completed. Earlier notes wrongly said it was pending. The email doesn't
  name the app, but the case followed the PRForgd request, so confirm in Play Console.

### Left to do

1. **Declare Google Play trader status by 2027-02-01**, or the developer profile and every
   app come off Play. PRForgd should now fall under the `Matchday LLC` account.
2. **Deploy the website.** Checked 2026-12-28: the live bundle has neither result editing
   nor the December workouts in its built-in list (users still get those from Supabase).
   The modal fix (PR #1) is waiting on this deploy too. **Use the steps in
   `docs/handoff/architecture.md`, not the short version in `CLAUDE.md`**, which leaves
   out copying `api/` and `vercel.json` into `dist/`. Without them, Stripe webhooks,
   welcome emails, account deletion and direct page links would break. Deploy from Pat's
   computer: the Vercel connector could not see the project (it is in the
   `pat-9343s-projects` scope).
3. **After that deploy, Pat corrects his mis-saved Rx result** on the website (Log → the
   workout → EDIT → SCALED → SAVE) and checks that it syncs to his phone. It will be the
   first edit written to real Supabase data.
4. **Run `scripts/create-leaderboard-rank-function.sql`** in the Supabase SQL editor.
   Checked 2026-12-28: `get_leaderboard` still doesn't exist, so the app is on the fallback.
5. **Check PRs #1 and #6 on a real phone**, then put them in the next iOS/Android build.
   Neither has run on a device.
6. **Re-check the EAS Android submit key.** The Play transfer may have broken its access.

The full backlog is in [`open-items.md`](docs/handoff/open-items.md).

### Waiting on someone

- **Pat:** items 1 to 4 above, the device checks, and the email list for the Bootleggers
  lifetime-access promo.
- **A teammate:** confirmation on a real Android phone that the navigation-bar overlap is
  fixed in versionCode 19. It gates promoting that build from internal testing to
  production. No answer is recorded.

### Scheduled tasks

Claude scheduled tasks belong to the old account, so recreate them in the new one. The full
prompts are in [`docs/scheduled-tasks.md`](docs/scheduled-tasks.md).

| Task | When (Eastern) | Last run | Next run |
| --- | --- | --- | --- |
| PRForgd: add 5 workouts weekly | Mondays 6:42 AM | 2026-12-28, PR #8 | 2027-01-04 |
| Prforgd Social Media Posts | Sundays 8:00 AM | 2026-12-20 | 2027-01-03 |

Two GitHub Actions schedules live in the repo and don't depend on Claude: the uptime check
(hourly) and Tests (Mondays 13:00 UTC). Both were passing on 2026-12-28.

### Setting up the new account

1. Connect GitHub and give the Claude GitHub App access to `cw0rley/prforgd`.
2. Create a cloud environment for this repo with `prforgd.com` and `www.prforgd.com` as
   allowed hosts.
3. Save the Supabase `service_role` key there as a network secret for
   `boyjkzbouqqvhnggcgun.supabase.co` (header `Authorization`, prefix `Bearer`). The weekly
   workouts task can't write without it. Never commit the key: this repo is public.
4. Connect Gmail, which the workouts task uses for its summary email.
5. Recreate the two tasks, then turn off the old ones so nothing runs twice.

### Decisions in this update

- Scheduled-task prompts are now kept in the repo, because they otherwise exist only inside
  one Claude account.

## Weekly workouts (automated)

A scheduled task adds up to 5 verified workouts every Monday, 6:42 AM Eastern. It writes
them to Supabase directly, using the service_role key that the cloud environment's
proxy injects, adds the static entries, runs the live drift test, merges its own PR and
emails Pat a summary. Each week's SQL is kept in `scripts/add-workouts-<date>.sql` as a
record. Those files are **already applied**.

- **2026-12-22:** added Nasty Girls, Christine (benchmarks) and Alexander, Kutschbach,
  Hollywood (heroes). Live in Supabase before merge. Skipped Wilmot: the honoree's
  full name could not be verified from published sources.
- **2026-12-28:** added Sean, Brehm (heroes) and Lyla, Ellen, Andi (2021 Girls). Live in
  Supabase before merge. Skipped: Tama, Alec, Grettel and Ingrid, which each need a movement the app
  lacks (single-arm farmers carry, sandbag clean, bar-facing burpee); Gage, whose closing row
  could not be confirmed from crossfit.com; and Lane, which is scored as max reps, a format
  the app does not support.

## Keeping this current

Every pull request must update this file — the rule is in `CLAUDE.md`. In
practice that means: put the durable detail in the right `docs/handoff/` file, and
update the "Right now" section above when the immediate picture changes. Record what
changed, what's left, and any decisions.
