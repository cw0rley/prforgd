# Overview — what PRForgd is, who's involved, what it's for

*Last updated 2026-12-03.*

## The product

PRForgd is a CrossFit workout logging app. The core loop is: pick a benchmark
workout, run a live timer against it, and keep the result.

- **~314 built-in workouts** (214 Hero, 25 Girl, 75 benchmark, as of the
  2026-07-30 export) plus user-built custom WODs.
- **130 movements** with YouTube video demos, played in-app.
- **Live timer** with START/PAUSE/STOP/RESUME/RESET, per-round split times, an
  AMRAP countdown and a 3-2-1-GO lead-in with sound.
- **Rx / Scaled** toggle, automatic PR detection on Rx results.
- **A public leaderboard** per built-in workout, Rx only, split by sex and age
  division, opt-in per result.
- **Accounts and cloud sync** (Google, Apple, email+password) with per-user
  namespaced local storage and last-write-wins merge.
- Equipment filtering ("My Gear"), favourites, a random WOD generator, OCR
  workout scanning, CSV/JSON export, and an in-app manual.

It ships from one codebase to **iOS, Android and the web** at prforgd.com, where
it also works as an installable PWA.

## Business model

Freemium. **10 free saved workouts**, then a subscription: **$1.99/month or
$19.99/year** through Stripe Payment Links. Coupon codes can grant extra free
workouts. Users who already had more than 10 workouts when the paywall landed
were grandfathered in.

Two bypasses exist deliberately:

- Email domains in `UNLIMITED_EMAIL_DOMAINS` (`src/lib/subscription.ts`) get
  unlimited access — this is how claytonrugby.com addresses are handled.
- Individual lifetime grants via `scripts/grant-lifetime-access.sql`. See
  `decisions.md` for why these must use `status = 'active'`.

Enforcement is honour-system-ish: the free limit is checked against the local
result count, not a server-side ledger.

## Who's involved

This is a **one-person project**. There is no team, no reviewers on standby, and
no on-call.

| Who | Role |
| --- | --- |
| **Patrick ("pat") Cunningham** | Owner, sole developer, and the only person who can ship. Holds every account below. GitHub `cw0rley` (commits also appear as "Clarence Worley", the same account). |
| **Pat's son** | Informal device tester. Found the flaky native email-confirmation bug on a real phone in June 2026. |
| **A teammate** | Informal Android device tester. Android versionCode 19 is parked on the Play internal track waiting on his confirmation of a system-nav-bar fix — see `open-items.md`. |
| **Clayton Rugby / the "Bootleggers"** | Pat's rugby club and its men's team. Intended recipients of a free-lifetime-access promo that is drafted but not sent. |

Everything is reached through Pat's accounts: Apple Developer, Google Play,
Supabase, Vercel, Stripe, Resend, GitHub, Expo/EAS. **No credentials are recorded
in this repo or in these notes** — see `architecture.md` for where they live.

Pat uses several email addresses across his projects (a Gmail account for the
developer accounts, plus addresses on prforgd.com, claytonrugby.com and others).
Store and platform mail arrives at more than one of them, which is worth knowing
when hunting for a notification.

## Related projects — do not confuse them

PRForgd is **one of several apps Pat ships**. Others seen in his store accounts
include **Matchday 23**, **College Rugby Portal** and **Speed & Limit**. They are
separate apps in separate repos.

This matters for two reasons:

1. Store email about "an app" is often *not* about PRForgd. An app transfer that
   completed on 2026-11-06 was for Matchday 23, not this app.
2. PRForgd's own Play listing **is** mid-transfer between developer accounts. See
   `open-items.md` — it is the single most consequential open item.

## Goals

Short term, in the order they matter:

1. **Clear the external deadlines.** Google Play requires a trader-status
   declaration by 2027-02-01 or the whole developer profile and every app come
   off Play. Nothing else is worth doing before this.
2. **Finish the 1.0.7 rollout** by getting Android versionCode 19 off the
   internal track, once the Play account situation is settled.
3. **Finish the leaderboard correctness work** — the client half is merged, the
   database function still has to be applied by hand.
4. **Clear the Play large-screen / portrait-lock warning**, which has been
   outstanding and non-blocking since July 2026.

Longer term, the feature backlog (progress charts, workout calendar, streaks,
1RM and plate calculators, training programs, gym/region leaderboard filters and
leaderboard moderation) is recorded in `open-items.md`. None of it is committed
to a date.
