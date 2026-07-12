// Creates the app_settings table in your Supabase project.
// Run once: node scripts/migrate-app-settings.mjs
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const env = {};
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

const env = loadEnv();
const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

const sql = `
CREATE TABLE IF NOT EXISTS public.app_settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'app_settings'
    AND policyname = 'App settings are publicly readable'
  ) THEN
    CREATE POLICY "App settings are publicly readable"
      ON public.app_settings FOR SELECT USING (true);
  END IF;
END $$;
`;

const { error } = await supabase.rpc("exec_sql", { sql }).maybeSingle();

// Fallback: try direct insert to check if table already exists
if (error) {
  // Table might already exist — try a simple upsert as a health check
  const { error: checkErr } = await supabase
    .from("app_settings")
    .select("key")
    .limit(1);

  if (checkErr) {
    console.error("Migration failed and table does not exist:", error.message);
    console.error("Please run the SQL in supabase/migrations/0006_app_settings.sql manually via the Supabase dashboard SQL editor.");
    process.exit(1);
  } else {
    console.log("app_settings table already exists — skipping.");
  }
} else {
  console.log("✓ app_settings table created.");
}
