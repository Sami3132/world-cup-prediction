// Restore the 4 missing Group A matches that were overwritten by the knockout
// bracket seeder (api_ids 101-104 collided). Inserts them with new safe api_ids
// (10101-10104) as upcoming/unsettled so you can settle them from the admin page.
//
//   node scripts/restore-group-a.mjs
//
// Safe: only inserts new rows. Does NOT touch any existing match, prediction,
// or leaderboard data.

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

// The 4 Group A matches that were lost. Using 10101-10104 as safe api_ids
// that won't collide with anything. Kickoffs are the original UTC times.
const rows = [
  {
    api_id: 10101,
    home_team: "Mexico",       home_code: "MEX", home_flag: "",
    away_team: "South Africa", away_code: "RSA", away_flag: "",
    kickoff_utc: "2026-06-11T19:00:00Z",
    stage: "group", group_label: "A",
    venue: "Estadio Azteca", city: "Mexico City",
    status: "upcoming",
  },
  {
    api_id: 10102,
    home_team: "South Korea", home_code: "KOR", home_flag: "",
    away_team: "Czechia",     away_code: "CZE", away_flag: "",
    kickoff_utc: "2026-06-12T02:00:00Z",
    stage: "group", group_label: "A",
    venue: "Estadio Akron", city: "Zapopan",
    status: "upcoming",
  },
  {
    api_id: 10103,
    home_team: "Czechia",      home_code: "CZE", home_flag: "",
    away_team: "South Africa", away_code: "RSA", away_flag: "",
    kickoff_utc: "2026-06-18T16:00:00Z",
    stage: "group", group_label: "A",
    venue: "Mercedes-Benz Stadium", city: "Atlanta",
    status: "upcoming",
  },
  {
    api_id: 10104,
    home_team: "Mexico",      home_code: "MEX", home_flag: "",
    away_team: "South Korea", away_code: "KOR", away_flag: "",
    kickoff_utc: "2026-06-19T01:00:00Z",
    stage: "group", group_label: "A",
    venue: "Estadio Akron", city: "Zapopan",
    status: "upcoming",
  },
];

// Check none of these api_ids exist already.
const { data: existing } = await supabase
  .from("matches")
  .select("api_id")
  .in("api_id", rows.map((r) => r.api_id));

if (existing && existing.length > 0) {
  console.log("Some rows already exist:", existing.map((r) => r.api_id).join(", "));
  console.log("Run aborted — nothing changed.");
  process.exit(0);
}

const { error } = await supabase.from("matches").insert(rows);
if (error) {
  console.error("Insert failed:", error.message);
  process.exit(1);
}

console.log("✓ Inserted 4 Group A matches (api_ids 10101-10104).");
console.log("  Go to /admin/results and settle them with their real scores.");
console.log("  They will appear near the top of the list (sorted by kickoff).");
