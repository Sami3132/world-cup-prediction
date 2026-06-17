-- Mover indicator on the leaderboard.
--
-- The board is computed live from predictions, so it has no memory of past ranks.
-- To show whether a result moved a user up or down, we snapshot each user's rank
-- (as it stood *just before* a match was settled) into this column during the
-- post-settle leaderboard rebuild. The live board then diffs the current rank
-- against this baseline. NULL = no baseline yet (e.g. a brand-new user) → shown
-- as a neutral dash, same as a 0-point user.
ALTER TABLE public.leaderboard_cache
  ADD COLUMN IF NOT EXISTS previous_rank INTEGER;
