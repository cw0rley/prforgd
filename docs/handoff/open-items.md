# Open items — work left, blockers, and who we're waiting on

*Last updated 2026-12-03.* Ordered by consequence, not by effort.

## Blockers with external deadlines

### 1. Declare Google Play trader status — hard deadline 2027-02-01
**This outranks everything else in this file.**

Google Play now requires every developer to declare trader or non-trader status.
From the notice of 2026-11-04: miss the 2027-02-01 deadline and **you cannot
submit app updates, and your developer profile and all apps are removed from
Google Play globally.**

Pat earns revenue from apps (subscriptions), which is the textbook trader case
under EEA/UK rules — but if the apps are not distributed in the EEA or UK,
non-trader is available. **Note the consequence of declaring as a trader as an
individual developer: a public phone number and address are displayed on Google
Play.** That is a real decision, not a formality, and may be a reason to check
whether distribution can exclude the EEA/UK, or to declare under a company rather
than as an individual.

Where: Play Console → Manage account → Account details → About you → Trader
status. Then repeat per app under Monitor and improve → Policy and programs → App
content.

*Waiting on: Pat. Nobody else can do this.*

### 2. The PRForgd Play listing is mid-transfer between developer accounts
On **2026-11-13** a transfer of **PRForgd** from the `PTC Apps` developer account
to **`Matchday LLC`** was requested. The notice says "Wait for 'Matchday LLC' to
respond, or cancel the transfer." **No completion notice exists**, so as of
2026-12-03 it appears still pending.

Do not confuse this with the transfer that *completed* on 2026-11-06 — that one
listed **Matchday 23** only, a different app.

This gates or complicates several things below:

- **Which account owns the vc19 internal release**, and therefore who can promote
  it to production.
- **Which developer account the trader-status declaration applies to.** Declaring
  on the wrong one does not help.
- **Whether `google-service-account.json` still works for EAS auto-submit.** The
  key belongs to a service account in the `prforgd-play` Google Cloud project that
  was granted access via the *old* Play Console's Users and permissions. A transfer
  very plausibly breaks that grant, which would silently break
  `eas submit -p android`.

*Waiting on: Matchday LLC to accept or Pat to cancel. Then re-check the service
account before trusting an Android submit.*

**Resolve this before doing item 3.**

## Shipping

### 3. Promote Android versionCode 19 off the internal track
vc19 (1.0.7) is built and sitting on Play's **internal** track. It was held there
deliberately so a teammate could confirm the Android system-nav-bar overlap fix on
a real device.

Path: Play Console → Testing → Internal testing → the vc19 release → Promote
release → Production.

Useful precedent from 2026-06-23: when promoting, the AAB is usually **already** on
Play from the internal submit — do not rebuild and resubmit, just "Add from
library" the existing versionCode. Also, the Publishing-overview "running quick
checks" banner does **not** auto-refresh; the source of truth is Test and release →
Submission activity.

*Waiting on: the teammate's device confirmation — no confirmation had arrived as of
2026-10-23, and none has been recorded since. Also gated by item 2.*

### 4. Run `scripts/create-leaderboard-rank-function.sql` in Supabase
The client half of the leaderboard ranking fix is merged; this is the half that
actually removes the 1000-row cap. Until it runs, the app is on the ordered
fallback read, which only guarantees the top of the board.

After running it, PostgREST may need a schema-cache reload (Settings → API), and
`src/storage/__tests__/leaderboard-live.test.ts` will stop warning. Then open one
real workout's board and confirm the ordering is unchanged except among previously
tied results.

*Waiting on: nobody. Needs a machine that can reach Supabase — a cloud session
cannot.*

### 5. Check the merged modal fix on a real phone, then ship it
PR #1 merged 2026-12-03 (`8758e80`), so the fix is on `main` — but it has **never
run on a device**, and it is **not in any user's hands**: web needs a manual
`dist/` deploy and native needs an EAS build, so the bug is still live for
everyone.

Look at phone landscape, especially the save-note modal with the keyboard raised,
and at the portrait video player, whose height changed from 300px to a correct
16:9 174px. Then deploy web, and fold the native half into the next build rather
than cutting one just for this.

*Waiting on: a device check, then a deploy.*

## Compliance and platform housekeeping

### 6. Play large-screen / portrait-lock warning
Non-blocking, outstanding since July 2026. Two very different halves:

- **Tablet (cheap, ~1 day, ~7 files).** `supportsTablet: true` already ships and
  iPad layouts at 1024×768 are in production and undisputed. Work: unlock
  orientation, add `supportedOrientations` to the modals, consume *horizontal*
  safe-area insets in three bottom bars, make three modals scrollable. On iOS,
  `UISupportedInterfaceOrientations~ipad` can be set separately from the iPhone
  key, so tablets can be unlocked without touching phone behaviour.
- **Phone landscape (expensive).** The timer screen pins an absolutely-positioned
  full-width bottom band of roughly 250px against about 350px of landscape
  viewport, which leaves the workout description a sliver. That is a layout
  rework, not a flag flip.

The groundwork is better than it looks: there is no `Dimensions.get()` anywhere,
every screen is already in a `ScrollView`, and the only two places that read width
use the reactive `useWindowDimensions`.

### 7. Declare Play edge-to-edge compliance
The second of the two long-standing non-blocking Play warnings (deprecated
edge-to-edge APIs). `edgeToEdgeEnabled: true` is already set in `app.json`; this
may now be satisfied and simply need re-checking in the Console.

### 8. Two open Google Play developer-support cases
Case references `8-1359000042279` and `6-0676000041131`, both from early November
2026. Their subject matter was not determined — see `history.md`.

## Product backlog

### 9. Leaderboard: gym and region filters — greenfield
Deliberately deferred in 2026-06-08 when the leaderboard was scoped "global
first". Entirely unbuilt: `profiles` has only `username`, `sex` and `birth_year`,
so this needs a migration, a view rewrite, UI to capture the values, and a
decision about backfilling existing users.

### 10. Leaderboard: reporting and moderation — greenfield, with a structural blocker
Also deferred in 2026-06-08 ("honour system, add flag/report and admin moderation
later"). There is no scaffolding, and there is a real obstacle: **the
`leaderboard_entries` view omits `user_id`**, so the client cannot attribute a row
to its owner in order to report it. The composite primary key also means `id`
alone is not unique. Any moderation design needs a schema change first, and that
change has to preserve the privacy boundary the view exists to enforce — see
`decisions.md`.

### 11. Send the Bootleggers promo
Free lifetime access for Pat's rugby team. `scripts/grant-lifetime-access.sql` is
correct and ready — its logic was verified against the code, including the
load-bearing far-future `current_period_end`.

Two things it needs:

- **The real email list.** The script ships with `example.com` placeholders.
- **Recipients must sign up first.** The grant keys off `auth.users`, so there is
  nothing to grant until an account exists. The script's step 2 reports which
  addresses did not match.

The drafted Discord announcement lives in the `cut-paste/` folder on Pat's
machine, which is not in the repo.

### 12. Longer-term feature ideas
Not committed to any date: progress charts and PR trends, a workout calendar,
streak tracking, a 1RM calculator, a barbell plate calculator, per-WOD scaling
suggestions, a rest timer, body-weight tracking, training programs, Facebook
sign-in, re-adding the warmup generator, custom exercise videos, and surfacing the
leaderboard publicly on the marketing page.

## Maintenance that will bite if forgotten

- **The Apple Sign In JWT secret expires every six months.** Regenerate with
  `scripts/generate-apple-secret.js`. Nothing warns you; sign-in simply breaks.
- **New objects in Supabase `public` need an explicit `grant`** since 2026-10-30,
  or PostgREST returns "permission denied". Both leaderboard scripts already carry
  theirs; anything new must too.
- **`public.get_leaderboard` returns `setof public.leaderboard_entries`.**
  Recreating that view with different columns breaks the function until it is
  re-run.
- **The function's score expression mirrors `score()`** in
  `src/storage/leaderboardStorage.ts`. Change one, change the other.
