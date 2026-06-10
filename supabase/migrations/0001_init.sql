-- ════════════════════════════════════════════════════════════════
-- World Cup Predictor 2026 — initial schema
-- Run as a single migration. RLS enabled on every table.
-- Source of truth: worldcup-predictor-spec.md §4
-- ════════════════════════════════════════════════════════════════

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
  home_team       TEXT NOT NULL,
  home_code       TEXT NOT NULL,
  home_flag       TEXT NOT NULL,
  away_team       TEXT NOT NULL,
  away_code       TEXT NOT NULL,
  away_flag       TEXT NOT NULL,
  kickoff_utc     TIMESTAMPTZ NOT NULL,
  stage           TEXT NOT NULL CHECK (stage IN ('group','r32','r16','qf','sf','third_place','final')),
  group_label     TEXT,
  venue           TEXT,
  city            TEXT,
  status          TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming','live','finished')),
  home_score      INTEGER,
  away_score      INTEGER,
  home_score_90   INTEGER,                    -- Score at 90 min — used for scoring
  away_score_90   INTEGER,
  live_minute     INTEGER,
  is_settled      BOOLEAN DEFAULT FALSE,
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── PREDICTIONS ─────────────────────────────────────────────────
CREATE TABLE public.predictions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  match_id         UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  mode             TEXT NOT NULL CHECK (mode IN ('quick','score')),
  predicted_result TEXT CHECK (predicted_result IN ('home','draw','away')),
  predicted_home   SMALLINT CHECK (predicted_home >= 0 AND predicted_home <= 20),
  predicted_away   SMALLINT CHECK (predicted_away >= 0 AND predicted_away <= 20),
  points_earned    NUMERIC(6,1),
  result_correct   BOOLEAN,
  score_exact      BOOLEAN,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, match_id),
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
  award_type      TEXT NOT NULL CHECK (award_type IN ('winner','golden_boot','top_assist','golden_glove','best_young')),
  predicted_value TEXT NOT NULL,
  points_earned   INTEGER DEFAULT 0,
  is_settled      BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, award_type)
);
-- Award points (enforced in app logic): winner 50, golden_boot 25, top_assist 20, golden_glove 15, best_young 15

-- ─── GROUPS ──────────────────────────────────────────────────────
CREATE TABLE public.groups (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 40),
  slug         TEXT UNIQUE NOT NULL,
  invite_code  TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(6), 'hex'),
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

-- Helper: current app user id from the auth session.
CREATE OR REPLACE FUNCTION public.current_app_user_id()
RETURNS UUID
LANGUAGE sql STABLE
AS $$ SELECT id FROM public.users WHERE auth_id = auth.uid() $$;

-- Users: public read, owner write
CREATE POLICY "Users are publicly readable" ON public.users FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = auth_id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE
  USING (auth.uid() = auth_id) WITH CHECK (auth.uid() = auth_id);

-- Matches: public read; writes via service role only (bypasses RLS)
CREATE POLICY "Matches are publicly readable" ON public.matches FOR SELECT USING (true);

-- Predictions: owner full control. WITH CHECK hardens INSERT/UPDATE (gap noted in spec).
CREATE POLICY "Users read own predictions" ON public.predictions FOR SELECT
  USING (user_id = public.current_app_user_id());
CREATE POLICY "Users insert own predictions" ON public.predictions FOR INSERT
  WITH CHECK (user_id = public.current_app_user_id());
CREATE POLICY "Users update own predictions" ON public.predictions FOR UPDATE
  USING (user_id = public.current_app_user_id())
  WITH CHECK (user_id = public.current_app_user_id());
CREATE POLICY "Users delete own predictions" ON public.predictions FOR DELETE
  USING (user_id = public.current_app_user_id());

-- Award predictions: same owner pattern
CREATE POLICY "Users read own award predictions" ON public.award_predictions FOR SELECT
  USING (user_id = public.current_app_user_id());
CREATE POLICY "Users insert own award predictions" ON public.award_predictions FOR INSERT
  WITH CHECK (user_id = public.current_app_user_id());
CREATE POLICY "Users update own award predictions" ON public.award_predictions FOR UPDATE
  USING (user_id = public.current_app_user_id())
  WITH CHECK (user_id = public.current_app_user_id());

-- Groups: public groups readable by all; private only by admin or members
CREATE POLICY "Groups readable" ON public.groups FOR SELECT
  USING (
    is_public = true
    OR admin_id = public.current_app_user_id()
    OR id IN (SELECT group_id FROM public.group_members WHERE user_id = public.current_app_user_id())
  );
CREATE POLICY "Users create groups" ON public.groups FOR INSERT
  WITH CHECK (admin_id = public.current_app_user_id());
CREATE POLICY "Admins update own groups" ON public.groups FOR UPDATE
  USING (admin_id = public.current_app_user_id())
  WITH CHECK (admin_id = public.current_app_user_id());

-- Group members: readable by members of the same group; users join/leave themselves
CREATE POLICY "Group members readable by members" ON public.group_members FOR SELECT
  USING (
    user_id = public.current_app_user_id()
    OR group_id IN (SELECT group_id FROM public.group_members WHERE user_id = public.current_app_user_id())
  );
CREATE POLICY "Users join groups" ON public.group_members FOR INSERT
  WITH CHECK (user_id = public.current_app_user_id());
CREATE POLICY "Users leave groups" ON public.group_members FOR DELETE
  USING (user_id = public.current_app_user_id());

-- Leaderboard cache: public read; writes via service role only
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
ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;
ALTER PUBLICATION supabase_realtime ADD TABLE public.leaderboard_cache;
