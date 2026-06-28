-- ════════════════════════════════════════════════════════════════
-- World Cup Predictor 2026 — knockout-stage predictions & scoring
-- Adds extra-time / penalty support for R32 onward.
-- Source of truth: worldcup-predictor-spec.md §5.6 (signed off 2026-06-28).
-- Must be run on the live DB (like 0003). Group stage is unaffected.
-- ════════════════════════════════════════════════════════════════

-- ─── MATCHES: record the final non-penalty score + shootout result ──
-- home_score_90 / away_score_90 keep their 90-minute meaning. For a knockout
-- match that goes to extra time the *final non-penalty score* is the 120' value;
-- predictions are judged on that (else on 90'). penalty_winner is set only when
-- the final non-penalty score is level (the match went to a shootout).
ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS home_score_120     INTEGER,
  ADD COLUMN IF NOT EXISTS away_score_120     INTEGER,
  ADD COLUMN IF NOT EXISTS went_to_extra_time BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS penalty_winner     TEXT
    CHECK (penalty_winner IN ('home', 'away'));

-- ─── PREDICTIONS: optional shootout-winner sub-pick ─────────────────
-- Only meaningful when the user predicted penalties (quick predicted_result = 'draw',
-- or score mode with a level scoreline). Enforced in app logic, not the DB.
-- The existing mode CHECK is unaffected (it governs predicted_result/home/away only).
ALTER TABLE public.predictions
  ADD COLUMN IF NOT EXISTS predicted_pen_winner TEXT
    CHECK (predicted_pen_winner IN ('home', 'away'));
