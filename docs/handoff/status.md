# Status — what's built, merged, in progress and open

*Last updated 2026-12-28.* `main` is at `fe0175a`.

## Release state

Version **1.0.7** across all three surfaces — iOS build 33, Android versionCode 19.
`app.json` and `CLAUDE.md` now agree on this; the earlier drift was corrected when
PR #1 merged.

**`main` is ahead of what users have.** The modal fix (PR #1) and result editing
(PR #6) are merged but not shipped (live web bundle checked 2026-12-28): web needs a manual `dist/` deploy and native needs an EAS build, so the
modal bug is still live for everyone until one of those happens.

| Surface | State | Confidence |
| --- | --- | --- |
| **Web** | Live on prforgd.com | **Verified.** The hourly uptime workflow passed 2026-12-03 11:13 UTC and asserts a 200 *and* the expected page title. |
| **iOS** | 1.0.7 reported approved and live, released 2026-10-08 | **Unverified.** Last confirmed 2026-10-23. No App Store mail about PRForgd exists after 2026-09-20, and `itunes.apple.com` is blocked from a cloud session. Re-check with `curl "https://itunes.apple.com/lookup?id=6774586516"` from an unrestricted machine. |
| **Android** | versionCode 19 built, parked on the Play **internal** track | **Unverified**, and now under the `Matchday LLC` developer account after the transfer — see `open-items.md`. |

## What's built and shipped

The feature set is broadly complete. Working in production: the workout library
(~314 WODs), 130 movements with video, the live timer with splits, AMRAP countdown
and lead-in sounds, Rx/Scaled, PR detection, history with filters and search,
favourites, equipment filtering, the WOD generator, the custom WOD builder, OCR
workout scanning, CSV/JSON export, the in-app manual, accounts with Google/Apple/
email sign-in, cloud sync, the Stripe paywall with coupons, account deletion, the
web marketing landing gate, share-a-result, and the Rx leaderboard with sex and
age-division filters.

`overview.md` has the fuller feature list.

## Merged recently

| Date | What | Where |
| --- | --- | --- |
| 2026-12-28 | Five workouts added by the weekly task: Sean, Brehm, Lyla, Ellen, Andi. | PR #8, `fe0175a` |
| 2026-12-22 | Five workouts added by the weekly task: Nasty Girls, Christine, Alexander, Kutschbach, Hollywood. | PR #7, `a317a9e` |
| 2026-12-21 | **Logged results can be edited.** | PR #6, `aaff04b` |
| 2026-12-03 | **Rank the leaderboard in the database** rather than in a capped client fetch. Adds `public.get_leaderboard`, an ordered + capped fallback read, a 500-athlete cap and deterministic tie-breaking. 456 lines of new tests. | PR #3, `11a3a7d` |
| 2026-12-03 | **`NOTES.md` plus the rule** that every PR must update it. | PR #2, `f70bcdc` |
| 2026-10-12 | Supabase drift check; CI typecheck made a real gate. | `42f4cc2`, `dc5aa90` |
| 2026-10-07 | Android system-bar overlap fix, confined to Android; leaderboard toggle on WOD history; version bump to build 33 / vc19. | `29a46f9` … `fc2cd30` |
| 2026-09-23 | RX pill sizer fix; **Vercel git auto-deploy disabled**; web deploy documented; hourly uptime check. | `417624d`, `10bbb01` |

## Open pull requests

None as of 2026-12-28.

### Recently closed: PR #1 — modal dismiss controls in short viewports
Merged 2026-12-03 as `8758e80`, having been open since 2026-10-23. 7 files,
+214/−64.

It fixed a live bug: in a short viewport (phone landscape) all four modals clipped
their dismiss controls off both ends of the screen with nothing to scroll, so on
web the video modals could not be closed at all. Two of the four — `PRModal` and
the save-time note modal — sit on the core logging path, and `PRModal` has no `×`
and no tap-to-dismiss, so the clipped button was its only way out.

Two caveats carried over from the merge:

- **Still never seen on a device.** No simulator was available in the session that
  wrote it, and none has run since. The verification was a typecheck, unit tests
  and layout arithmetic. The note modal with the keyboard raised is the case most
  worth a real phone. It is also not yet in any user's hands — see "Release state".
- **It changes portrait too.** A 310px-wide player was being given 300px of height
  (nearly square, so YouTube letterboxed it) and is now 174px, the correct 16:9.
  Deliberate, but worth eyeballing.

It predated the `NOTES.md` rule and did not update `NOTES.md`; it was let through
as a grandfathered exception and the docs were brought up to date straight after.

## In progress / partially done

### Editing a logged result — merged 2026-12-21, PR #6, not shipped
An EDIT button on the Log tab and on the
WOD page history opens `src/components/EditResultModal.tsx`; the write is
`updateResult` in `workoutStorage.ts`. Prompted by a result saved as Rx by mistake
with no way to correct it. No schema change. See `decisions.md` for how PR badges
and the leaderboard react.

Covered by unit tests and driven in a browser build at phone width. **Not run on a
device**, and the cloud write was not exercised against real Supabase. Round
splits are not editable, and are left as they were if the total time is changed.

### Leaderboard ranking — client merged, database half outstanding
PR #3 is merged, but the half that actually removes the 1000-row cap is a
hand-applied SQL function. **Until `scripts/create-leaderboard-rank-function.sql`
is run in Supabase, the app is on the fallback read**, which only guarantees the
top of the board is correct.

`src/storage/__tests__/leaderboard-live.test.ts` warns on every run until the
function is deployed. PostgREST may need a schema-cache reload to see it
(Supabase dashboard → Settings → API). Afterwards, open one real workout's board:
ordering should be unchanged except among results that were previously tied.

### Play large-screen / portrait-lock warning — scoped, not started
Non-blocking but outstanding since July 2026. See `open-items.md` for the split
between the cheap tablet half and the expensive phone-landscape half.

## Health signals

- **CI** on `main` and on PRs: green. The weekly cron run passed 2026-12-01.
- **Uptime**: green, hourly, no failures in the visible history (2026-11-28
  onward).
- **Tests**: 3 suites on `main` before PR #3, which added two more leaderboard
  suites. Typecheck clean.
- One CI run **failed** during PR #3 (commit `2d6489d`) and was fixed before
  merge — the merged run is green.
