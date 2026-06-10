// Seed the knockout-round placeholder matches (Round of 32 → Final) as TBD-style
// fixtures, so the bracket exists in the feed before the group stage decides teams.
// Real group-stage fixtures come from scripts/load-fixtures.ts instead.
// Idempotent — upserts on api_id.
//
//   node scripts/seed-matches.mjs
//
// Reads Supabase creds from .env.local. Uses the service-role key (server-only).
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

// Knockout placeholders. Teams are TBD until the group stage resolves them; dates
// are the real round windows. FlagImage shows the code chip ("TBD") when flag is "".
const m = (api_id, kickoff, stage) => ({
  api_id,
  home_team: "To be determined",
  home_code: "TBD",
  home_flag: "",
  away_team: "To be determined",
  away_code: "TBD",
  away_flag: "",
  kickoff_utc: kickoff,
  stage,
  group_label: null,
  venue: null,
  city: null,
  status: "upcoming",
});

const rows = [
  m(9000008, "2026-06-28T20:00:00Z", "r32"),
  m(9000009, "2026-07-04T20:00:00Z", "r16"),
  m(9000010, "2026-07-19T19:00:00Z", "final"),
];

const { error } = await supabase
  .from("matches")
  .upsert(rows, { onConflict: "api_id" });

if (error) {
  console.error("Seed failed:", error.message);
  process.exit(1);
}
console.log(`Seeded ${rows.length} knockout placeholder matches.`);
