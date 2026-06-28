// Seed the full knockout bracket (Round of 16 → Final) as TBD placeholder rows,
// keyed by FIFA match number so winners can be written forward on settle and the
// rounds become predictable once their teams are decided. R32 (api_id 73–88) is
// loaded elsewhere with real teams and is left untouched.
//
//   node scripts/seed-knockout-bracket.mjs
//
// Idempotent: upserts on api_id, and removes the old illustrative stubs
// (9000008/9/10) seeded by scripts/seed-matches.mjs. Service-role key (server-only).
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

// TBD placeholder. Teams are filled by settle-time propagation; kickoff_utc per
// the official round window (drives the prediction deadline). Venue/city left null.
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

// Official 2026 knockout windows: R16 Jul 4–7, QF Jul 9–11, SF Jul 14/15,
// third place Jul 18, final Jul 19. Times in UTC (≈ US evening kickoffs).
const rows = [
  // Round of 16 (89–96)
  m(89, "2026-07-04T20:00:00Z", "r16"),
  m(90, "2026-07-05T00:00:00Z", "r16"),
  m(91, "2026-07-05T20:00:00Z", "r16"),
  m(92, "2026-07-06T00:00:00Z", "r16"),
  m(93, "2026-07-06T20:00:00Z", "r16"),
  m(94, "2026-07-07T00:00:00Z", "r16"),
  m(95, "2026-07-07T20:00:00Z", "r16"),
  m(96, "2026-07-07T23:00:00Z", "r16"),
  // Quarter-finals (97–100)
  m(97, "2026-07-09T20:00:00Z", "qf"),
  m(98, "2026-07-10T00:00:00Z", "qf"),
  m(99, "2026-07-11T20:00:00Z", "qf"),
  m(100, "2026-07-11T23:00:00Z", "qf"),
  // Semi-finals (101–102)
  m(101, "2026-07-14T23:00:00Z", "sf"),
  m(102, "2026-07-15T23:00:00Z", "sf"),
  // Third-place play-off (103) & Final (104)
  m(103, "2026-07-18T19:00:00Z", "third_place"),
  m(104, "2026-07-19T19:00:00Z", "final"),
];

const { error: upErr } = await supabase
  .from("matches")
  .upsert(rows, { onConflict: "api_id" });
if (upErr) {
  console.error("Seed failed:", upErr.message);
  process.exit(1);
}

// Remove the old illustrative stubs so no duplicate TBD final/r16 rows linger.
const { error: delErr } = await supabase
  .from("matches")
  .delete()
  .in("api_id", [9000008, 9000009, 9000010]);
if (delErr) {
  console.error("Stub cleanup failed:", delErr.message);
  process.exit(1);
}

console.log(`Seeded ${rows.length} knockout bracket rows; removed legacy stubs.`);
