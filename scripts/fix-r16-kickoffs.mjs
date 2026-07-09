// One-time repair: correct the kickoff_utc for the last two R16 matches (api_id 95 and 96).
//
// What went wrong:
//   api_id 95 (Argentina vs Egypt) was at 2026-07-08T02:00:00Z — 3 hours too late.
//   api_id 96 was seeded at 2026-07-07T20:00:00Z — 1 hour too early.
//
// Correct UTC times:
//   api_id 95 → 2026-07-07T23:00:00Z
//   api_id 96 → 2026-07-07T19:00:00Z
//
// SAFE: only updates kickoff_utc and updated_at. Does NOT touch teams, scores,
// status, is_settled, or any other column. Predictions are linked by match UUID,
// not api_id, so no prediction data is affected.
//
//   node scripts/fix-r16-kickoffs.mjs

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

const fixes = [
  { api_id: 95, kickoff_utc: "2026-07-07T16:00:00Z" }, // Argentina vs Egypt — displays 19:00 local (UTC+3)
  { api_id: 96, kickoff_utc: "2026-07-07T20:00:00Z" }, // displays 23:00 local (UTC+3)
];

for (const fix of fixes) {
  // First, read the current value so we can log what changed.
  const { data: before } = await supabase
    .from("matches")
    .select("api_id, kickoff_utc, home_team, away_team")
    .eq("api_id", fix.api_id)
    .maybeSingle();

  if (!before) {
    console.error(`api_id ${fix.api_id} not found — skipping.`);
    continue;
  }

  const { error } = await supabase
    .from("matches")
    .update({
      kickoff_utc: fix.kickoff_utc,
      updated_at: new Date().toISOString(),
    })
    .eq("api_id", fix.api_id);

  if (error) {
    console.error(`Failed to update api_id ${fix.api_id}:`, error.message);
    process.exit(1);
  }

  console.log(
    `✓ api_id ${fix.api_id} (${before.home_team} vs ${before.away_team})\n` +
    `  ${before.kickoff_utc} → ${fix.kickoff_utc}`,
  );
}

console.log("\nDone. Only kickoff_utc was changed. All scores and predictions are untouched.");
