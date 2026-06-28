-- ════════════════════════════════════════════════════════════════
-- World Cup Predictor 2026 — add the "Best Player" (Golden Ball) award.
-- Widens the award_predictions.award_type CHECK to allow 'best_player'.
-- Must be run on the live DB (like prior migrations). Points (50) live in
-- app logic (src/lib/scoring.ts AWARD_POINTS), not the DB.
-- ════════════════════════════════════════════════════════════════

ALTER TABLE public.award_predictions
  DROP CONSTRAINT IF EXISTS award_predictions_award_type_check;

ALTER TABLE public.award_predictions
  ADD CONSTRAINT award_predictions_award_type_check
  CHECK (award_type IN (
    'winner',
    'best_player',
    'golden_boot',
    'top_assist',
    'golden_glove',
    'best_young'
  ));
