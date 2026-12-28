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

## Right now — 2026-12-03

Four things are worth knowing before you touch anything:

1. **Google Play trader status must be declared by 2027-02-01**, or the developer
   profile and every app come off Play globally. This outranks all other work.
2. **PRForgd's Play listing is mid-transfer** to another developer account,
   requested 2026-11-13 with no completion notice. It gates the Android release and
   may have broken the EAS submit key.
3. **The leaderboard ranking is half-deployed.** The client is merged;
   `scripts/create-leaderboard-rank-function.sql` still has to be run by hand in
   Supabase.
4. **`main` is ahead of what users have.** The modal fix (PR #1, merged
   2026-12-03) is on `main` but unshipped — web needs a manual `dist/` deploy,
   native needs a build — so the bug is still live for everyone. It has also never
   run on a device.

**Built 2026-12-21, in PR #6, not shipped:** logged results can be edited (Rx/Scaled, score, date, notes) from the
Log tab and the WOD page. No database change needed. See `status.md`.

PR #6 is the only open pull request. Web is live and verified; iOS and Android release
state is **reported but not verified** — see `status.md` for what was and wasn't
confirmed.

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
update the four-point list above when the immediate picture changes. Record what
changed, what's left, and any decisions.
