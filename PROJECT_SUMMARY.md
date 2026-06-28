# World Cup Predictor 2026 — Project Summary

> **Read this first.** This is the single source of truth for *where the project is right now*,
> how it's built, and what's next. The full product/design contract is in
> [`worldcup-predictor-spec.md`](./worldcup-predictor-spec.md); this file tracks **status, plan,
> decisions, and process**. Keep it updated as the build progresses.
>
> Last updated: **2026-06-13**

---

## 1. What this is

A **mobile-first web app for predicting the FIFA World Cup 2026**. Users predict match results
(Quick mode: W/D/L) or exact scorelines (Score mode: risk/reward), make five tournament award
picks, join friend groups, and compete on global + group leaderboards. Dark, fun, football-focused,
**no emojis**, optimised for one-handed phone use.

**Core rules** (full detail in the spec §1):
- Anyone can join anytime and predict any match that hasn't kicked off. Predictions **lock at kickoff**.
- Score predictions are judged on the **90-minute score only** (extra time / penalties never count).
- Points scale by **stage multipliers** (group ×1 → final ×5). Award picks lock when the last
  Round-of-16 match finishes.

---

## 2. Current status snapshot

| Area | State | Notes |
|---|---|---|
| Project scaffold | ✅ Done | Next.js **16.2.7** (Turbopack; migrated from 14.2.35), TypeScript, Tailwind v3, App Router, `src/`, `@/*` alias, git initialised |
| Design system (Kickoff) | ✅ Done | Tokens, fonts, Tailwind mappings, glow, atmosphere — see §6 |
| Showcase landing page | ✅ Done | `src/app/page.tsx` — live countdown, demo match cards, leaderboard peek (demo data, not wired to a DB) |
| Build health | ✅ Green | `npm run build` + `tsc --noEmit` both pass |
| Dependencies (full spec set) | ✅ Done | All installed: Supabase, TanStack Query, Zustand, RHF, Zod, Framer Motion, date-fns, + `supabase` CLI |
| Database (Supabase) | 🟡 Code ready | Migration `supabase/migrations/0001_init.sql`, clients, and hand-authored types written. **No live project yet** — needs user to create one + run migration |
| Auth + onboarding | ✅ Code done | Google OAuth + email magic link `/login`, `auth/callback` (code→session), `auth/signout`, two-step `/onboarding` (debounced username check + country picker), `middleware.ts` route guards, `(app)` layout enforces onboarding, `lib/auth.ts` helpers. **Needs live Supabase to exercise end-to-end** |
| UI primitives + app shell | ✅ Done | `components/ui/*` (button, input, badge, spinner, bottom-sheet, flag-image, empty-state) + `components/layout/*` (bottom-nav, top-bar, page-container) + Providers |
| App pages (home/predict/leaderboard/groups/profile) | ✅ Built | `/home`, `/predict` (+awards), `/leaderboard`, `/groups`, `/profile` all built. Public profile `/profile/[username]` still TBD |
| API routes | 🟡 Started | onboarding, username-available, groups(+slug/members/leave/join/invite-code/leaderboard), predictions, leaderboard, **awards**, **users/[id] (leaderboard tap-through detail)**, admin/matches/[id]/result. |
| Awards | ✅ Code done | `/predict/awards` — 5 cards (winner picker + 4 player text), auto-save, locks when all R16 finished. `POST /api/awards`. Settle/scoring of awards is manual/TBD |
| Profile | ✅ Built | `/profile` — identity, real stats (points/predictions/exact/correct/rank), joined date, admin "Enter Results" button (admins only), sign out |
| Predict / prediction loop | ✅ Code done | `/predict` feed (8 match-card states), stage filter chips, **prediction bottom sheet** (Quick W/D/L + Score 0–20, live point estimate via `pointTiers`, mode pref in Zustand), `POST /api/predictions` upsert with server-side kickoff lock. Loaded with the **real WC 2026 group stage (72 matches)**. Awards tab is a stub. Realtime live scores still TBD (no live API) |
| Match data | ✅ Real group stage | 72 real group fixtures (`wc2026-fixtures.ts` → `load-fixtures.ts`); knockout rounds are TBD placeholders. No live API (paid-only for 2026) — results entered manually |
| Results / settle | ✅ Manual | Admin enters 90-min scores at `/admin/results`; `settleMatch` scores predictions + rebuilds the leaderboard. Admin = `ADMIN_USERNAMES` env. Cron-based auto-settle/live deferred |
| Groups + invite | ✅ Code done | Create, list (mine + discover), member-gated detail with **invite link card (Copy + Web Share API)**, **custom invite-link field with availability check**, public landing `/g/[code]`, join-by-code/link. **Admin controls:** settings page (rename / description / visibility), delete group, remove member; non-admins can leave. All mutations verified against live DB. In-group leaderboard + "your rank" still TBD |
| Scoring / leaderboard libs | ✅ Done | `src/lib/scoring.ts`, `src/lib/leaderboard.ts` ported + typed |
| API-Football integration | 🟡 Lib ready | `src/lib/api-football.ts` written + typed; not yet wired to crons |
| Cron jobs | ⬜ Not started | |
| Realtime live scores | ⬜ Not started | |

**One-line status:** Full player journey is in place — auth/onboarding, the real WC 2026 group stage (72 fixtures), the prediction loop, **awards picks**, manual results/settle, `/home`, global `/leaderboard`, `/groups` (invite + admin), `/profile` (real stats + admin entry), and a route-change top loader. No live API (2026 paid-only) — live scores out, results entered by hand; knockout rounds TBD. Build green. Next: award settling/scoring, group leaderboard, public profiles.

---

## 3. How to run / develop

```bash
cd worldcup-predictor
npm install          # if deps changed
npm run dev          # http://localhost:3000  — view at phone width (DevTools device mode, 375px)
npm run build        # production build (also runs typecheck + lint)
npx tsc --noEmit     # typecheck only
```

No environment variables are required *yet* (the landing page is static). They become required
once Supabase/API-Football are wired — see §11.

---

## 4. Tech stack

Next.js 16 (App Router, Turbopack, TS strict) · Tailwind v3 + CSS custom properties · Supabase
(Postgres, Auth, Realtime, Storage) · TanStack Query v5 (server state) · Zustand v4 (UI state) ·
React Hook Form + Zod · Framer Motion v11 (sheets, point reveal) · date-fns v3 · API-Football v3
(direct API-Sports or RapidAPI) · Vercel (hosting + cron). Full version table in spec §2.

**Next 16 conventions:** request APIs are async — use `const supabase = await createClient()` for the
server client, and `await params` / `await searchParams` in dynamic routes & route handlers.

---

## 5. Architecture at a glance

```
Client (Next.js, mobile-first)
  ├─ Server Components + Route Handlers (/api/*)   →  Supabase (RLS-protected)
  ├─ TanStack Query (caching server state)
  ├─ Zustand (sheet open/closed, mode toggle)
  └─ Supabase Realtime  →  live match score updates

Background (Vercel Cron)
  ├─ sync-fixtures  (daily)      pull WC fixtures from API-Football → matches table
  ├─ sync-live      (every min)  upcoming→live→finished, push live scores
  └─ settle-matches (every 5m)   score predictions → rebuild leaderboard_cache
```

**Data flow for a prediction:** user picks in the bottom sheet → `POST /api/predictions`
(server validates `kickoff_utc > now`) → row saved → after the match, `settle-matches` cron
computes points via `calculatePredictionPoints()` → `leaderboard_cache` rebuilt → realtime pushes
updates to clients. Scoring/locking rules live in spec §5; never trust the client for the lock.

---

## 6. Design system — "Kickoff" (quick reference)

Single **dark** theme, **green + gold duotone**, bento layout, glow depth. Chosen with the
`frontend-design` + `ui-ux-pro-max` skills. **Never hardcode hex** (use the tokens); **no emojis**
(SVG icons only); **no purple**.

| Token | Value | Use |
|---|---|---|
| `bg` | `#0B0F0C` | page background (with faint radial green/gold atmosphere) |
| `surface` / `s2` / `s3` | `#131A15` / `#1A241D` / `#233026` | cards / elevated / inputs |
| `accent` | `#2DE371` | primary actions, live, selected (`accent-strong` pressed, `accent-dim` tints) |
| `gold` | `#FFB020` | points, awards, #1 rank |
| `text` / `t2` / `t3` | `#F2F5F3` / `#8B968E` / `#56615A` | primary / secondary / disabled |
| `live` / `danger` | `#FF4D4D` | live dot, errors |
| `pts-high/mid/zero` | green / gold / grey | scoring tiers |

- **Fonts:** Barlow (body) + Barlow Condensed (`.font-score`: scores, ranks, countdowns — tabular).
- **Shadows:** `shadow-glow-green`, `shadow-glow-gold`, `shadow-soft`.
- **Motion:** 150–300ms; `live-pulse` + `rise` keyframes; `prefers-reduced-motion` respected.
- **Mobile rules:** 480px max content column, 44px+ touch targets, safe-area insets, zoom enabled.

Files: tokens in `src/app/globals.css`, utilities in `tailwind.config.ts`. Full detail in spec §3.

---

## 7. Repository map

**Exists today:**
```
worldcup-predictor/
├── PROJECT_SUMMARY.md / worldcup-predictor-spec.md / .env.example / .env.local
├── supabase/migrations/0001_init.sql        # schema + RLS + indexes + realtime
├── src/app/
│   ├── layout.tsx                           # fonts, viewport, Providers
│   ├── globals.css                          # Kickoff tokens + base styles
│   ├── page.tsx                             # landing (uses shared primitives)
│   ├── (auth)/                              # unauthenticated
│   │   ├── login/page.tsx                   # Google OAuth + email magic link
│   │   └── onboarding/page.tsx              # two-step: username + country
│   ├── auth/{callback,signout}/route.ts     # code→session (honors ?redirect); sign out
│   ├── api/{onboarding,username-available}/route.ts
│   ├── api/groups/route.ts                  # POST create group
│   ├── api/groups/join/route.ts             # POST join by invite code
│   ├── api/groups/[slug]/route.ts           # PATCH edit / DELETE group (admin)
│   ├── api/groups/[slug]/members/[userId]/route.ts  # DELETE remove member (admin)
│   ├── api/groups/[slug]/leave/route.ts     # POST leave group
│   ├── api/predictions/route.ts             # POST upsert prediction (server lock)
│   ├── api/leaderboard/route.ts             # GET ranked board + viewer rank
│   ├── api/admin/matches/[id]/result/route.ts  # POST settle a match (admin only)
│   ├── g/[code]/page.tsx                     # PUBLIC invite landing (Web Share target)
│   └── (app)/                               # authenticated shell
│       ├── layout.tsx                       # auth + onboarding guard, bottom-nav, insets
│       ├── home/page.tsx                    # dashboard: rank, next match, recent results, awards
│       ├── leaderboard/page.tsx             # global ranked board + your-rank card
│       ├── predict/page.tsx                 # match feed + Quick/Score prediction sheet
│       ├── predict/awards/page.tsx          # awards: 5 picks, auto-save, R16 lock
│       ├── admin/results/page.tsx           # admin: enter 90-min results (settle)
│       ├── groups/page.tsx                  # list: my groups + discover + join-by-code
│       ├── groups/new/page.tsx              # create form
│       ├── groups/[slug]/page.tsx           # member-gated detail + invite card + roster
│       ├── groups/[slug]/settings/page.tsx  # admin: edit settings + delete (danger zone)
│       └── {home,leaderboard,profile}/page.tsx   # navigable stubs
├── src/middleware.ts                        # session refresh + route guards
├── src/components/
│   ├── providers.tsx                        # TanStack Query
│   ├── ui/        button, input, badge, spinner, bottom-sheet, confirm-dialog, flag-image, empty-state
│   ├── match/     stage-filter, match-card, match-prediction-sheet, match-feed, predict-tabs
│   ├── home/      next-match-card
│   ├── awards/    award-cards (country picker + player text, auto-save)
│   ├── leaderboard/  leaderboard-view
│   ├── admin/     result-entry-list
│   ├── groups/    invite-share-card, invite-explainer, create-group-form, join-group-button, join-by-code-form,
│   │              group-card, member-list, group-settings-form, delete-group-button, leave-group-button
│   └── layout/    bottom-nav, top-bar, page-container
├── src/stores/    prediction-prefs.ts       # Zustand: preferred prediction mode (per session)
├── src/lib/
│   ├── supabase/  client, server, admin, types
│   ├── auth.ts    getAuthUser / getCurrentUser / isAdmin
│   ├── groups.ts  server-only data layer (admin client + in-code authz)
│   ├── matches.ts getPredictFeed (matches + own predictions → FeedMatch)
│   ├── predictions.ts  upsertPrediction (server-side kickoff lock)
│   ├── leaderboard-read.ts  getLeaderboard (live ranked aggregation + viewer rank)
│   ├── awards.ts  award defs, lock check, upsert
│   ├── profile.ts  getProfileStats
│   ├── settle.ts  settleMatch (score predictions + rebuild leaderboard)
│   ├── wc2026-fixtures.ts  real group-stage fixtures (source of truth)
│   ├── scoring.ts, leaderboard.ts, api-football.ts, countries.ts, utils.ts
├── scripts/load-fixtures.ts                 # load real group fixtures (Node 24, type-stripping)
├── scripts/seed-matches.mjs                 # knockout TBD placeholders
├── src/types/index.ts
└── tailwind.config.ts
```

**Planned** (target structure in spec §8): `(auth)/login` + onboarding, `src/app/api/…` route
handlers, the remaining `components/{match,leaderboard,groups,awards,profile,onboarding}`,
`src/hooks`, `src/stores`, `vercel.json`.

---

## 8. Build log (newest first)

- **2026-06-28** — **Round-of-32 "new stage" announcement popup.** New centered `Modal` primitive
  (`components/ui/modal.tsx` — portal + scrim + Escape + scroll-lock + scale/fade, the bottom-anchored
  `BottomSheet`'s sibling) and `components/announcements/knockout-announcement.tsx`: a celebratory R32
  modal that **auto-opens once per device** (gated on `localStorage` key `wc-r32-intro-seen-v1`) and
  never again after any close (X / Let's-go / scrim / Esc all mark it read). A floating circular info
  FAB on the lower right, **above the bottom nav** (`bottom-[calc(56px+env(safe-area-inset-bottom)+1rem)]`),
  reopens it anytime. Copy covers extra time → penalties, the Draw=penalties outcome, the optional
  penalty-winner bonus, the team-win-on-pens caveat, and the ×1.5 R32 multiplier (pulled live from
  `STAGE_MULTIPLIERS`). Mounted in `(app)/layout.tsx` so it spans all app pages; separate from the
  existing top-bar "About game" modal. No DB/migration — pure client. `tsc` + `build` green.

- **2026-06-28** — **Knockout prediction & scoring built** (`tsc` + `npm run build` green; **migration
  0004 still needs to be run on the live DB**, like 0003). Round of 32 onward, matches can end in
  90'/120'/penalties, so the prediction model gains a third outcome and a penalty bonus. Landed across
  the migration + `types.ts`, `scoring.ts` (`PEN_BONUS=3`, `isKnockout`, reworked
  `calculatePredictionPoints` to judge on a resolved final non-penalty score + `penalty_winner`),
  `settle.ts` (new `SettleInput` object with ET/penalty fields + validation), `predictions.ts`
  (normalizes `predicted_pen_winner`), both API routes, `/admin/results` (+ `result-entry-list` ET
  checkbox / 120' score / penalty-winner picker), the prediction sheet (outcome stays **"Draw"** to
  match the group stage + an always-visible **Penalty winner** box that stays locked until Draw / a
  level score is picked, with copy explaining the optional bonus), and the display layer (`matches.ts`
  feed, `match-card`, `user-detail` + sheet, `/home` recent results all show "Draw · penalties CODE"
  / "penalties CODE"). **Agreed rules** (full detail in spec **§5.6**): knockout predictions are judged on
  the **final non-penalty score** (120' if extra time, else 90'); Quick mode picks one mutually-exclusive
  outcome `Home win / Away win / Penalties` (the "Penalties" pick reuses `predicted_result = 'draw'`
  internally + relabels in UI); picking a team to *win* scores **0** if they only advance on pens
  (clean exclusive model — signed off); Score mode enters a scoreline judged on the final non-penalty
  score, a level score implying penalties. Penalty-shootout-winner is an optional **bonus** (base
  `PEN_BONUS = 3` × multiplier) available **only** to those who predicted penalties. Base points reuse
  the current live values (`QUICK_CORRECT = 3`, `SCORE_EXACT = 10`, `SCORE_OUTCOME = 2`). **Planned
  build touches:** a migration (matches: `home_score_120 / away_score_120 / went_to_extra_time /
  penalty_winner`; predictions: `predicted_pen_winner`) + `types.ts`, `scoring.ts`, `settle.ts`,
  `predictions.ts`, `/admin/results` (+ its API), and the prediction sheet UI. Group stage is unchanged.

- **2026-06-22** — **Stable prediction sheet + table selector/search.** (1) `BottomSheet` gained a
  `height` prop (cn-merged, defaults to `max-h-[92dvh]`). The prediction sheet now uses a **fixed
  `h-[85dvh]`** with its inner content a `flex h-full flex-col` and the Confirm footer pinned via
  `mt-auto` — so opening the Form&table panel fills reserved space at the bottom instead of pushing the
  sheet's top edge upward (the visual glitch). (2) Table page (`standings-view.tsx`, now a client
  component): added a **sticky group selector** (A–L circles, smooth `scrollIntoView` to each group via
  `id="group-X"` + `scroll-mt`) and a **live search** below it — filters the stacked groups by team
  name/code or group letter as you type, highlights matching rows, and shows an empty state. `tsc` green.
- **2026-06-21** — **Insights polish: sheet height, animation, home wiring, all-groups table.** Four
  fixes: (1) **BottomSheet** now caps at `max-h-[92dvh]` with a `flex-col` layout — drag handle fixed,
  body `flex-1 overflow-y-auto overscroll-contain` — so expanding the Form&table panel scrolls inside
  the sheet instead of growing off the top of the screen. (2) The Form&table dropdown now **animates
  open/closed** (Framer `AnimatePresence` + height/opacity, out-expo easing, reduced-motion aware)
  instead of snapping. (3) Wired insights into the **home "next match"** prediction modal — `home/page`
  loads `getGroupStandings()` and passes `standings` + the feed to `NextMatchCard`, which derives form
  client-side. (4) **Table page now lists every group stacked** (removed the A–L chip selector) — legend
  once at top, then all 12 `GroupTable`s; `StandingsView` is now a pure server component; loading
  skeleton updated to match. `tsc` green.
- **2026-06-20** — **Form & group-table dropdown on predict cards + modal.** Each predict card now has
  a collapsible "Form & table" section (a toggle row *below* the predict button — siblings, since they
  can't nest), and the same panel is embedded in the prediction sheet under the teams. Shows: the
  match's **group standings** (compact mini-table — position/P/GD/Pts, the two playing teams
  highlighted) and **each team's results so far** this WC as W/D/L score chips ("W 2–1 KOR"), newest
  first. New `components/match/match-insights.tsx` (`MatchInsights`, `hasInsights`, pure
  `computeFormByTeam`). Data is free: the predict page now also loads `getGroupStandings()` (passed via
  `MatchFeed`), and form is derived client-side from the feed (which already carries every match) — no
  new API. Knockout matches (no group) show form only. `MatchCard`/`MatchPredictionSheet` insight props
  are optional, so the Results sheet and home "next match" modal still compile unchanged (home modal
  doesn't show insights yet — easy follow-up). `tsc` green.
- **2026-06-20** — **Group Tables page (live standings).** New `/table` route showing every group's
  (A–L) standings, computed live from the `matches` table on each load (`lib/standings.ts`
  `getGroupStandings`) — no cache/cron needed since admins settle scores manually; always reflects the
  latest 90-min results (3-1-0). Group chips select one group at a time; full columns (P W D L GD Pts);
  **full FIFA tiebreakers** (head-to-head pts→GD→goals among tied teams, then overall GD→goals→code);
  qualification shading (top 2 green = advance, 3rd gold = best-third spot, 4th plain) + legend. All
  teams show from day one with zeros. New bottom-nav tab **between Predict and Leaderboard** (table
  icon); nav is now **6 tabs** so "Leaderboard" label shortened to "Boards" to fit 375px. Registered
  `/table` in `middleware.ts` APP_PREFIXES; added `loading.tsx` skeleton. `tsc` green. *(Future ideas:
  tap a team → their fixtures + predict shortcut; "your predicted table vs reality" toggle.)*
- **2026-06-19** — **Developer credit.** New reusable `components/ui/dev-credit.tsx` renders
  "Developed by @samiguish" with the handle linking to `https://t.me/samiguish` (new tab, subtle
  muted footer style, handle in accent green). Placed at the bottom of: the About modal
  (`about-button.tsx`), `/login`, `/onboarding`, the public invite landing `/g/[code]`, and `/profile`.
  `tsc` green.
- **2026-06-17** — **Leaderboard mover indicator (▲/▼/–).** Each all-time-board row now shows whether
  the latest result moved the user up (green up-caret + places), down (red down-caret + places), or
  not at all (muted dash), left of the rank number. Baseline = **rank just before the last settle**:
  `settleMatch` captures `getAllTimeRanks()` before scoring and `rebuildLeaderboardCache(admin,
  previousRanks)` stores it in the new **`leaderboard_cache.previous_rank`** column (migration
  `0003_leaderboard_previous_rank.sql` — **must be run on the live DB**; until then the board still
  works, arrows just stay neutral). `getLeaderboard` diffs current rank vs `previous_rank` and only
  populates `movement` on the **all-time** board (group boards + stage-filtered views stay neutral).
  0-point users, brand-new users (no baseline), and unchanged ranks all read neutral — so a sign-up or
  alphabetical reshuffle among 0-point ties never shows a misleading arrow. UI: `MovementIndicator` in
  `leaderboard-view.tsx`. `tsc` green. **Arrows appear after the first settle following the migration.**
- **2026-06-14** — **Fixed leaderboard not updating after a match settles (1000-row cap).** Root cause:
  `getLeaderboard`/`getGroupLeaderboard` in `lib/leaderboard-read.ts` read the **entire predictions
  table unpaginated**; PostgREST silently truncates any query at **1000 rows** (Supabase default), so
  once total predictions (users × kicked-off matches) crossed ~1000, newly-scored rows fell outside
  the capped read and totals/ranks went stale. The per-user detail sheet was unaffected because it
  filters `.eq("user_id", …)` (small result) — which is why a user could see `points_earned` on the
  game but no change to their total. Classic "worked until the data grew" regression. Fix: added a
  `fetchAll()` helper that pages through in 1000-row chunks via `.range()`, applied to the users +
  matches + predictions reads in both leaderboard functions. All leaderboard surfaces (page,
  `/api/leaderboard`, `/api/leaderboard/top`, group board, profile stats) go through these, so all are
  fixed. `tsc` green. *(Note: `rebuildLeaderboardCache` reads predictions per-user so it was never
  capped; the cache remains correct but is still unused for reads.)*
- **2026-06-14** — **Award picks now decay in value the later you commit (early-caller reward).**
  Three pick tiers before the existing R16-end lock: **group stage (100%) → R32 (75%) → R16 (50%)**,
  applied to every award's base points (winner 50 → 50/37.5/25, etc.). A pick's tier is frozen at its
  last *value change* — derived from the row's `updated_at`, **no migration**. Re-saving the same
  value is a no-op (doesn't bump `updated_at`), so revisiting the page never lowers your tier; you
  can only drop a tier by actually changing the pick in a later round. Tier boundary = **round
  kickoff** (earliest R32 / R16 `kickoff_utc`). New pure module `lib/award-scoring.ts`
  (`PICK_STAGE_MULTIPLIER`, `awardPointsAtStage`, labels) shared by server + client. `lib/awards.ts`
  `getAwards` now returns `picks: Record<type, {value, stage, points}>` + `currentStage`; `upsertAward`
  returns the resolved `{stage, points}`. `/api/awards` echoes them back. UI (`award-cards.tsx`):
  per-card note shows locked tier vs. current value, and a change that would *lower* a locked value
  routes through a **confirm dialog** ("Lock a lower value?") before saving. **Settle caveat:** award
  settling is still unbuilt; when built it must award `awardPointsAtStage(type, pick.stage)` and must
  **not** write `updated_at` on these rows (would re-tier the pick). `tsc` green.
- **2026-06-14** — **Floating-circle animated bottom nav.** Rebuilt `components/layout/bottom-nav.tsx`
  with Framer Motion: a single green circle (`bg-accent-strong` = #19C25E) floats raised above the
  bar and **slides horizontally between tabs on route change** via shared-layout (`layoutId="nav-
  bubble"`) — works for any tab-to-tab jump including skipping several, no manual width math. The
  active icon lifts (`y: -22`) into the circle and turns white (outline→solid crossfade); the
  previous icon sinks back and its label fades in. Spring-based (`stiffness 360 / damping 30 /
  mass 0.8`); `initial={false}` prevents mount flashes; `useReducedMotion` collapses all motion to
  instant. State is driven by `usePathname`; the nav is never remounted on navigation. `tsc` green.
  *(LIFT=22 geometry is reasoned, may want a few px of browser tuning. Page-content fade+rise
  transition — agreed earlier — still pending.)*
- **2026-06-14** — **Fixed the Japan flag everywhere.** Code mismatch, not the image: `countries.ts`
  had Japan as `JAP` while fixtures/DB use the real FIFA code `JPN`, so `getCountryFlagSrc("JPN")`
  missed and fell back to the code chip. Fixed `countries.ts` `JAP`→`JPN`. *(Pending: the same
  `JAP`→`JPN` rename across the 26 Japanese players in `wc-players.json` — used for award-picker
  player flags — was blocked by the Bash safety-classifier outage; run
  `sed -i 's/"code":"JAP"/"code":"JPN"/g' src/lib/wc-players.json`.)*
- **2026-06-14** — **Fixed the half-finished-signup auth trap + landing leaderboard flash.**
  *Auth trap:* picking a Google account writes a Supabase session cookie immediately (in
  `auth/callback`), but with no `public.users` profile yet the user is "authenticated-but-not-
  onboarded." Pressing browser Back doesn't clear that session, so middleware bounced `/login`→
  `/home`→`/onboarding` forever and onboarding had no sign-out — the only escape was clearing
  cookies. Fixes: (1) added a **"Wrong account? Sign out"** control on `/onboarding` (posts to
  `/auth/signout?next=/login`); (2) `/auth/signout` now accepts a safe `?next=/path` redirect
  (defaults to `/`); (3) Google `signInWithOAuth` now sends `queryParams: { prompt: 'select_account' }`
  so the account chooser always appears instead of silently reusing the active Google session.
  *Landing flash:* the `/` "leaderboard peek" initialised state to fake demo rows then swapped in
  real data on fetch — now it starts in a loading state showing **skeleton rows**, with the demo rows
  kept only as a fallback for an empty board / failed request. `tsc --noEmit` green.
- **2026-06-14** — **Fixed slow-feeling page navigation.** Two root causes diagnosed: (1) **no
  `loading.tsx` anywhere** — App Router blocks the screen swap until the server render finishes, so
  tapping a tab left the *old* page on screen (only the thin `TopLoader` moving) until all awaits
  resolved → "nothing is happening" feel; (2) a **waterfall of `supabase.auth.getUser()` calls**
  (each a network round-trip to Supabase auth, ~100–300ms) — middleware + every page's
  `getCurrentUser()` re-validated the token over the network on every navigation. Fixes: added a
  `Skeleton` primitive (`components/ui/skeleton.tsx`) and **`loading.tsx` skeletons** for `home /
  predict / leaderboard / groups / profile` (instant feedback on tap + makes `<Link>` prefetch
  effective on these dynamic routes); switched `lib/auth.ts` `getAuthUser`/`getCurrentUser` from
  `getUser()` to **`getSession()`** (local cookie read, no network) — `middleware.ts` keeps
  `getUser()` as the single token validator, so downstream renders trust the freshly-refreshed
  cookie. Removes ~2 auth round-trips per navigation. `tsc --noEmit` green. *(Deferred: the live
  leaderboard recompute over all users/matches/predictions on every home+leaderboard load — fine at
  MVP scale, revisit via `leaderboard_cache` when counts grow.)*
- **2026-06-13** — **Tap a leaderboard row → user detail sheet.** Both boards (global +
  group) share `LeaderboardView`, so one change covers both: rows are now buttons that open a
  `BottomSheet` (`components/leaderboard/user-detail-sheet.tsx`) showing that user's header
  (flag + @username + country), a 5-up **stat summary** (points / rank / predicted / exact /
  correct), their **award picks** (always public — winner shows flag+name, player awards show
  text), and their **predictions on matches that have kicked off** (spoiler control: picks on
  still-upcoming matches are hidden so they can't be copied). Data layer `src/lib/user-detail.ts`
  (`getUserDetail` — admin client, reuses `getProfileStats`, filters predictions by
  `kickoff_utc <= now`, newest first) behind `GET /api/users/[id]` (auth-gated). Each prediction
  row shows the actual scoreline (90-min for finished, live score for in-play), the user's pick
  (Quick/Score) and a tier-coloured points badge (exact = green, right outcome = gold, live = red
  minute, unsettled = "calculating…"). `tsc` + `build` green. *(Product decisions: locked-matches-
  only spoiler rule, bottom sheet over the board, awards always shown, stat summary.)*
- **2026-06-12** — **Invite landing now explains the game.** Added `components/groups/invite-explainer.tsx`
  — a styled, server-rendered "How it works" section on the public `/g/[code]` page so a first-time
  visitor understands the app without the inviter explaining it (the pitch, Quick vs Score, the points
  table + stage multipliers + 90-min rule, award picks, groups/leaderboard, join-anytime, kickoff lock).
  Restructured the page from vertically-centered to top-aligned scroll, with a primary join CTA up top and
  a secondary one after the explainer. `tsc` + `build` green.
- **2026-06-12** — **Awards, profile stats, admin access, route loader.** Built the **awards** flow:
  `src/lib/awards.ts` (`AWARD_DEFS`, `getAwards`, `areAwardsLocked` = all R16 finished, `upsertAward`),
  `POST /api/awards`, and the `/predict/awards` page — five cards (Winner = compact country picker in a
  bottom sheet, four player awards = free text), each **auto-saves** on select/blur, read-only when
  locked. **Profile** (`/profile`) now shows real stats (points/predictions/exact/correct/rank via
  `getProfileStats` → `getLeaderboard`) + joined date, and an **admin "Enter Results" button** (visible
  only to `isAdmin`) linking to `/admin/results`. Added a self-contained **top progress bar**
  (`components/ui/top-loader.tsx`, mounted in `Providers` under Suspense) that animates on every route
  change — intercepts link clicks + History API, completes on path/search change. Verified award
  upsert/replace + lock state against the live DB. `tsc` + `build` green (awards routes live).
- **2026-06-11** — **Custom invite links for groups.** `CreateGroupForm` now exposes a user-editable invite-link field, normalizes it to a URL-safe path segment, and checks `/api/groups/invite-code-available` before submit. `POST /api/groups` accepts `invite_code`, and `src/lib/groups.ts` now stores the custom value while rejecting taken links with a 409 response. Group invite/share pages continue to read from `groups.invite_code`, so existing invite flows still work.
- **2026-06-10** — **Home dashboard + global leaderboard.** `src/lib/leaderboard-read.ts`
  (`getLeaderboard` — live per-user aggregation from all predictions joined to matches-by-stage via the
  admin client; every user appears with 0 by default, ranked points-desc then username; stage filters
  all/group/r32/r16/qf/sf/final). `GET /api/leaderboard` (paginated + viewer rank). `/leaderboard` page
  + `LeaderboardView` (filter chips, pinned your-rank card, ranked rows, Load more). `/home` dashboard:
  rank + points header, `NextMatchCard` (client, countdown + opens the prediction sheet), recent settled
  results with result-type labels, awards nudge — all derived from `getPredictFeed` + `getLeaderboard`.
  Verified the aggregation against the live DB (two users, 20 vs 5 pts → correct order) then reset.
  `tsc` + `build` green. *(Leaderboard reads compute live, so the board is correct before any
  `leaderboard_cache` exists; the cache is still rebuilt on settle but is no longer the read source.)*
- **2026-06-10** — **Real WC 2026 group-stage fixtures + manual results/settle.** The free
  API tiers don't cover WC 2026, so the publicly-known group schedule is now hand-stored as the source
  of truth in `src/lib/wc2026-fixtures.ts` (12 groups × 6 = **72 matches**: teams w/ FIFA codes, venue,
  city, kickoff in **UTC** — converted from the venue-local times + offsets on the official per-group
  pages, fetched from Wikipedia). `scripts/load-fixtures.ts` (run with Node 24 type-stripping) upserts
  them on `api_id` and removes the old dev fakes. Knockout rounds are now **TBD placeholders** (R32/R16/
  Final) via the trimmed `scripts/seed-matches.mjs`. **Manual score entry / settle** (no live API):
  `src/lib/settle.ts` (`settleMatch` — records the 90-min score, marks finished/settled, scores every
  prediction via `calculatePredictionPoints`, rebuilds `leaderboard_cache`; idempotent), admin-gated
  `POST /api/admin/matches/[id]/result` + `/admin/results` UI (per-match score inputs). Admin gating via
  `isAdmin()` against the `ADMIN_USERNAMES` env. Verified the full settle flow against the live DB
  (predict → settle 2-1 → 5.0 pts/result_correct → reset). 75 matches loaded; `tsc` + `build` green.
- **2026-06-10** — **Built the core prediction loop (`/predict`).** `src/lib/matches.ts`
  (`getPredictFeed` — matches + own predictions via the RLS server client, mapped to a serializable
  `FeedMatch`), `src/lib/predictions.ts` (`upsertPrediction` — re-reads the match and rejects if not
  upcoming / past kickoff → 409 `prediction_window_closed`; normalizes fields to the quick/score CHECK),
  `POST /api/predictions` (upsert on `user_id,match_id`). UI under `components/match/`: `stage-filter`
  (chips), `match-card` (all 8 spec states), `match-prediction-sheet` (Quick W/D/L + Score 0–20, live
  estimate from `pointTiers`, `–` scoreboard inputs, mode pref in Zustand `stores/prediction-prefs`),
  `match-feed` (groups by local date, filters, optimistic update), `predict-tabs`. Rewrote `/predict`;
  added a minimal `/predict/awards` stub so the tab doesn't 404. Added `scripts/seed-matches.mjs` and
  seeded 10 varied-state dev fixtures (upcoming across stages, one live, one finished+settled). Added
  `stageLabel`/`scoreLine` to `utils.ts`. Verified the upsert + quick→score edit + unique constraint
  against the live DB. `tsc` + `build` green (23 routes). *(Note: one build hit a transient `next/font`
  Google-Fonts fetch error — unrelated to app code; a retry was green.)*
- **2026-06-09** — **Group admin controls.** Added `PATCH/DELETE /api/groups/[slug]`,
  `DELETE /api/groups/[slug]/members/[userId]`, `POST /api/groups/[slug]/leave`, and lib mutations
  `updateGroup` / `deleteGroup` / `removeMember` / `leaveGroup` (admin client + in-code authz: admin-only,
  can't remove/transfer the admin, admin must delete rather than leave). New admin-gated
  `/groups/[slug]/settings` page (rename / description / visibility + danger-zone delete). Detail page now
  uses an interactive `MemberList` (admins get a per-member remove control) with a settings gear; non-admins
  get a Leave button. Added a reusable `ui/confirm-dialog` (BottomSheet) for destructive actions. Typed the
  groups UPDATE via `Tables["groups"]["Update"]` (a `Record<string,unknown>` tripped postgrest's strict
  update typing). Verified PATCH-rename, member-removal, and cleanup against the live DB. `tsc` + `build`
  green (22 routes).
- **2026-06-09** — **Built the Groups invite feature (Phase 4 slice).** New: `src/lib/groups.ts`
  (server-only data layer), `POST /api/groups` + `POST /api/groups/join`, components
  `groups/{invite-share-card,create-group-form,join-group-button,join-by-code-form,group-card}`,
  pages `/groups` (list), `/groups/new`, `/groups/[slug]` (member-gated detail), and the **public
  invite landing `/g/[code]`**. Invite link uses the Web Share API with clipboard fallback; the
  shareable URL is `${NEXT_PUBLIC_APP_URL}/g/[invite_code]`. Carried a `?redirect=` target through
  `/login` → `auth/callback` → `/onboarding` so invited signed-out users land back in the group.
  **Key decision:** group reads go through the **service-role admin client with in-code authz**, not
  the RLS server client, because the `group_members` SELECT policy self-references `group_members`
  (Postgres infinite-recursion). Avoided embedded FK joins (hand-authored types carry no relationship
  metadata) — members are fetched + merged in code. Verified the create→add-member→lookup-by-code→
  cascade-delete flow against the live DB via REST (clean, no residue). `tsc` + `build` green (18 routes).
  Deviation from spec §10.9: the invite landing lives at `/g/[code]` (matches the shared link, stays
  outside the `(app)` auth gate) rather than `/groups/[slug]/invite?code=`.
- **2026-06-09** — **Fixed the Supabase typed-client `never` bug; build green again.** Every typed
  query (e.g. `.insert()` in `/api/onboarding`) was resolving to type `never`. Root cause:
  `@supabase/ssr@0.5.2` imports its generic types from `@supabase/supabase-js/dist/module/lib/types`,
  a path that **no longer exists** in the flat bundled `dist/` of `@supabase/supabase-js@2.107` — so
  `GenericSchema` collapsed and the client's schema/relation types degraded to `never`. Diagnosed via
  a type probe (query builder resolved to `PostgrestQueryBuilder<…, never, never, …>`). **Fix: upgraded
  `@supabase/ssr` 0.5.2 → ^0.10.3** (peer dep `supabase-js ^2.105.3`, imports from the package root).
  `tsc --noEmit` + `npm run build` both green (13 routes). Noted Next 16's `middleware`→`proxy`
  file-convention deprecation warning (rename only; not yet actioned).
- **2026-06-08** — **Phase 2 (auth + onboarding) built (code layer).** `/login` (Google OAuth +
  email magic link via `signInWithOtp`, branded, "check your inbox" state); `auth/callback`
  (`exchangeCodeForSession` → onboarding if no profile, else intended page); `auth/signout`;
  two-step `/onboarding` (username with 400ms debounced availability check → country picker over
  `WC_2026_COUNTRIES`); `middleware.ts` (session refresh + guards: app routes→`/login`,
  `/login`→`/home` when authed); `(app)/layout.tsx` now enforces auth + onboarding via redirect;
  `lib/auth.ts` (`getAuthUser`/`getCurrentUser`); API routes `/api/onboarding` (idempotent,
  23505-aware) + `/api/username-available`. (This left the `never` typecheck error fixed on 06-09.)
- **2026-06-08** — **API-Football connected (direct API-Sports, Free plan).** Verified key via
  `/status` (Free, 100/day). Confirmed league id 1 = World Cup. Discovered the **Free plan blocks
  season 2026** (allows 2022–2024) → made `WC_SEASON` env-configurable (`.env.local` = 2022 for dev).
  WC 2022 returns all 64 fixtures. Logged two mapping fixes for later: null team `code`, and the
  `"Group Stage - N"` round format.
- **2026-06-08** — **Migrated Next.js 14.2.35 → 16.2.7** (user chose to stay current after an
  upgrade bumped it). Fix needed was small: `cookies()` is async in Next 15+, so the supabase server
  client is now `async` (`await createClient()`). React 18 still satisfies Next 16's peer range; no
  other breakage (we have no dynamic-route `params` yet). Build green on Turbopack. Also **switched
  the API-Football client to support the direct API-Sports route** (`APISPORTS_KEY` → base
  `v3.football.api-sports.io`, header `x-apisports-key`), preferred over RapidAPI, after the RapidAPI
  listing proved unreachable. Same `/v3` schema, so the mapper is unchanged.
- **2026-06-07** — **Phase 3 (UI primitives + app shell) done.** Built `components/ui`: `button`
  (variants/sizes/loading), `input` (label/hint/error/slot), `badge` + `LiveDot`, `spinner`,
  `bottom-sheet` (Framer Motion drag-to-dismiss, reduced-motion + scroll-lock + Esc), `flag-image`
  (plain `<img>` + code fallback), `empty-state`. Built `components/layout`: `bottom-nav` (5 tabs,
  active via `usePathname`, solid/outline icon swap), `top-bar`, `page-container`. Added `Providers`
  (TanStack Query) to the root layout. Stood up `(app)/layout.tsx` + 5 navigable stub pages.
  Refactored the landing to use the shared primitives and navigate into the shell. `.env.local`
  created from provided keys (Supabase project `vwouvnexxusrttnltxkj`). Build green: 6 static routes.
- **2026-06-07** — **Phase 1 (backend backbone), code layer done.** Installed all remaining deps.
  Wrote the schema migration with added `WITH CHECK` policies + `current_app_user_id()`. Added
  Supabase clients, `types.ts`, and ported `scoring`/`leaderboard`/`api-football`/`countries` libs.
- **2026-06-07** — Documentation pass: updated spec §3 to the implemented Kickoff tokens + added a
  status banner; created this `PROJECT_SUMMARY.md`.
- **2026-06-07** — Built the **Kickoff design foundation**: `globals.css` tokens, `tailwind.config.ts`
  mappings, Barlow fonts + mobile viewport in `layout.tsx`, `cn()` util, and a showcase landing page.
  Verified with `tsc --noEmit` and `npm run build` (both green). Chose Kickoff direction (dark
  green/gold duotone, single theme) over "Stadium" and "Pitch Night" via the design skills.
- **2026-06-07** — Installed design skills: `frontend-design` (personal skill) and `ui-ux-pro-max`
  (plugin via marketplace). Scaffolded the Next.js 14 app (`create-next-app@14`); added `clsx` +
  `tailwind-merge`.

---

## 9. Roadmap / plan

Phased so each step is independently shippable and buildable. Check items off as completed.

**Phase 0 — Foundation** ✅ *done*
- [x] Scaffold, design tokens, fonts, landing page, build green.

**Phase 1 — Backend backbone**
- [x] Install remaining deps (Supabase, TanStack Query, Zustand, RHF, Zod, Framer Motion, date-fns, supabase CLI).
- [x] Write the schema migration (`supabase/migrations/0001_init.sql`) with RLS + WITH CHECK + indexes + realtime.
- [x] Add browser/server/admin Supabase clients + hand-authored `types.ts`.
- [x] Port `scoring.ts`, `leaderboard.ts`, `api-football.ts`, `countries.ts`; extend `utils.ts`; add `.env.example`.
- [ ] **(needs user)** Create a Supabase project; run the migration; regenerate `types.ts` via `supabase gen types`.
- [ ] **(needs user)** Create `.env.local` from `.env.example` with real Supabase + RapidAPI keys.

**Phase 2 — Auth + onboarding** ✅ *code done (needs live Supabase to exercise)*
- [x] Supabase Auth (Google OAuth + email magic link), `/login`, `auth/callback`, `auth/signout`, `middleware.ts`.
- [x] Two-step onboarding (debounced username availability check, country picker), `POST /api/onboarding` creates the `users` row; `(app)` layout enforces it.

**Phase 3 — Core prediction loop**
- [x] Shared UI primitives: button, input, badge, spinner, bottom-sheet, flag-image, empty-state.
- [x] App shell: `(app)/layout.tsx`, bottom-nav, top-bar, page-container, Providers, 5 navigable stub pages.
- [x] `/predict` feed (match cards, all 8 states), stage filter chips, prediction bottom sheet
      (Quick + Score modes, live point estimate), `POST /api/predictions` with server-side lock.
      *(PUT folded into POST upsert; realtime live-score updates deferred to Phase 5.)*
- [x] `/home` dashboard (rank, next match, recent results, awards nudge).

**Phase 4 — Awards, leaderboard, groups, profile**
- [x] Awards page + `/api/awards` (lock when all R16 finished).
- [x] Global leaderboard (live-aggregated, stage filters, your-rank card, paginated). *(Group leaderboard + "my country fans" filter still TBD.)*
- [x] Groups: create/join/invite (Web Share API), group detail, **admin controls (settings/rename/visibility, delete, remove member), leave group.**
- [x] Profile (own): identity, stats, admin entry, sign out. *(Public `/profile/[username]` + prediction history still TBD.)*

**Phase 5 — Live + automation**
- [ ] `vercel.json` crons: sync-fixtures, sync-live, settle-matches (CRON_SECRET auth).
- [ ] Supabase Realtime hook wired into the authenticated layout.

**Phase 6 — Polish & ship**
- [ ] Empty/loading/error states, reduced-motion + a11y pass, 375px + landscape testing.
- [ ] Run `/code-review` and `/security-review`; deploy to Vercel.

---

## 10. Key decisions & rationale (decision log)

| Decision | Rationale |
|---|---|
| **Knockout = clean exclusive outcome model** (`Home win / Away win / Penalties`, judged on final non-penalty score; team-win pick = 0 if they only win on pens; pen-winner is a bonus only for penalties-pickers) — signed off 2026-06-28 | Knockout matches always have a winner, so "draw" becomes "goes to penalties". An exclusive model has no overlapping picks and extends the group-stage H/D/A cleanly; "who advances" was rejected as too coarse (no place for the shootout bonus). Full rules in spec §5.6. |
| **Kickoff theme** (dark green/gold duotone, single theme) over Stadium (light) / Pitch Night (minimal) | User wanted "clean, fun, modern, mobile-first". Keeps the spec's dark base (flags pop) + adds the engine's recommended vibrant energy. Single theme = faster, sharper, no double contrast testing. |
| **Kept Barlow / Barlow Condensed** | Both the spec and the `ui-ux-pro-max` engine independently picked it as the canonical sports/competition pairing; it's characterful (passes the anti-slop test). |
| **Dropped purple** despite engine offering it | `frontend-design` flags purple gradients as the #1 AI-slop cliché. |
| **Moved to Next.js 16.2.7** (from 14.2.35) | Scaffolded on 14 (spec target), but an upgrade bumped it to 16; user chose 2026-06-08 to stay current. Migration cost was tiny (async `cookies()`). Convention: `await` request APIs. |
| **API-Football via direct API-Sports** (not RapidAPI) | RapidAPI listing was unreachable; direct route is free (100/day, no card) with the identical `/v3` schema. Client supports both, prefers `APISPORTS_KEY`. |
| **Upgraded `@supabase/ssr` 0.5.2 → ^0.10.3** | 0.5.2 imported types from `supabase-js/dist/module/lib/types`, a path dropped in supabase-js 2.x's bundled `dist/`, which silently collapsed the typed client to `never`. 0.10.x imports from the package root and peer-matches `supabase-js ^2.105.3`. Pin ssr ≥0.10 whenever supabase-js is on the bundled `dist/` layout. |
| **Group reads via service-role admin client (`lib/groups.ts`), authz in code** | The `group_members` SELECT RLS policy self-references `group_members` → Postgres infinite-recursion. Until a SECURITY DEFINER `is_group_member()` replaces it, the admin client (RLS-bypassing, server-only) is the recursion-free path; every helper filters by the acting user's id. Joins also need it (a non-member can't SELECT a private group under RLS). |
| **Invite landing at `/g/[code]`, not `/groups/[slug]/invite`** | It must be public, but anything under `(app)/` inherits the auth-gate layout, and splitting `groups/[slug]` across two route groups conflicts. `/g/[code]` is outside the gated prefixes, matches the shared link exactly, and needs no middleware change. |
| **`globals.css` in `src/app/`** (not `src/styles/`) | App-Router scaffold default; spec §3 text updated to match. |
| **Canonical spec lives in-repo** | Was duplicated in parent `Coding/`; in-repo copy travels with git. Parent copy is now stale → delete it. |

---

## 11. Environment & external setup needed (for Phase 1+)

`.env.local` (see spec §13 for the template):
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `APISPORTS_KEY` (API-Football, direct route — **preferred**) **or** `RAPIDAPI_KEY` (RapidAPI route)
- `CRON_SECRET` (random 32-char), `NEXT_PUBLIC_APP_URL`

External accounts required: a **Supabase** project and a **RapidAPI / API-Football** subscription.
The service-role key is used **only** in cron routes (`src/lib/supabase/admin.ts`), never client-side.

---

## 12. Known gaps, risks & open questions

- **48-team list incomplete** — `WC_2026_COUNTRIES` in the spec has 34/48; the rest come from
  API-Football once fixtures are confirmed (`sync-fixtures` cron is the source of truth).
- **API-Sports Free plan only covers seasons 2022–2024** — season **2026 needs a paid plan** (~$19/mo
  Pro). Dev runs on `WC_SEASON=2022` (WC Qatar, 64 fixtures, full schema verified); flip the env to
  `2026` in production after upgrading. League id 1 = "World Cup" confirmed.
- **Team `code` is null** for national teams in the API response (verified on WC 2022). The mapper's
  name-slice fallback is wrong for multi-word names ("United States" → "UNI"). **TODO:** add a proper
  name→FIFA-code map before wiring the fixtures sync.
- **Group round format is `"Group Stage - N"`** (matchday), not `"Group Stage - Group A"` — the spec's
  `group_label` extraction in `mapFixtureToMatch` needs reworking to derive the actual group letter.
- **`predictions` RLS hardened** — migration adds `WITH CHECK` on insert/update (gap from spec closed).
- **Settle + leaderboard rebuild is O(users × matches)** — fine for MVP, revisit for scale.
- **Award player names** are free text; correct values entered manually at settle time (spec §14).
- **`settings.json` contains a plaintext API key** (freemodel proxy) — fine locally, don't commit/share.
- **Next 16 deprecates the `middleware` file convention** in favour of `proxy` (build warns). It still
  works; rename `src/middleware.ts` → `src/proxy.ts` (and the exported fn) before the convention is removed.
- **Auth/onboarding is unexercised in the browser** — all flows compile and build; the DB layer is live,
  but OAuth (Google provider currently disabled), magic link, and the `users` insert haven't been clicked
  through end-to-end. (Google sign-in returns "provider not enabled" until it's configured in Supabase.)
- **`group_members` SELECT RLS policy is self-referential** → Postgres infinite-recursion if used directly.
  Worked around by reading groups via the admin client (`lib/groups.ts`) with in-code authz. **Proper fix:**
  add a `SECURITY DEFINER` `public.is_group_member(group_id)` and rewrite the policy to call it, then the
  RLS server client can be used for group reads. Do this before any client-side group_members queries.
- **Groups feature gaps:** the in-group leaderboard (needs `leaderboard_cache` populated — no settled
  matches yet) and "your rank in group" on cards are still TBD. Admin controls (settings/rename/visibility,
  delete, remove member) and leave-group are **done**. No RLS DELETE/UPDATE-for-members policies exist for
  these — they're enforced via the admin client + in-code authz in `lib/groups.ts` (admin-only; the admin
  can't be removed and must delete rather than leave). Invite landing for a brand-new user routes through
  onboarding then into the group; existing-user join is direct.
- **`VisibilityOption` is duplicated** in `create-group-form` and `group-settings-form` — extract to a
  shared component if a third use appears (left inline for now; the forms may diverge).
- **Match data is the real WC 2026 group stage, stored locally** (not API-synced — the 2026 season is
  paid-only on every provider). Source of truth: `src/lib/wc2026-fixtures.ts` (72 matches, compiled from
  Wikipedia per-group pages, kickoffs converted to UTC). Re-load anytime with `node scripts/load-fixtures.ts`.
  **Knockout rounds are TBD placeholders** (R32/R16/Final, real round dates, teams = "TBD") via
  `scripts/seed-matches.mjs` — to be filled once the bracket is known.
- **No live scores.** There's no live API, so match results are entered **manually** by an admin at
  `/admin/results`, which settles predictions + rebuilds the leaderboard. Live/in-play minute updates and
  auto-settle crons (Phase 5) are out until a paid API is added; the card "live" state still renders if a
  match is ever marked live. Admins are listed in `ADMIN_USERNAMES` (env) — set it in `.env.local`.
- **Predict card states 5/6 (points) light up after an admin settles a match;** state 8 ("calculating")
  is effectively skipped since settle is synchronous.
- **Award settling is not built.** Players make award picks and they lock when R16 finishes, but there's
  no path yet to enter the official winners and award `AWARD_POINTS` — that's manual/TBD (spec §14). Until
  then award picks contribute 0 to leaderboard totals.

---

## 13. Reference

- **Spec:** `worldcup-predictor-spec.md` (product, schema, scoring, API, pages, all detail).
- **Design skills:** `frontend-design` (personal), `ui-ux-pro-max` (plugin). The engine generator:
  `python scripts/search.py "<keywords>" --design-system` from the plugin's
  `src/ui-ux-pro-max/` dir.
- **Agent memory:** design direction + skills usage are saved under the session memory dir so they
  persist across sessions.
