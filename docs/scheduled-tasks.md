# Claude scheduled tasks

*Saved 2026-12-28.* These tasks live in a Claude account, not in this repo. This file keeps
their prompts so they can be recreated. Email addresses are left out because the repo is
public: replace `<PAT_EMAIL>` when setting a task up.

## 1. PRForgd: add 5 workouts weekly

- **Schedule:** Mondays 6:42 AM Eastern (`CRON_TZ=America/New_York 42 6 * * 1`)
- **Needs:** this repo with push access, the cloud environment's Supabase network secret
  (see "Setting up the new account" in `NOTES.md`), Gmail and web search
- **Changed from the original:** it used a fixed branch and two helper scripts kept in the
  old session. The prompt below uses the new session's branch and rebuilds the helpers.

```text
Weekly PRForgd workout run. The owner (Pat) asked for this to be fully automated, with no manual steps on his side: add 5 new workouts end to end (Supabase, repo, merged PR), then email him a summary. Do every step yourself. Ask him nothing.

Repo: cw0rley/prforgd. Read CLAUDE.md and docs/adding-workouts.md if they're not fresh in context. The first run (2026-12-22, PR #7) is a worked example: see the "Weekly workouts" section of NOTES.md and scripts/add-workouts-2026-12-22.sql.

IMPORTANT: Node's built-in fetch ignores the proxy unless you prefix commands with `NODE_USE_ENV_PROXY=1`. Use that prefix for the npx tsx script and for `npm test`, or Supabase calls fail with ENOTFOUND and the drift test silently skips.

## 0. Start clean
- `git fetch origin main`. Check `git log origin/main..HEAD` holds nothing unmerged; if it does, stop and email Pat about it. Then reset this session's working branch to origin/main.
- Run `npm ci` if node_modules is missing.

## 1. Pick 5 workouts
- Any published, named CrossFit workout the app doesn't have yet: Hero, Girl or benchmark. Vary the groups, scoring types and movements.
- "Doesn't have" means no entry in src/data/heroWods.ts with the same id or the same name (case-insensitive, punctuation ignored). Also check the live table with curl: GET https://boyjkzbouqqvhnggcgun.supabase.co/rest/v1/workouts?select=id,name&limit=10000 with header `apikey: <anon key from src/lib/supabaseConfig.ts>`. The network proxy injects the service_role key as the Authorization header for that host. Never add, print or log that header.
- Verify every workout with WebSearch against a published source: crossfit.com/benchmark/<name> pages are best. crossfit.com can't be fetched directly. The prescription, reps, loads and rounds must match the source. For Hero WODs, the hero's name, rank, branch/agency and the tribute facts must come from the sources. Never invent details about a real person. If you can't verify one, drop it and pick another. Wilmot is still unverifiable (honoree's full name unknown); skip it unless a source names him.
- Only use workouts whose movements all exist in src/data/movements.ts, including its aliases (an alias mapped to '' does NOT count). Note good candidates that need a new movement, and say in the email that they were skipped.
- If you can't verify 5, add fewer and say why. Never pad.

## 2. Static data
- Append to the end of the `heroWods` array in src/data/heroWods.ts, under `// ===== ADDED <YYYY-MM-DD> (weekly) =====`.
- Match the existing entries exactly:
  - `id`: a lowercase slug
  - `group`: 'hero', 'girl' or 'benchmark'
  - `category`: the branch for heroes (army/navy/marines/air-force/firefighter/leo; foreign armies → 'army'), 'benchmark' for girls and benchmarks
  - `hero`: '' for non-hero workouts
  - `description`: 'CrossFit benchmark workout.' for non-hero workouts
  - `totalRounds` for rounds-for-time, `timeCap` for amrap
  - loads like `(95/65 lb)`, lines joined with `\n`

## 3. Supabase (the live source)
- If the scratchpad doesn't hold upsert-weekly.ts and gen-sql.ts, create them. upsert-weekly.ts imports heroWods, takes ids as args, maps rows exactly like scripts/seed-supabase.ts (verified=false), and POSTs them to /rest/v1/workouts?on_conflict=id with `apikey: <anon>`, `Content-Type: application/json`, `Prefer: resolution=merge-duplicates,return=minimal`, then GETs them back. gen-sql.ts prints an idempotent upsert SQL file for given ids.
- Run `NODE_USE_ENV_PROXY=1 npx tsx <scratchpad>/upsert-weekly.ts <ids...>`. Expect POST 201, and the GET must return every id.
- Save the SQL record as scripts/add-workouts-<YYYY-MM-DD>.sql. Its header must say it was already applied.

## 4. Check
- `npx tsc --noEmit` and `NODE_USE_ENV_PROXY=1 npm test`. Confirm the drift test really ran: `NODE_USE_ENV_PROXY=1 npx jest src/data/__tests__/supabase-drift.test.ts --verbose --forceExit` must show 6 ✓. Fix anything you broke. Never skip or weaken a test.

## 5. Land it
- Add a dated bullet under "## Weekly workouts (automated)" in NOTES.md: the workouts added, that they're live in Supabase, and any skipped candidates. CLAUDE.md requires this in every PR.
- Commit on this session's working branch and push. If the remote branch holds only already-merged history from last week, `--force-with-lease` is fine.
- Open a PR against main with `gh api repos/cw0rley/prforgd/pulls`, titled `Add <N> workouts (weekly, <YYYY-MM-DD>)`. In the body, put a table of the workouts with their source URLs, plus anything skipped.
- Merge it yourself: `gh api -X PUT repos/cw0rley/prforgd/pulls/<n>/merge -f merge_method=squash`. Pat asked for this. Merge only if steps 3 and 4 fully succeeded.
- Don't deploy web, don't run EAS. The app reads workouts from Supabase at runtime, so they're live for online users already.

## 6. Email Pat
- Send with the Gmail connector's send_message to <PAT_EMAIL>. Subject: `PRForgd: <N> workouts added (<date>)`.
- Plain text. Put NO web links in the body, because the Gmail connector rewrites them into redirects that expire. Name the PR as "PR #<n> on cw0rley/prforgd".
- List each workout's name, group and type, then anything skipped, then one line confirming: live in Supabase, merged to main, tests passed.
- If any step failed, still send the email. Say exactly what failed and what state things were left in: for example, "rows written to Supabase but PR not merged". Don't merge in that case.
```

## 2. Prforgd Social Media Posts

- **Schedule:** Sundays 8:00 AM Eastern (`CRON_TZ=America/New_York 0 8 * * 0`)
- **Needs:** Pat's computer, because it reads and writes local folders. Give it access to
  `C:\Code\personal\prforgd\.claude-app` and the old
  `C:\Users\pat\Documents\Claude\Projects\Workout\.claude-app`.
- **Check when recreating:** the prompt still points at the old folder, while `CLAUDE.md`
  says drafts go in the new one. Confirm which holds the current files.

```text
Draft the upcoming week's social media posts for PRForgd (prforgd.com), a Hero WOD tracker app for CrossFitters.

CONTEXT & SOURCE FILES (read these first, in the project folder C:\Users\pat\Documents\Claude\Projects\Workout\.claude-app\social\):
- 02_Content-Calendar-30day.md — the content pillars and weekly plan. Use it to decide this week's themes/topics. If we're past the 30 days it covers, reuse the same 5 pillars (Hero Spotlight, PR Culture, Product in Action, Community/Engagement, Education) and rotate through fresh Hero WODs and angles.
- 03_Ready-to-Post-Content.md — the style/voice reference and hashtag banks. Match this tone and format.
- 01_Profile-Setup-Kit.md — brand voice guide, handles, taglines.

BRAND & VOICE: Deep navy #001228 + lime green #A3E635. Voice is gritty and motivational — talk like a coach who respects the work. Short punchy sentences. Reference real WODs by name. Honor the meaning behind Hero WODs sincerely, never as a gimmick. Recurring phrases: "Forge every WOD." / "The whiteboard remembers." / "Chase the PR." Public site: prforgd.com. Handles: @prforgd (Instagram, TikTok), @PRForgd (X), PRForgd (Facebook Page).

WHAT TO PRODUCE: A full week (7 days) of posts. For each day give: the pillar, the platform(s) it's for (Instagram, X, Facebook, TikTok), the full caption written per platform, and hashtags. Include a mix across all four platforms and all five pillars over the week. Keep X posts short; Instagram/TikTok get more hashtags; Facebook can be longer.

FACT-CHECK: Any Hero WOD you feature (rep scheme, weights, who it honors) MUST be verified with a web search before including it — CrossFit audiences catch errors. Do not invent details. Keep tributes to fallen service members accurate and respectful.

OUTPUT: Save the result as a dated markdown file at C:\Users\pat\Documents\Claude\Projects\Workout\.claude-app\social\weekly-drafts\week-of-YYYY-MM-DD.md (create the weekly-drafts folder if needed; use the date of the coming Monday). Then present the file to the user with the present_files tool and give a one-line summary. These are drafts for the user to review and post themselves — do not attempt to publish anything.
```
