# World Cup Predictor 2026 — Full Product Specification

> **Status (2026-06-07):** This is the authoritative product/design spec. Build progress, the
> phased roadmap, the repository map, and the running decision log live in
> **[`PROJECT_SUMMARY.md`](./PROJECT_SUMMARY.md)** — read that first for the current state.
>
> **Design direction:** The app now uses the **"Kickoff"** theme — a refinement of the original
> dark spec into a green + gold duotone with bento layout and glow depth, chosen via the
> `frontend-design` and `ui-ux-pro-max` skills. Section 3 below reflects the *implemented* tokens.
> This canonical copy lives inside the repo (`worldcup-predictor/worldcup-predictor-spec.md`).

## 1. Project Overview

A mobile-first web application for predicting the 2026 FIFA World Cup. Users predict match results or exact scores, make tournament award picks, join friend groups, and compete on leaderboards. The aesthetic is dark, clean, and football-focused — no emojis anywhere in the UI. All interactions are optimised for one-handed phone use.

**Core rules:**
- Any user can join at any time — even during the Final — and predict any match that has not yet kicked off
- Predictions lock exactly at match kickoff time
- Two prediction modes: Quick (W/D/L, 5 pts) and Score (exact scoreline, risk/reward)
- **Group stage:** score predictions are judged on 90-minute scores only — extra time and penalties do not apply (there is none)
- **Knockout stage (R32 onward):** matches can end in 90', extra time (120'), or penalties. Predictions are judged on the **final non-penalty score** (120' if extra time was played, else 90'), where a `Draw` means "goes to penalties", plus an optional penalty-winner bonus. Full rules in §5.6
- Tournament award predictions lock when the last Round of 16 match ends
- Points scale via stage multipliers in knockout rounds

---

## 2. Tech Stack

```
Framework:        Next.js 16 (App Router, Turbopack, TypeScript strict mode)
                  [migrated from 14; request APIs cookies()/headers()/params are async]
Styling:          Tailwind CSS v3 + CSS custom properties in globals.css
Database:         Supabase (PostgreSQL)
Auth:             Supabase Auth (Google OAuth + Email magic link)
Realtime:         Supabase Realtime (live score subscriptions)
Football data:    API-Football v3 via RapidAPI
Cron jobs:        Vercel Cron Jobs (vercel.json)
State:            Zustand v4 (client state only, e.g. prediction sheet open/closed)
Data fetching:    TanStack Query v5 (server state, caching)
Forms:            React Hook Form v7 + Zod v3
Animations:       Framer Motion v11 (minimal — sheet open/close, point reveal)
Hosting:          Vercel
Storage:          Supabase Storage (user avatars)
Date handling:    date-fns v3
```

**Key `package.json` dependencies:**
```json
{
  "dependencies": {
    "next": "16.2.x",
    "react": "18.x",
    "react-dom": "18.x",
    "@supabase/supabase-js": "^2.43.0",
    "@supabase/ssr": "^0.3.0",
    "@tanstack/react-query": "^5.40.0",
    "zustand": "^4.5.0",
    "react-hook-form": "^7.51.0",
    "zod": "^3.23.0",
    "framer-motion": "^11.2.0",
    "date-fns": "^3.6.0",
    "tailwindcss": "^3.4.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.3.0"
  },
  "devDependencies": {
    "@types/node": "20.x",
    "@types/react": "18.x",
    "typescript": "5.x",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "supabase": "^1.170.0"
  }
}
```

---

## 3. Design System

### 3.0 Design Direction — "Kickoff" (implemented)

The design direction was finalised using two skills: **`frontend-design`** (anti-"AI-slop"
aesthetic philosophy) and **`ui-ux-pro-max`** (a design-intelligence engine). The engine
independently recommended a **"Vibrant & Block-based"** style and the **Barlow Condensed / Barlow**
pairing for this product type (sports / competition). We chose the **"Kickoff"** direction:

- **Single dark theme** (no light/dark toggle) — sleek, makes flags and scores pop.
- **Green + gold duotone** — neon pitch green `#2DE371` for primary actions / live / selected;
  electric gold `#FFB020` for points, awards, and the #1 rank.
- **Bento / block layout** with **glow** as the signature depth cue.
- **No purple / purple gradients** (flagged as the #1 AI-slop cliché) and **no emojis** anywhere.

> Two alternatives were rejected: "Stadium" (vibrant *light* theme) and "Pitch Night"
> (minimal, spec-faithful single-green dark). The decision is recorded in `PROJECT_SUMMARY.md`.

### 3.1 Colours

Define all colours as CSS custom properties in **`src/app/globals.css`** (the App-Router scaffold
puts globals here, not `src/styles/`). Never hardcode hex values in components — always use these
variables via the Tailwind utilities. These are the **implemented Kickoff tokens**:

```css
:root {
  /* Backgrounds — near-black with a faint pitch-green tint */
  --color-bg:            #0B0F0C;   /* page background */
  --color-surface:       #131A15;   /* cards, sheets */
  --color-surface-2:     #1A241D;   /* elevated cards */
  --color-surface-3:     #233026;   /* inputs, highest elevation */

  /* Borders */
  --color-border:        rgba(255,255,255,0.07);
  --color-border-strong: rgba(255,255,255,0.13);

  /* Text */
  --color-text:          #F2F5F3;   /* primary, slightly warm white */
  --color-text-2:        #8B968E;   /* secondary labels */
  --color-text-3:        #56615A;   /* disabled, placeholders */

  /* Accent — neon pitch green (primary actions, live, selected) */
  --color-accent:        #2DE371;
  --color-accent-strong: #19C25E;   /* pressed / hover */
  --color-accent-dim:    rgba(45,227,113,0.12);
  --color-accent-ring:   rgba(45,227,113,0.45);

  /* Gold — electric gold (points, trophies, awards, #1 rank) */
  --color-gold:          #FFB020;
  --color-gold-strong:   #E69505;
  --color-gold-dim:      rgba(255,176,32,0.12);

  /* Semantic */
  --color-danger:        #FF4D4D;
  --color-danger-dim:    rgba(255,77,77,0.12);
  --color-warning:       #F5A623;
  --color-warning-dim:   rgba(245,166,35,0.12);
  --color-live:          #FF4D4D;   /* red pulsing dot for live matches */

  /* Points tiers */
  --color-pts-high:      #2DE371;   /* exact score */
  --color-pts-mid:       #FFB020;   /* right outcome, wrong score */
  --color-pts-zero:      #56615A;   /* no points */

  /* Glow — the signature Kickoff depth cue */
  --glow-green: 0 0 0 1px var(--color-accent-dim), 0 8px 28px -8px rgba(45,227,113,0.45);
  --glow-gold:  0 0 0 1px var(--color-gold-dim), 0 8px 28px -8px rgba(255,176,32,0.40);
  --glow-soft:  0 8px 30px -12px rgba(0,0,0,0.6);
}
```

The body also paints a subtle fixed radial "pitch-light" atmosphere (green + gold) behind all
content, and `globals.css` defines `.font-score`, `live-pulse`/`rise` keyframes, a
`prefers-reduced-motion` guard, safe-area helpers, and a themed scrollbar.

`tailwind.config.ts` exposes these as utilities — note the nested `accent`/`gold` scales and the
glow shadows:
```ts
theme: {
  extend: {
    colors: {
      bg: 'var(--color-bg)', surface: 'var(--color-surface)',
      s2: 'var(--color-surface-2)', s3: 'var(--color-surface-3)',
      accent: { DEFAULT: 'var(--color-accent)', strong: 'var(--color-accent-strong)', dim: 'var(--color-accent-dim)' },
      gold:   { DEFAULT: 'var(--color-gold)',   strong: 'var(--color-gold-strong)',   dim: 'var(--color-gold-dim)' },
      danger: { DEFAULT: 'var(--color-danger)', dim: 'var(--color-danger-dim)' },
      warning:{ DEFAULT: 'var(--color-warning)',dim: 'var(--color-warning-dim)' },
      live: 'var(--color-live)',
      text: 'var(--color-text)', t2: 'var(--color-text-2)', t3: 'var(--color-text-3)',
      border: 'var(--color-border)', 'border-s': 'var(--color-border-strong)',
      'pts-high': 'var(--color-pts-high)', 'pts-mid': 'var(--color-pts-mid)', 'pts-zero': 'var(--color-pts-zero)',
    },
    fontFamily: { sans: ['var(--font-barlow)', ...], condensed: ['var(--font-condensed)', ...] },
    boxShadow: { 'glow-green': 'var(--glow-green)', 'glow-gold': 'var(--glow-gold)', soft: 'var(--glow-soft)' },
    scale: { '98': '0.98', '97': '0.97' },
  }
}
```

### 3.2 Typography

Install via `next/font/google` in `src/app/layout.tsx`:
- **Barlow** — weights 400, 500, 700 — body text, labels, UI
- **Barlow Condensed** — weights 700, 800 — scores, large numbers, stage labels

```tsx
import { Barlow, Barlow_Condensed } from 'next/font/google'

const barlow = Barlow({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-barlow',
})

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-condensed',
})
```

Apply both font variables to `<html>` and define in CSS:
```css
body {
  font-family: var(--font-barlow), system-ui, sans-serif;
  background: var(--color-bg);
  color: var(--color-text);
  -webkit-font-smoothing: antialiased;
}

.font-score {
  font-family: var(--font-condensed), sans-serif;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}
```

### 3.3 Spacing & Layout

- Base unit: 4px
- Page horizontal padding: 16px (mobile), 24px (≥768px)
- Max content width: 480px centred (keeps it phone-column even on desktop)
- Bottom navigation bar height: 56px
- Top bar height: 52px
- iOS safe area: `padding-bottom: env(safe-area-inset-bottom)` on bottom nav
- Minimum touch target: 44×44px on all interactive elements

### 3.4 Component Patterns

**Cards:** `bg-surface rounded-2xl border border-border p-4`
**Elevated cards:** `bg-s2 rounded-2xl border border-border`
**Glow card (live / featured):** `bg-surface rounded-3xl border border-border-s shadow-glow-green`
**Inputs:** `bg-s3 rounded-xl border border-border-s px-4 py-3 text-text placeholder-t3 focus:border-accent focus:outline-none`
**Primary button:** `bg-accent text-bg font-bold rounded-xl py-3.5 w-full text-center shadow-glow-green active:scale-98 hover:bg-accent-strong transition-transform`
**Ghost button:** `bg-transparent border border-border-s text-text rounded-xl py-3.5 px-5 hover:bg-s2 active:scale-98`
**Badge/pill:** `text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-wide`
**Points badge:** exact → `bg-accent-dim text-pts-high`; partial → `bg-gold-dim text-pts-mid`; zero → `text-pts-zero`

### 3.5 Match Status Colours

- Upcoming: no indicator
- Live: red pulsing dot + `text-[var(--color-live)]` time label
- Finished: `text-t2` muted

### 3.6 Stage Labels

Display stages exactly as:
- `group` → "Group [Letter]"
- `r32` → "Round of 32"
- `r16` → "Round of 16"
- `qf` → "Quarter Final"
- `sf` → "Semi Final"
- `third_place` → "Third Place"
- `final` → "Final"

---

## 4. Database Schema

All tables in Supabase PostgreSQL. Run as a single migration. Enable Row Level Security on every table.

```sql
-- ─── Extensions ─────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── USERS ──────────────────────────────────────────────────────
CREATE TABLE public.users (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id          UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  username         TEXT UNIQUE NOT NULL CHECK (length(username) BETWEEN 3 AND 20 AND username ~ '^[a-zA-Z0-9_]+$'),
  display_name     TEXT,
  avatar_url       TEXT,
  favorite_country TEXT NOT NULL,       -- FIFA country code e.g. 'BRA', 'ETH', 'USA'
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ─── MATCHES ─────────────────────────────────────────────────────
CREATE TABLE public.matches (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  api_id          INTEGER UNIQUE NOT NULL,    -- API-Football fixture ID
  home_team       TEXT NOT NULL,              -- Full name e.g. "Brazil"
  home_code       TEXT NOT NULL,              -- 3-letter code e.g. "BRA"
  home_flag       TEXT NOT NULL,              -- URL to flag image from API
  away_team       TEXT NOT NULL,
  away_code       TEXT NOT NULL,
  away_flag       TEXT NOT NULL,
  kickoff_utc     TIMESTAMPTZ NOT NULL,
  stage           TEXT NOT NULL CHECK (stage IN ('group','r32','r16','qf','sf','third_place','final')),
  group_label     TEXT,                       -- 'A'..'L' for group stage, NULL for knockout
  venue           TEXT,
  city            TEXT,
  status          TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming','live','finished')),
  home_score      INTEGER,                    -- NULL until kickoff
  away_score      INTEGER,
  home_score_90   INTEGER,                    -- Score at 90 min — used for scoring predictions
  away_score_90   INTEGER,
  live_minute     INTEGER,                    -- Current match minute if live
  is_settled      BOOLEAN DEFAULT FALSE,      -- TRUE once points have been calculated
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── PREDICTIONS ─────────────────────────────────────────────────
CREATE TABLE public.predictions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  match_id         UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  mode             TEXT NOT NULL CHECK (mode IN ('quick','score')),
  -- quick mode: one of 'home', 'draw', 'away'
  predicted_result TEXT CHECK (predicted_result IN ('home','draw','away')),
  -- score mode: both required
  predicted_home   SMALLINT CHECK (predicted_home >= 0 AND predicted_home <= 20),
  predicted_away   SMALLINT CHECK (predicted_away >= 0 AND predicted_away <= 20),
  -- settled fields (populated by cron after match finishes)
  points_earned    NUMERIC(6,1),              -- NULL until settled
  result_correct   BOOLEAN,
  score_exact      BOOLEAN,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, match_id),
  -- Constraint: quick mode must have predicted_result, score mode must have both scores
  CHECK (
    (mode = 'quick' AND predicted_result IS NOT NULL AND predicted_home IS NULL AND predicted_away IS NULL)
    OR
    (mode = 'score' AND predicted_home IS NOT NULL AND predicted_away IS NOT NULL AND predicted_result IS NULL)
  )
);

-- ─── AWARD PREDICTIONS ───────────────────────────────────────────
CREATE TABLE public.award_predictions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  award_type      TEXT NOT NULL CHECK (award_type IN ('winner','best_player','golden_boot','top_assist','golden_glove','best_young')),
  -- For 'winner': FIFA country code (e.g. 'BRA')
  -- For player awards: player name string (e.g. "Kylian Mbappé")
  predicted_value TEXT NOT NULL,
  points_earned   INTEGER DEFAULT 0,
  is_settled      BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, award_type)
);

-- Award points reference (enforced in application logic, not DB):
-- winner: 50 pts
-- best_player: 50 pts   (Golden Ball — added 2026-06-28)
-- golden_boot: 25 pts
-- top_assist: 20 pts
-- golden_glove: 15 pts
-- best_young: 15 pts

-- ─── GROUPS ──────────────────────────────────────────────────────
CREATE TABLE public.groups (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 40),
  slug         TEXT UNIQUE NOT NULL,          -- URL-safe, auto-generated from name + random suffix
  invite_code  TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(6), 'hex'), -- 12-char hex
  admin_id     UUID NOT NULL REFERENCES public.users(id),
  is_public    BOOLEAN DEFAULT FALSE,
  description  TEXT CHECK (length(description) <= 200),
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ─── GROUP MEMBERS ───────────────────────────────────────────────
CREATE TABLE public.group_members (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id   UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  joined_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);

-- ─── LEADERBOARD CACHE ───────────────────────────────────────────
-- Rebuilt after every match settles. Used for fast leaderboard reads.
CREATE TABLE public.leaderboard_cache (
  user_id           UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  total_points      NUMERIC(10,1) DEFAULT 0,
  match_points      NUMERIC(10,1) DEFAULT 0,
  award_points      INTEGER DEFAULT 0,
  predictions_made  INTEGER DEFAULT 0,
  correct_results   INTEGER DEFAULT 0,
  exact_scores      INTEGER DEFAULT 0,
  last_updated      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────────
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.award_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard_cache ENABLE ROW LEVEL SECURITY;

-- Users: anyone can read, only owner can write
CREATE POLICY "Users are publicly readable" ON public.users FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = auth_id);

-- Matches: publicly readable, only service role can write
CREATE POLICY "Matches are publicly readable" ON public.matches FOR SELECT USING (true);

-- Predictions: users see their own; groups handled via API
CREATE POLICY "Users manage own predictions" ON public.predictions
  USING (user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid()));

-- Award predictions: same
CREATE POLICY "Users manage own award predictions" ON public.award_predictions
  USING (user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid()));

-- Groups: public groups readable by all; private only by members
CREATE POLICY "Public groups readable" ON public.groups FOR SELECT
  USING (is_public = true OR admin_id = (SELECT id FROM public.users WHERE auth_id = auth.uid()));

-- Group members: readable if you're a member
CREATE POLICY "Group members readable by members" ON public.group_members FOR SELECT
  USING (user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())
    OR group_id IN (SELECT group_id FROM public.group_members WHERE user_id = (SELECT id FROM public.users WHERE auth_id = auth.uid())));

-- Leaderboard cache: publicly readable
CREATE POLICY "Leaderboard is public" ON public.leaderboard_cache FOR SELECT USING (true);

-- ─── INDEXES ─────────────────────────────────────────────────────
CREATE INDEX idx_matches_kickoff ON public.matches(kickoff_utc);
CREATE INDEX idx_matches_status ON public.matches(status);
CREATE INDEX idx_matches_stage ON public.matches(stage);
CREATE INDEX idx_predictions_user ON public.predictions(user_id);
CREATE INDEX idx_predictions_match ON public.predictions(match_id);
CREATE INDEX idx_leaderboard_points ON public.leaderboard_cache(total_points DESC);
CREATE INDEX idx_group_members_group ON public.group_members(group_id);
CREATE INDEX idx_group_members_user ON public.group_members(user_id);

-- ─── REALTIME ────────────────────────────────────────────────────
-- Enable realtime on matches (for live score updates) and leaderboard_cache
ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;
ALTER PUBLICATION supabase_realtime ADD TABLE public.leaderboard_cache;
```

---

## 5. Business Logic & Scoring

### 5.1 Stage Multipliers

```typescript
// src/lib/scoring.ts

export const STAGE_MULTIPLIERS: Record<string, number> = {
  group:       1.0,
  r32:         1.5,
  r16:         2.0,
  qf:          3.0,
  sf:          4.0,
  third_place: 2.0,
  final:       5.0,
};

export const AWARD_POINTS: Record<string, number> = {
  winner:       50,
  best_player:  50,
  golden_boot:  25,
  top_assist:   20,
  golden_glove: 15,
  best_young:   15,
};
```

### 5.2 Score Prediction Scoring

```typescript
type MatchResult = 'home' | 'draw' | 'away';

function getResult(home: number, away: number): MatchResult {
  if (home > away) return 'home';
  if (home < away) return 'away';
  return 'draw';
}

export function calculatePredictionPoints(
  prediction: {
    mode: 'quick' | 'score';
    predicted_result?: string;
    predicted_home?: number;
    predicted_away?: number;
  },
  match: {
    stage: string;
    home_score_90: number;  // score AT 90 MIN — extra time ignored
    away_score_90: number;
  }
): { points: number; result_correct: boolean; score_exact: boolean } {
  const multiplier = STAGE_MULTIPLIERS[match.stage] ?? 1;
  const actualResult = getResult(match.home_score_90, match.away_score_90);

  if (prediction.mode === 'quick') {
    const correct = prediction.predicted_result === actualResult;
    return {
      points: correct ? Math.round(5 * multiplier * 10) / 10 : 0,
      result_correct: correct,
      score_exact: false,
    };
  }

  // Score mode
  const predHome = prediction.predicted_home!;
  const predAway = prediction.predicted_away!;
  const exactMatch =
    predHome === match.home_score_90 && predAway === match.away_score_90;
  const predResult = getResult(predHome, predAway);
  const resultCorrect = predResult === actualResult;

  if (exactMatch) {
    return {
      points: Math.round(20 * multiplier * 10) / 10,
      result_correct: true,
      score_exact: true,
    };
  } else if (resultCorrect) {
    return {
      points: Math.round(3 * multiplier * 10) / 10,
      result_correct: true,
      score_exact: false,
    };
  } else {
    return { points: 0, result_correct: false, score_exact: false };
  }
}
```

### 5.3 Points Summary (reference)

| Prediction | Condition | Points (group stage) | Points (Final) |
|---|---|---|---|
| Quick — correct outcome | W/D/L matches | 5 | 25 |
| Score — exact | Score matches 90-min result | 20 | 100 |
| Score — right outcome, wrong score | Outcome only correct | 3 | 15 |
| Score — wrong outcome | — | 0 | 0 |
| Award — tournament winner | — | 50 | — |
| Award — golden boot | — | 25 | — |
| Award — top assister | — | 20 | — |
| Award — golden glove | — | 15 | — |
| Award — best young player | — | 15 | — |

### 5.4 Award Prediction Lock

Awards lock when the last Round of 16 match status becomes `finished`. A Supabase database function checks: if all R16 matches are finished AND award predictions are not yet locked, trigger a lock. The API handles this by refusing new award prediction writes once all r16 matches are settled.

```typescript
// In award prediction API route:
async function areAwardsLocked(supabase: SupabaseClient): Promise<boolean> {
  const { data } = await supabase
    .from('matches')
    .select('status')
    .eq('stage', 'r16');
  
  if (!data || data.length === 0) return false;
  return data.every(m => m.status === 'finished');
}
```

### 5.5 Leaderboard Rebuild

After each match settles, run a rebuild of `leaderboard_cache`:

```typescript
// src/lib/leaderboard.ts
export async function rebuildLeaderboardCache(supabaseAdmin: SupabaseClient) {
  const { data: users } = await supabaseAdmin.from('users').select('id');

  for (const user of users ?? []) {
    const { data: preds } = await supabaseAdmin
      .from('predictions')
      .select('points_earned, result_correct, score_exact')
      .eq('user_id', user.id)
      .not('points_earned', 'is', null);

    const { data: awards } = await supabaseAdmin
      .from('award_predictions')
      .select('points_earned')
      .eq('user_id', user.id);

    const matchPoints = preds?.reduce((s, p) => s + (p.points_earned ?? 0), 0) ?? 0;
    const awardPoints = awards?.reduce((s, a) => s + (a.points_earned ?? 0), 0) ?? 0;

    await supabaseAdmin.from('leaderboard_cache').upsert({
      user_id:          user.id,
      total_points:     matchPoints + awardPoints,
      match_points:     matchPoints,
      award_points:     awardPoints,
      predictions_made: preds?.length ?? 0,
      correct_results:  preds?.filter(p => p.result_correct).length ?? 0,
      exact_scores:     preds?.filter(p => p.score_exact).length ?? 0,
      last_updated:     new Date().toISOString(),
    });
  }
}
```

---

## 5.6 Knockout Stage Predictions & Scoring (R32 onward) — agreed 2026-06-28

> Applies **only** to stages `r32 / r16 / qf / sf / third_place / final`. The group stage is
> **completely unchanged** (still 90-minute H/D/A and the existing base points). This section was
> designed and signed off on 2026-06-28; the build is planned but not yet implemented.

### Why knockout is different

Every knockout match has a winner, so a "draw" is never a *final* outcome — what would be a draw
is really **"the match went to a penalty shootout"** (still level after extra time). Knockout
predictions are judged on the **final non-penalty score**: the score after **120'** if extra time
was played, else after **90'**. Penalties never change the scoreline used for scoring.

Each knockout match resolves to exactly one **outcome**:

- **Home win** — home leads on the final non-penalty score
- **Away win** — away leads on the final non-penalty score
- **Penalties** — level on the final non-penalty score → decided by shootout

### Quick mode (knockout)

Pick **exactly one** mutually-exclusive option: `Home win` / `Draw` / `Away win` — the **same
labels as the group stage**, kept deliberately so players aren't confused. On a knockout match a
`Draw` means the game is level after extra time and **goes to penalties**. The picks are exclusive
on the regulation+ET state — there is no overlap. When `Draw` is picked the player may **also** name
the **penalty winner** for a bonus.

A **Penalty winner** box (optional bonus) is shown on every knockout match but is **locked /
non-interactive** until the prediction is a `Draw` (quick) or a level score (score mode), with copy
explaining that only a draw goes to penalties — so players see the bonus up front rather than
discovering it only after choosing Draw.

**Internally** the existing `predicted_result = 'draw'` value carries "goes to penalties" on
knockout matches (no enum change). The penalty-winner sub-pick is stored in a new
`predicted_pen_winner` column (`'home' | 'away' | null`).

### Score mode (knockout)

Enter a scoreline, judged against the final non-penalty score. The scoreline **is** the outcome
prediction:

- decisive score (e.g. 2–1) ⇒ "settled in play, this team through"
- level score (e.g. 1–1) ⇒ "goes to penalties" ⇒ the penalty-winner bonus box activates

### The exclusivity rule (signed off)

Picking a team to **win** scores **0** if that team only advances via penalties. To score on a
shootout match the user must pick `Draw` (quick) or a level score (score mode). Calling
penalties correctly scores the base on its own; naming the penalty winner adds the bonus on top.
The penalty-winner bonus is available **only** to those who predicted penalties.

### Points (base × stage multiplier — same multipliers as group)

Base points reuse the current live values in `src/lib/scoring.ts`
(`QUICK_CORRECT = 3`, `SCORE_EXACT = 10`, `SCORE_OUTCOME = 2`; **note:** these differ from the
older table in §5.3, which is stale). New base value: `PEN_BONUS = 3`.

| Mode | Condition | Base |
|---|---|---|
| Quick | Correct outcome (incl. correctly calling "Penalties") | 3 |
| Quick / Score | + named the penalty winner correctly (penalties only) | +3 |
| Score | Exact final non-penalty scoreline | 10 |
| Score | Right outcome, wrong score | 2 |

**Worked examples (R32, ×1.5):**

| Prediction | Actual | Points |
|---|---|---|
| Quick "Home win" | Home win 2–0 | 3 × 1.5 = **4.5** |
| Quick "Home win" | 1–1, home win on pens | **0** (advanced only via pens) |
| Quick "Draw" only | 1–1 → pens | 3 × 1.5 = **4.5** |
| Quick "Draw" + home as penalty winner | 1–1, home win pens | (3+3) × 1.5 = **9.0** |
| Score "2–1" | Final 2–1 | 10 × 1.5 = **15.0** |
| Score "1–1" + home penalty winner | 1–1, home win pens | (10 exact + 3 bonus) × 1.5 = **19.5** |
| Score "1–1" + away penalty winner | 1–1, home win pens | 10 × 1.5 = **15.0** (exact score, bonus missed) |

### Data model additions

- **`matches`**: a way to record the final non-penalty score for knockout (the existing
  `home_score_90 / away_score_90` keep their 90' meaning; add `home_score_120 / away_score_120`
  nullable, plus `went_to_extra_time` and `penalty_winner` `('home'|'away'|null)`). Scoring uses
  120' values when present, else 90'.
- **`predictions`**: add `predicted_pen_winner TEXT CHECK (predicted_pen_winner IN ('home','away'))`,
  nullable.
- **`/admin/results`**: knockout rows gain "went to extra time?", a 120' score, and a
  penalty-winner picker; group rows are unchanged.
- **`calculatePredictionPoints`** branches on whether the stage is knockout and consumes the new
  fields + `PEN_BONUS`.

---

## 6. External API — API-Football

**Provider:** RapidAPI — API-Football v3  
**Base URL:** `https://api-football-v1.p.rapidapi.com/v3`  
**Headers:** `{ 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': 'api-football-v1.p.rapidapi.com' }`

```typescript
// src/lib/api-football.ts

const BASE = 'https://api-football-v1.p.rapidapi.com/v3';
const HEADERS = {
  'X-RapidAPI-Key': process.env.RAPIDAPI_KEY!,
  'X-RapidAPI-Host': 'api-football-v1.p.rapidapi.com',
};

// World Cup 2026 league ID = 1 (FIFA World Cup), season = 2026
export const WC_LEAGUE_ID = 1;
export const WC_SEASON = 2026;

export async function fetchAllFixtures() {
  const res = await fetch(
    `${BASE}/fixtures?league=${WC_LEAGUE_ID}&season=${WC_SEASON}`,
    { headers: HEADERS }
  );
  return res.json();
}

export async function fetchLiveFixtures() {
  const res = await fetch(
    `${BASE}/fixtures?league=${WC_LEAGUE_ID}&season=${WC_SEASON}&status=1H-HT-2H-ET-P`,
    { headers: HEADERS, next: { revalidate: 0 } }
  );
  return res.json();
}

export async function fetchFixtureById(apiId: number) {
  const res = await fetch(`${BASE}/fixtures?id=${apiId}`, { headers: HEADERS });
  return res.json();
}

// Status codes from API-Football:
// TBD, NS = upcoming
// 1H, HT, 2H = live (use these for live polling)
// ET, BT, P, INT = extra time / penalties (status becomes live but score_90 stays at 90-min value)
// FT = finished (use home_score_90 and away_score_90 = goals.fulltime.home/away)
// AET, PEN = finished after extra time/penalties (still use goals.fulltime for 90-min score)

// Mapping API response to our match row:
export function mapFixtureToMatch(fixture: any) {
  const f = fixture.fixture;
  const teams = fixture.teams;
  const goals = fixture.goals;
  const score = fixture.score;
  const league = fixture.league;

  // Determine stage from league.round string
  const stage = mapRound(league.round);

  return {
    api_id:        f.id,
    home_team:     teams.home.name,
    home_code:     teams.home.code,          // 3-letter code
    home_flag:     teams.home.logo,          // URL
    away_team:     teams.away.name,
    away_code:     teams.away.code,
    away_flag:     teams.away.logo,
    kickoff_utc:   f.date,
    stage,
    group_label:   league.round.includes('Group') ? league.round.replace('Group Stage - Group ', '') : null,
    venue:         f.venue?.name ?? null,
    city:          f.venue?.city ?? null,
    status:        mapStatus(f.status.short),
    home_score:    goals.home,
    away_score:    goals.away,
    home_score_90: score.fulltime.home,      // goals at 90 min
    away_score_90: score.fulltime.away,
    live_minute:   f.status.elapsed ?? null,
  };
}

function mapStatus(apiStatus: string): 'upcoming' | 'live' | 'finished' {
  if (['TBD', 'NS'].includes(apiStatus)) return 'upcoming';
  if (['FT', 'AET', 'PEN', 'WO', 'AWD'].includes(apiStatus)) return 'finished';
  return 'live';
}

function mapRound(round: string): string {
  if (round.includes('Group Stage')) return 'group';
  if (round.includes('Round of 32')) return 'r32';
  if (round.includes('Round of 16')) return 'r16';
  if (round.includes('Quarter-finals') || round.includes('Quarter Finals')) return 'qf';
  if (round.includes('Semi-finals') || round.includes('Semi Finals')) return 'sf';
  if (round.includes('3rd Place') || round.includes('Third Place')) return 'third_place';
  if (round.includes('Final') && !round.includes('Semi') && !round.includes('Quarter') && !round.includes('3rd')) return 'final';
  return 'group';
}
```

---

## 7. Cron Jobs (Vercel)

**`vercel.json`:**
```json
{
  "crons": [
    {
      "path": "/api/cron/sync-fixtures",
      "schedule": "0 3 * * *"
    },
    {
      "path": "/api/cron/sync-live",
      "schedule": "* * * * *"
    },
    {
      "path": "/api/cron/settle-matches",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

All cron routes must verify `Authorization: Bearer ${process.env.CRON_SECRET}`.

### 7.1 `/api/cron/sync-fixtures` — runs daily at 3am UTC

Fetches all WC 2026 fixtures from API-Football and upserts into `matches` table. This populates the full fixture list and updates kickoff times if they change (early in the tournament).

### 7.2 `/api/cron/sync-live` — runs every minute

1. Check if any matches in the DB have `status = 'upcoming'` and `kickoff_utc <= NOW()`. If yes, fetch those from API and update status to `'live'`.
2. For all matches with `status = 'live'`, fetch latest scores from API and update `home_score`, `away_score`, `live_minute`.
3. If API returns `FT`, `AET`, or `PEN` status for a live match: update status to `'finished'`, set `home_score_90` and `away_score_90` from `score.fulltime`, set `updated_at`.

### 7.3 `/api/cron/settle-matches` — runs every 5 minutes

1. Find all matches where `status = 'finished'` AND `is_settled = false`.
2. For each unsettled finished match:
   a. Fetch all predictions for that match.
   b. Calculate points for each prediction using `calculatePredictionPoints()`.
   c. Update each prediction row with `points_earned`, `result_correct`, `score_exact`.
   d. Set `matches.is_settled = true`.
3. After settling any match, call `rebuildLeaderboardCache()`.

---

## 8. File & Folder Structure

```
worldcup-predictor/
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root layout, fonts, providers
│   │   ├── page.tsx                      # Landing page (unauthenticated)
│   │   ├── globals.css                   # Design tokens, base styles
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx            # Login / signup page
│   │   │   └── auth/callback/route.ts    # Supabase auth callback
│   │   ├── onboarding/
│   │   │   └── page.tsx                  # Username + country picker
│   │   ├── (app)/
│   │   │   ├── layout.tsx                # Authenticated layout (bottom nav)
│   │   │   ├── home/page.tsx             # Dashboard
│   │   │   ├── predict/
│   │   │   │   ├── page.tsx              # Match prediction feed
│   │   │   │   └── awards/page.tsx       # Award predictions
│   │   │   ├── leaderboard/page.tsx      # Global leaderboard
│   │   │   ├── groups/
│   │   │   │   ├── page.tsx              # My groups list
│   │   │   │   ├── new/page.tsx          # Create group form
│   │   │   │   └── [slug]/
│   │   │   │       ├── page.tsx          # Group leaderboard + detail
│   │   │   │       └── invite/page.tsx   # Join via invite (public, no auth gate initially)
│   │   │   └── profile/
│   │   │       ├── page.tsx              # My profile
│   │   │       └── [username]/page.tsx   # Public profile view
│   │   └── api/
│   │       ├── matches/
│   │       │   ├── route.ts
│   │       │   └── [id]/route.ts
│   │       ├── predictions/
│   │       │   ├── route.ts
│   │       │   └── [id]/route.ts
│   │       ├── awards/
│   │       │   ├── route.ts
│   │       │   └── [type]/route.ts
│   │       ├── leaderboard/
│   │       │   ├── route.ts
│   │       │   └── group/[groupId]/route.ts
│   │       ├── groups/
│   │       │   ├── route.ts
│   │       │   ├── join/route.ts
│   │       │   └── [slug]/
│   │       │       ├── route.ts
│   │       │       └── leave/route.ts
│   │       ├── users/
│   │       │   ├── me/route.ts
│   │       │   └── [username]/route.ts
│   │       └── cron/
│   │           ├── sync-fixtures/route.ts
│   │           ├── sync-live/route.ts
│   │           └── settle-matches/route.ts
│   ├── components/
│   │   ├── ui/
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── spinner.tsx
│   │   │   ├── bottom-sheet.tsx          # Framer Motion drag-to-dismiss sheet
│   │   │   ├── flag-image.tsx            # <img> wrapper for team flag URLs
│   │   │   └── empty-state.tsx
│   │   ├── layout/
│   │   │   ├── bottom-nav.tsx
│   │   │   ├── top-bar.tsx
│   │   │   └── page-container.tsx        # Max-width + horizontal padding
│   │   ├── match/
│   │   │   ├── match-card.tsx            # Feed card (compact)
│   │   │   ├── match-prediction-sheet.tsx # Bottom sheet for predicting
│   │   │   ├── score-input.tsx            # Score number inputs
│   │   │   ├── result-picker.tsx          # Home / Draw / Away buttons
│   │   │   ├── match-status-badge.tsx
│   │   │   ├── stage-filter.tsx           # Horizontal scroll filter chips
│   │   │   └── live-score-ticker.tsx      # Real-time score display
│   │   ├── leaderboard/
│   │   │   ├── leaderboard-list.tsx
│   │   │   ├── leaderboard-row.tsx
│   │   │   └── rank-change-badge.tsx
│   │   ├── groups/
│   │   │   ├── group-card.tsx
│   │   │   └── invite-share-card.tsx
│   │   ├── awards/
│   │   │   └── award-card.tsx
│   │   ├── profile/
│   │   │   ├── stat-grid.tsx
│   │   │   └── prediction-history.tsx
│   │   └── onboarding/
│   │       └── country-picker.tsx        # Searchable flag grid
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts                 # Browser client
│   │   │   ├── server.ts                 # Server client (cookies)
│   │   │   ├── admin.ts                  # Service role client (cron only)
│   │   │   └── types.ts                  # Generated: `supabase gen types typescript`
│   │   ├── scoring.ts
│   │   ├── leaderboard.ts
│   │   ├── api-football.ts
│   │   └── utils.ts                      # cn(), formatKickoff(), getCountryName()
│   ├── hooks/
│   │   ├── use-user.ts
│   │   ├── use-matches.ts
│   │   ├── use-predictions.ts
│   │   ├── use-leaderboard.ts
│   │   ├── use-groups.ts
│   │   └── use-live-matches.ts           # Supabase realtime subscription
│   ├── stores/
│   │   └── prediction-sheet.store.ts     # Zustand: which match sheet is open
│   └── types/
│       └── index.ts                      # App-level TypeScript types
├── public/
│   └── wc-logo.svg                       # World Cup mark (no emoji equivalent)
├── .env.local                            # Environment variables
├── vercel.json                           # Cron config
├── tailwind.config.ts
├── tsconfig.json
└── next.config.ts
```

---

## 9. API Routes

All routes use Next.js 14 App Router route handlers. All authenticated routes extract the Supabase session from cookies. Return `{ data, error }` shaped responses with appropriate HTTP status codes.

### `GET /api/matches`

Query params: `stage`, `status`, `date` (YYYY-MM-DD)

Returns list of matches with user's prediction if authenticated.

```ts
// Response shape
{
  data: Array<{
    id: string;
    api_id: number;
    home_team: string; home_code: string; home_flag: string;
    away_team: string; away_code: string; away_flag: string;
    kickoff_utc: string;
    stage: string; group_label: string | null;
    venue: string | null; city: string | null;
    status: 'upcoming' | 'live' | 'finished';
    home_score: number | null; away_score: number | null;
    live_minute: number | null;
    is_settled: boolean;
    user_prediction: {
      id: string;
      mode: 'quick' | 'score';
      predicted_result: string | null;
      predicted_home: number | null;
      predicted_away: number | null;
      points_earned: number | null;
    } | null;
  }>
}
```

### `POST /api/predictions`

Body: `{ match_id, mode, predicted_result?, predicted_home?, predicted_away? }`

Validates:
- Match exists and `status = 'upcoming'`
- `kickoff_utc > NOW()` (prediction window still open)
- Score values 0–20 if mode is 'score'
- No existing prediction for this user+match (use upsert)

Returns: the created/updated prediction row.

### `PUT /api/predictions/[id]`

Same validations. User can only update their own prediction. Returns updated prediction.

### `POST /api/awards`

Body: `{ award_type, predicted_value }`

Validates:
- Awards not locked (all r16 matches finished)
- `award_type` is one of the five valid types
- For `winner`: `predicted_value` must be a valid 3-letter FIFA country code among the 48 WC participants
- Upserts (one award prediction per user per type)

### `PUT /api/awards/[type]`

Same validations. Replaces existing prediction.

### `GET /api/leaderboard`

Query params: `limit` (default 50), `offset` (default 0), `stage` (optional filter)

Joins `leaderboard_cache` with `users`. Returns ranked list with user details.

```ts
{
  data: Array<{
    rank: number;
    user: { id, username, display_name, avatar_url, favorite_country };
    total_points: number;
    match_points: number;
    award_points: number;
    predictions_made: number;
    correct_results: number;
    exact_scores: number;
  }>;
  total_count: number;
  user_rank?: number;  // Authenticated user's rank, always included
}
```

### `GET /api/leaderboard/group/[groupId]`

Same shape, filtered to group members only. Auth required — user must be a member.

### `POST /api/groups`

Body: `{ name, is_public, description? }`

Auto-generates `slug` from name + 4-char random suffix. Creates group and adds creator as member.

Returns: group row including `invite_code`.

### `POST /api/groups/join`

Body: `{ invite_code }`

Finds group by invite_code. Adds authenticated user as member if not already. Returns group details.

### `GET /api/groups/[slug]`

Returns group with member count, admin info, invite_code (only if requester is a member).

### `GET /api/users/me`

Returns authenticated user's full profile including `leaderboard_cache` row.

### `PUT /api/users/me`

Body: `{ display_name?, avatar_url? }` — username and favorite_country are immutable after onboarding.

### `GET /api/users/[username]`

Public profile — user info + stats from leaderboard_cache + recent predictions (for settled matches only).

---

## 10. Pages — Layout & Behaviour

### 10.1 Landing Page `/`

**Purpose:** Convert unauthenticated visitors. Keep it sharp and fast.

**Layout (single column, no nav):**

```
┌──────────────────────────────┐
│  [Logo mark]   [Sign in]     │  ← sticky header, bg-bg/80 blur
├──────────────────────────────┤
│                              │
│  PREDICT THE                 │  ← Barlow Condensed 800, 52px
│  WORLD CUP                   │
│  2026                        │
│                              │
│  [Countdown: 14d 6h 22m]     │  ← large tabular countdown, accent colour
│                              │
│  [Get started — it's free]   │  ← primary button, full width
│  [Sign in]                   │  ← ghost button
│                              │
├──────────────────────────────┤
│  How it works                │  ← 3 steps, icon-less, numbered
│  1. Predict match scores     │
│  2. Climb the leaderboard    │
│  3. Compete with friends     │
├──────────────────────────────┤
│  [Sign up free]              │  ← repeat CTA
└──────────────────────────────┘
```

No hero image. No stock photos. Just bold type and the countdown on dark background.

---

### 10.2 Login / Signup `/login`

**Layout:**

```
┌──────────────────────────────┐
│  ← back                      │
│                              │
│  Welcome to                  │
│  WC Predictor                │  ← Barlow Condensed 700
│                              │
│  [Continue with Google]      │  ← full-width, Google brand colours minimal
│                              │
│  ── or ──                    │
│                              │
│  Email                       │
│  [__________________]        │
│  [Send magic link]           │
│                              │
│  By continuing you accept    │
│  our terms.                  │
└──────────────────────────────┘
```

On successful auth with no onboarding complete, redirect to `/onboarding`.
On successful auth with onboarding complete, redirect to `/home`.

---

### 10.3 Onboarding `/onboarding`

Two-step flow. No back navigation — must complete both steps.

**Step 1 — Username**
```
┌──────────────────────────────┐
│  Step 1 of 2                 │  ← muted label
│                              │
│  Choose your                 │
│  username                    │
│                              │
│  [________________]          │  ← autofocus, validates in real-time
│  Letters, numbers, _         │  ← hint text
│  ✓ Available / × Taken       │  ← debounced check
│                              │
│  [Continue]                  │
└──────────────────────────────┘
```

**Step 2 — Favorite Country**
```
┌──────────────────────────────┐
│  Step 2 of 2                 │
│                              │
│  Pick your team              │
│  to support                  │
│                              │
│  [Search countries...]       │  ← filters the grid below
│                              │
│  ┌──┬──┬──┬──┐              │
│  │BR│AR│FR│DE│              │  ← flag grid, 5 cols
│  │AZ│US│EN│ET│              │  ← flag + 3-letter code below
│  │  │  │  │  │              │
│  └──┴──┴──┴──┘              │
│                              │
│  Selected: Brazil            │  ← shown once tapped, flag + full name
│                              │
│  [Let's go]                  │  ← disabled until selection made
└──────────────────────────────┘
```

Flag grid shows all 48 qualified nations. Tap to select (ring highlight, accent border). On submit, create user row in DB and redirect to `/home`.

The flag grid items are 60×60px squares: flag image top 60%, country code (Barlow Condensed 700, 11px) bottom. Use the flag URL from API-Football's team data. Selected state: 2px accent border + accent-dim background.

---

### 10.4 Authenticated Layout `(app)/layout.tsx`

Bottom navigation bar — fixed, 56px tall + safe area inset:

```
┌────────────────────────────────────┐
│  [ Home ] [ Predict ] [ Boards ] [ Groups ] [ Me ]  │
└────────────────────────────────────┘
```

Icons (use Heroicons or inline SVGs — no emoji):
- Home: house icon
- Predict: target/crosshair icon
- Leaderboard: bar chart icon
- Groups: users icon
- Profile: user circle icon

Active tab: accent colour icon + small accent dot below. Inactive: t2 colour.

Top bar (52px): page title (Barlow 700, 16px) + contextual action (e.g. filter icon on predict page).

Page content area: `min-h-screen bg-bg pb-[calc(56px+env(safe-area-inset-bottom))]`

---

### 10.5 Home / Dashboard `/home`

```
┌──────────────────────────────┐
│  WC 2026                     │  ← top bar
├──────────────────────────────┤
│  Hi, Sami                    │  ← display name, 14px t2
│  #12 Global                  │  ← rank, large, accent
│  1,240 pts                   │  ← total points, Barlow Condensed 700
├──────────────────────────────┤
│  NEXT MATCH                  │  ← section label
│  ┌────────────────────────┐  │
│  │ Group A · in 2h 15m    │  │
│  │                        │  │
│  │ BRA    vs    USA        │  │  ← flags + codes, centred
│  │                        │  │
│  │ [Predict now]          │  │  ← accent button, opens sheet
│  └────────────────────────┘  │
├──────────────────────────────┤
│  RECENT RESULTS              │
│  ┌────────────────────────┐  │
│  │ FRA 2-1 ARG · +20 pts  │  │  ← settled match you predicted
│  │ Exact score             │  │  ← result type label, green
│  └────────────────────────┘  │
│  ┌────────────────────────┐  │
│  │ GER 1-1 ENG · +3 pts   │  │
│  │ Right outcome          │  │  ← amber
│  └────────────────────────┘  │
├──────────────────────────────┤
│  AWARDS                      │
│  ┌────────────────────────┐  │
│  │ 3 of 5 completed       │  │
│  │ [Complete predictions] │  │
│  └────────────────────────┘  │
│  (hidden if all r16 finished) │
└──────────────────────────────┘
```

The "next match" card shows a countdown using `date-fns` `differenceInMinutes`. Refreshes every minute. If no upcoming matches with `status = 'upcoming'` → show "No upcoming matches".

---

### 10.6 Predict `/predict`

**Tab bar** at top of content (below top bar): `Matches | Awards`

**Matches tab:**

Horizontally scrollable stage filter chips (no wrapping):
```
[All] [Groups] [R32] [R16] [QF] [SF] [Final]
```

Chip style: `bg-surface-2 rounded-full px-3 py-1.5 text-sm text-t2` → active: `bg-accent-dim border border-accent text-accent`

Below chips: match card feed sorted by `kickoff_utc ASC`. Group by date with date separators:

```
WED, 11 JUN                    ← date separator, t3, small caps
┌────────────────────────────┐
│ 15:00  GROUP A             │  ← time (user's local) + stage
│                            │
│ [BRA flag]  vs  [USA flag] │  ← flags 32px
│  Brazil       USA          │  ← full names, t2 12px
│                            │
│ [Predict]                  │  ← or prediction state
└────────────────────────────┘
```

**Match card states:**

1. **Upcoming, no prediction:** `[Predict]` button — accent, full width
2. **Upcoming, predicted (quick):** `[Home win · editable]` — ghost button with pencil icon
3. **Upcoming, predicted (score):** `[2–1 · editable]` — shows scoreline
4. **Live:** Replace button with live score `BRA [1] – [0] USA` in real-time + red LIVE badge + minute
5. **Finished, predicted correctly:** `BRA 2–1 USA · +20 pts` — green pts label
6. **Finished, predicted wrong:** `BRA 2–1 USA · 0 pts` — t3 pts label
7. **Finished, not predicted:** `BRA 2–1 USA` — just the result, no pts
8. **Finished, not settled yet:** `BRA 2–1 USA · calculating...` — spinner

Tapping a card in state 1, 2, or 3 opens the **Prediction Sheet**.

**Awards tab:** See section 10.10 below.

---

### 10.7 Match Prediction Sheet

Framer Motion `AnimatePresence` + bottom sheet draggable. Drag handle at top. Dismisses on drag down or backdrop tap.

```
┌──────────────────────────────┐
│  ——                          │  ← drag handle
│                              │
│  GROUP A                     │  ← stage label, t2 11px uppercase
│  Wed 11 Jun · 15:00          │
│  Lusail Stadium, Qatar       │
│                              │
│  [BRA]       vs       [USA]  │
│  Brazil            USA       │
│                              │
│  ┌──────────────────────┐   │
│  │  Quick  │   Score    │   │  ← toggle, pill style
│  └──────────────────────┘   │
│                              │
│  ── QUICK MODE ──────────── │
│  [Brazil win] [Draw] [USA]  │  ← 3 equal buttons, full width
│  Tap to select outcome.      │
│                              │
│  ── SCORE MODE ──────────── │
│  ┌──────┐       ┌──────┐   │
│  │  2   │   –   │  1   │   │  ← large numpad input, Barlow Condensed 800
│  └──────┘       └──────┘   │
│  Brazil            USA      │
│                              │
│  → Brazil win                │  ← implied result, updates live
│  Exact score: 20 pts         │  ← or "Right outcome: 3 pts" or "Wrong: 0 pts"
│  Stage ×1 applied            │
│                              │
│  [Confirm prediction]        │  ← primary button, disabled until selection made
│                              │
│  Locks at 15:00 today        │  ← deadline reminder, t2
└──────────────────────────────┘
```

**Score input behaviour:**
- Two number inputs side by side with a `–` separator
- Tapping either opens a numeric keyboard (`inputMode="numeric"`)
- Values constrained 0–20
- Implied result updates in real-time as user types
- Point estimate shown live ("Exact score: 20 pts × 1× = 20 pts")

**Mode toggle:**
- Default: Quick mode
- Persists in Zustand per session (if user always uses score mode, remember that)
- Switching modes resets any existing input

**Submission:**
- Calls `POST /api/predictions` (or `PUT` if editing)
- On success: sheet closes with a brief success animation on the card (green flash)
- On error: toast error message at top

**Editing a prediction (before kickoff):**
- Sheet opens pre-filled with existing prediction
- Submit button says "Update prediction"

---

### 10.8 Leaderboard `/leaderboard`

**Top bar:** "Leaderboard" title + filter icon

**Filter row** (horizontal scroll, below top bar):
```
[All time] [Group stage] [R32] [R16] [QF] [SF] [Final]
```

**Your rank card** (pinned, always visible):
```
┌────────────────────────────┐
│ You · #12                  │
│ 1,240 pts · 38 predicted   │
└────────────────────────────┘
```

**Leaderboard list:**

```
#   User                     Pts
─────────────────────────────────
1   [flag] @habtamu           2,140
    48 predicted · 12 exact
2   [flag] @ibrahim_k          1,980
    51 predicted · 9 exact
...
12  [flag] @sami_wc     ←you  1,240
    38 predicted · 8 exact
```

Row layout:
- Rank number: Barlow Condensed 700, 18px, fixed width 32px
- Flag image 20×15px
- Username: 14px weight 500
- Pts: right-aligned, Barlow Condensed 700, accent colour
- Sub-row: `predictions made · exact scores` in t2 12px
- Your row: subtle `bg-accent-dim` background

Paginate with "Load more" button at bottom. Virtual scrolling not required for MVP.

---

### 10.9 Groups `/groups`

**Top section:**
```
┌────────────────────────────┐
│ [+ Create group]           │  ← accent button
└────────────────────────────┘
```

**My groups list:**
```
┌────────────────────────────┐
│ Office Picks               │  ← group name
│ 12 members · You're #3     │  ← rank within group
│ [View group]               │
└────────────────────────────┘
```

**Discover public groups** (below my groups):
A list of public groups with name, member count, `[Join]` button.

**Create group `/groups/new`:**
```
┌────────────────────────────┐
│ Group name                 │
│ [________________]         │
│                            │
│ Description (optional)     │
│ [________________]         │
│                            │
│ Visibility                 │
│ [o] Private (invite only)  │
│ [ ] Public (searchable)    │
│                            │
│ [Create group]             │
└────────────────────────────┘
```

On create → redirect to `/groups/[slug]` which shows the invite link immediately.

**Group detail `/groups/[slug]`:**
```
┌────────────────────────────┐
│ Office Picks               │  ← group name, top bar
│ 12 members                 │
├────────────────────────────┤
│ INVITE LINK                │
│ wcp.app/g/[invite_code]    │  ← monospace, tap to copy
│ [Copy link] [Share]        │  ← Share uses Web Share API if available
├────────────────────────────┤
│ LEADERBOARD                │
│ (same as global leaderboard│
│  component, filtered to    │
│  group members)            │
├────────────────────────────┤
│ (admin only)               │
│ [Group settings]           │
│ [Remove member]            │
└────────────────────────────┘
```

**Invite landing `/groups/[slug]/invite`:**

Public page, no auth required to view.

```
┌────────────────────────────┐
│  You've been invited to    │
│                            │
│  Office Picks              │  ← group name
│  12 members                │
│                            │
│  [Join group]              │  ← if not logged in, goes to /login then back
│  or [Sign up free]         │
└────────────────────────────┘
```

Invite code stored in URL: `/groups/[slug]/invite?code=[invite_code]`. Validated on the server.

---

### 10.10 Awards `/predict/awards`

Accessible from the Awards tab on the predict page AND from the dashboard card.

**Header:**
```
Award predictions lock when Round of 16 ends.
[Countdown: 6 days remaining]
```

If awards are locked: show a banner "Award predictions closed" and display user's picks as read-only.

**Five award cards, stacked:**

```
┌────────────────────────────┐
│ Tournament Winner    50 pts│
│                            │
│ [Flag grid search for      │  ← same country picker component
│  country, compact version] │    as onboarding but smaller
│                            │
│ Selected: Brazil           │
│ [Change]                   │
└────────────────────────────┘

┌────────────────────────────┐
│ Golden Boot          25 pts│
│                            │
│ Player name                │
│ [_______________________]  │  ← free text input with suggestions
│                            │
│ Selected: Kylian Mbappé    │
└────────────────────────────┘
```

Player award fields (Golden Boot, Top Assister, Golden Glove, Best Young Player): free text input. Consider adding an autocomplete list of notable WC 2026 squad players if you can source that data from API-Football's squad endpoint.

Save each award individually (tap outside or "Save" mini-button per card) — do not require a single form submit for all 5. Auto-save on blur.

---

### 10.11 Profile `/profile`

```
┌──────────────────────────────┐
│  [Avatar 64px]               │
│  @sami_wc                    │  ← username
│  [ETH flag] Ethiopia fan     │  ← favorite country
│  Joined June 2026            │
├──────────────────────────────┤
│  STATS                       │
│  ┌──────┬──────┬──────┐      │
│  │ 1240 │  38  │  21% │      │  ← metric cards
│  │ pts  │ pred │ exact│      │
│  └──────┴──────┴──────┘      │
│  ┌──────┬──────┐             │
│  │  31  │  #12 │             │
│  │ correct│ rank│            │
│  └──────┴──────┘             │
├──────────────────────────────┤
│  AWARD PICKS (read-only)     │
│  Winner: Brazil ✓/✗          │
│  Golden Boot: Mbappé ...     │
├──────────────────────────────┤
│  PREDICTION HISTORY          │
│  (list of settled matches    │
│   with result + pts earned)  │
├──────────────────────────────┤
│  [Sign out]                  │
└──────────────────────────────┘
```

Public profile `/profile/[username]` is the same layout but without sign out and without award picks (keep those private until tournament ends).

---

## 11. Real-time Live Scores

Use Supabase Realtime to subscribe to match updates on the client. Only subscribe when viewing a page that shows live scores (predict page, home page).

```typescript
// src/hooks/use-live-matches.ts
import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

export function useLiveMatches() {
  const queryClient = useQueryClient();
  const supabase = createClient();

  useEffect(() => {
    const channel = supabase
      .channel('live-matches')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'matches' },
        (payload) => {
          // Invalidate and refetch match queries
          queryClient.invalidateQueries({ queryKey: ['matches'] });
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [queryClient, supabase]);
}
```

Call `useLiveMatches()` in the authenticated layout so it runs across all app pages.

Live match cards should show:
- Current score (`home_score` / `away_score`) — updates via realtime
- `live_minute` with a red pulsing dot
- The user's prediction faded/locked below the live score

---

## 12. Country Data

The 48 FIFA World Cup 2026 nations. Store flags as URLs from API-Football. For the country picker in onboarding and award predictions, use this static list (FIFA codes):

```typescript
// src/lib/countries.ts
export const WC_2026_COUNTRIES = [
  { code: 'ARG', name: 'Argentina' },
  { code: 'AUS', name: 'Australia' },
  { code: 'BEL', name: 'Belgium' },
  { code: 'BRA', name: 'Brazil' },
  { code: 'CAN', name: 'Canada' },
  { code: 'CHI', name: 'Chile' },
  { code: 'COL', name: 'Colombia' },
  { code: 'CRC', name: 'Costa Rica' },
  { code: 'CRO', name: 'Croatia' },
  { code: 'DEN', name: 'Denmark' },
  { code: 'ECU', name: 'Ecuador' },
  { code: 'EGY', name: 'Egypt' },
  { code: 'ENG', name: 'England' },
  { code: 'ETH', name: 'Ethiopia' },
  { code: 'FRA', name: 'France' },
  { code: 'GER', name: 'Germany' },
  { code: 'GHA', name: 'Ghana' },
  { code: 'IRN', name: 'Iran' },
  { code: 'ITA', name: 'Italy' },
  { code: 'JAP', name: 'Japan' },
  { code: 'KOR', name: 'South Korea' },
  { code: 'MAR', name: 'Morocco' },
  { code: 'MEX', name: 'Mexico' },
  { code: 'NED', name: 'Netherlands' },
  { code: 'NGA', name: 'Nigeria' },
  { code: 'NOR', name: 'Norway' },
  { code: 'POR', name: 'Portugal' },
  { code: 'SAU', name: 'Saudi Arabia' },
  { code: 'SEN', name: 'Senegal' },
  { code: 'ESP', name: 'Spain' },
  { code: 'TUR', name: 'Turkey' },
  { code: 'UKR', name: 'Ukraine' },
  { code: 'URU', name: 'Uruguay' },
  { code: 'USA', name: 'United States' },
  // Add remaining qualified nations once finalised
];
```

Note: The full 48-team list for 2026 was not confirmed at the time of writing. Populate from API-Football's team list for league 1, season 2026 once available. The `sync-fixtures` cron will have the definitive list.

---

## 13. Environment Variables

```bash
# .env.local

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://[project].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=[anon_key]
SUPABASE_SERVICE_ROLE_KEY=[service_role_key]

# API-Football (RapidAPI)
RAPIDAPI_KEY=[your_rapidapi_key]

# Cron security
CRON_SECRET=[random_32_char_string]

# App
NEXT_PUBLIC_APP_URL=https://[your-domain].com
```

---

## 14. Key Implementation Notes

### Username uniqueness check
On the onboarding step 1, debounce the username input by 400ms and hit `GET /api/users/[username]` — if it returns a user, show "Username taken". If 404, show "Available".

### Prediction window enforcement
Always validate on the server that `match.kickoff_utc > new Date()`. Never rely solely on client-side countdown. Return a 409 with `{ error: 'prediction_window_closed' }` if too late.

### Score input UX
Use two controlled `<input type="number" inputMode="numeric" min="0" max="20">` elements. Style to look like a scoreboard — large font (Barlow Condensed 800, 56px), centred, with a fixed-width container. On mobile, tapping opens the numeric keypad. The `–` separator between them is a styled `<span>`, not an input.

### Award predictions — player name inputs
Since player names can't be exhaustively validated, accept any non-empty string. Trim whitespace. Store as-is. When settling, the admin (you) manually enters the correct values into a `tournament_results` table (or directly into `award_predictions` as a special "official" row) and the cron compares.

### Supabase clients
- `src/lib/supabase/client.ts` — `createBrowserClient` from `@supabase/ssr`, for client components
- `src/lib/supabase/server.ts` — `createServerClient` with cookie handling, for server components and route handlers
- `src/lib/supabase/admin.ts` — `createClient` with `SUPABASE_SERVICE_ROLE_KEY`, only used in cron routes, never exposed to the client

### Middleware
Create `src/middleware.ts` using `@supabase/ssr` to refresh sessions. Protect all `/home`, `/predict`, `/leaderboard`, `/groups`, `/profile` routes — redirect unauthenticated users to `/login`. Allow `/groups/[slug]/invite` to be public.

### Invite link sharing
Use the Web Share API (`navigator.share`) if available (works on iOS Safari, Android Chrome). Fall back to clipboard copy. The share payload: `{ title: 'Join [group name] on WC Predictor', url: 'https://wcp.app/groups/[slug]/invite?code=[invite_code]' }`.

### Points display
Always display points with one decimal place: `20.0 pts`, `7.5 pts`. This makes multiplied values like `3 × 1.5 = 4.5` display clearly.

### Favourite country leaderboard filter
On the leaderboard page, add a toggle: "All countries | My country fans". When toggled, filter the leaderboard to users where `favorite_country = current_user.favorite_country`. This shows how you rank among, say, all Ethiopia fans.

### No emojis — anywhere
No emoji in any UI string, component, placeholder, toast, or error message. Use text labels, icons (Heroicons SVGs imported as React components), and the team flag images from API-Football.

### Flag images
All flag images come from API-Football as hosted URLs. Display with `<img>` (not Next.js `<Image>` to avoid domain whitelist complexity). Set `width` and `height` explicitly. Add `alt={countryName}`. Cache via `next.config.ts` image domains if you switch to `<Image>`.

### Third-place playoff
Treat `third_place` stage exactly like any other match. Multiplier is 2× (same as R16). It appears in the feed between SF and Final.
```
