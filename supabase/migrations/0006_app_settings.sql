-- App-wide key/value settings (admin-only writes, public reads).
CREATE TABLE public.app_settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Anyone can read settings (needed by the client to check celebration state).
CREATE POLICY "App settings are publicly readable"
  ON public.app_settings FOR SELECT USING (true);

-- Writes go through the service role only (admin API route).
