// Fix kickoff_utc for QF, SF, third-place, and Final matches.
// Times sourced from official FIFA/ESPN schedule (EDT = UTC-4).
//
// SAFE: only updates kickoff_utc and updated_at.
// Does NOT touch teams, scores, status, is_settled, or predictions.
//
//   node scripts/fix-qf-sf-final-kickoffs.mjs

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

// All times in UTC (source: ESPN/FIFA, EDT = UTC-4)
// QF
//   97: France vs Morocco     — Jul 9,  4pm ET  = 20:00 UTC
//   98: Spain vs Belgium      — Jul 10, 3pm ET  = 19:00 UTC
//   99: Norway vs England     — Jul 11, 5pm ET  = 21:00 UTC
//  100: QF4                   — Jul 11, 9pm ET  = 01:00 UTC Jul 12
// SF
//  101: SF1                   — Jul 14, 3pm ET  = 19:00 UTC
//  102: SF2                   — Jul 15, 3pm ET  = 19:00 UTC
// 3rd place
//  103: 3rd place             — Jul 18, 5pm ET  = 21:00 UTC
// Final
//  104: Final                 — Jul 19, 3pm ET  = 19:00 UTC

const fixes = [
  { api_id: 97,  kickoff_utc: "2026-07-09T20:00:00Z" }, // QF1: France vs Morocco,   4pm ET
  { api_id: 98,  kickoff_utc: "2026-07-10T19:00:00Z" }, // QF2: Spain vs Belgium,    3pm ET
  { api_id: 99,  kickoff_utc: "2026-07-11T21:00:00Z" }, // QF3: Norway vs England,   5pm ET
  { api_id: 100, kickoff_utc: "2026-07-12T01:00:00Z" }, // QF4:                      9pm ET Jul 11
  { api_id: 101, kickoff_utc: "2026-07-14T19:00:00Z" }, // SF1:                      3pm ET
  { api_id: 102, kickoff_utc: "2026-07-15T19:00:00Z" }, // SF2:                      3pm ET
  { api_id: 103, kickoff_utc: "2026-07-18T21:00:00Z" }, // 3rd place:                5pm ET
  { api_id: 104, kickoff_utc: "2026-07-19T19:00:00Z" }, // Final:                    3pm ET
];

for (const fix of fixes) {
  const { data: before } = await supabase
    .from("matches")
    .select("api_id, kickoff_utc, home_team, away_team, stage")
    .eq("api_id", fix.api_id)
    .maybeSingle();

  if (!before) {
    console.error(`api_id ${fix.api_id} not found — skipping.`);
    continue;
  }

  // Skip if already correct.
  const current = new Date(before.kickoff_utc).toISOString();
  const target  = new Date(fix.kickoff_utc).toISOString();
  if (current === target) {
    console.log(`  api_id ${fix.api_id} already correct (${fix.kickoff_utc}) — skipped.`);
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
    `✓ api_id ${fix.api_id} [${before.stage}] (${before.home_team} vs ${before.away_team})\n` +
    `  ${before.kickoff_utc} → ${fix.kickoff_utc}`,
  );
}

console.log("\nDone. Only kickoff_utc was changed. All scores and predictions are untouched.");
