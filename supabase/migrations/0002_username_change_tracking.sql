-- ════════════════════════════════════════════════════════════════
-- Track username changes so the app can rate-limit them to once a week.
-- NULL means the user has never changed their username (still on the
-- onboarding pick), so the first change is always allowed.
-- ════════════════════════════════════════════════════════════════

ALTER TABLE public.users
  ADD COLUMN username_changed_at TIMESTAMPTZ;
