// Load the WC 2026 group-stage fixtures (src/lib/wc2026-fixtures.ts) into the
// matches table. Idempotent — upserts on api_id. Run with Node 24 (strips types):
//
//   node scripts/load-fixtures.ts
//
// Also removes the earlier fake dev group matches (api_id 9000001–9000007) seeded by
// seed-matches.mjs. The knockout placeholders (9000008+) are left untouched.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { WC2026_GROUP_FIXTURES } from "../src/lib/wc2026-fixtures.ts";

function loadEnv() {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const env: Record<string, string> = {};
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

const rows = WC2026_GROUP_FIXTURES.map((f) => ({
  api_id: f.matchNo,
  home_team: f.homeName,
  home_code: f.homeCode,
  home_flag: "",
  away_team: f.awayName,
  away_code: f.awayCode,
  away_flag: "",
  kickoff_utc: f.kickoffUtc,
  stage: "group",
  group_label: f.group,
  venue: f.venue,
  city: f.city,
  status: "upcoming",
}));

// Remove the old fake dev group matches (Mexico v Spain, etc.).
const { error: delErr } = await supabase
  .from("matches")
  .delete()
  .gte("api_id", 9000001)
  .lte("api_id", 9000007);
if (delErr) console.warn("Cleanup of dev fakes failed (continuing):", delErr.message);

const { error } = await supabase
  .from("matches")
  .upsert(rows, { onConflict: "api_id" });

if (error) {
  console.error("Load failed:", error.message);
  process.exit(1);
}
console.log(`Loaded ${rows.length} group-stage fixtures across 12 groups.`);
