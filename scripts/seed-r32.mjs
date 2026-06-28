// Seed the real Round of 32 fixtures (WC 2026), match numbers M73–M88 — fully
// resolved bracket, both teams known for all 16. Idempotent: upserts on api_id.
//
//   node scripts/seed-r32.mjs
//
// Kickoffs are stored UTC. Source times were ET (EDT = UTC-4), converted here.
// Reads Supabase creds from .env.local (service-role key, server-only).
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

const team = (name, code) => ({ team: name, code });

const row = (api_id, home, away, kickoff_utc, venue, city) => ({
  api_id,
  home_team: home.team,
  home_code: home.code,
  home_flag: "",
  away_team: away.team,
  away_code: away.code,
  away_flag: "",
  kickoff_utc,
  stage: "r32",
  group_label: null,
  venue,
  city,
  status: "upcoming",
});

const rows = [
  // Sun Jun 28
  row(73, team("South Africa", "RSA"), team("Canada", "CAN"), "2026-06-28T19:00:00Z", "SoFi Stadium", "Inglewood, California"),
  // Mon Jun 29
  row(76, team("Brazil", "BRA"), team("Japan", "JPN"), "2026-06-29T17:00:00Z", "NRG Stadium", "Houston, Texas"),
  row(74, team("Germany", "GER"), team("Paraguay", "PAR"), "2026-06-29T20:30:00Z", "Gillette Stadium", "Foxborough, Massachusetts"),
  row(75, team("Netherlands", "NED"), team("Morocco", "MAR"), "2026-06-30T01:00:00Z", "Estadio BBVA", "Monterrey, Nuevo León"),
  // Tue Jun 30
  row(78, team("Côte d'Ivoire", "CIV"), team("Norway", "NOR"), "2026-06-30T17:00:00Z", "AT&T Stadium", "Arlington, Texas"),
  row(77, team("France", "FRA"), team("Sweden", "SWE"), "2026-06-30T21:00:00Z", "MetLife Stadium", "East Rutherford, New Jersey"),
  row(79, team("Mexico", "MEX"), team("Ecuador", "ECU"), "2026-07-01T01:00:00Z", "Estadio Azteca", "Mexico City"),
  // Wed Jul 1
  row(80, team("England", "ENG"), team("DR Congo", "COD"), "2026-07-01T16:00:00Z", "Mercedes-Benz Stadium", "Atlanta, Georgia"),
  row(82, team("Belgium", "BEL"), team("Senegal", "SEN"), "2026-07-01T20:00:00Z", "Lumen Field", "Seattle, Washington"),
  row(81, team("United States", "USA"), team("Bosnia & Herzegovina", "BIH"), "2026-07-02T00:00:00Z", "Levi's Stadium", "Santa Clara, California"),
  // Thu Jul 2
  row(84, team("Spain", "ESP"), team("Austria", "AUT"), "2026-07-02T19:00:00Z", "SoFi Stadium", "Inglewood, California"),
  row(83, team("Portugal", "POR"), team("Croatia", "CRO"), "2026-07-02T23:00:00Z", "BMO Field", "Toronto, Ontario"),
  row(85, team("Switzerland", "SUI"), team("Algeria", "ALG"), "2026-07-03T03:00:00Z", "BC Place", "Vancouver, British Columbia"),
  // Fri Jul 3
  row(88, team("Australia", "AUS"), team("Egypt", "EGY"), "2026-07-03T18:00:00Z", "AT&T Stadium", "Arlington, Texas"),
  row(86, team("Argentina", "ARG"), team("Cabo Verde", "CPV"), "2026-07-03T22:00:00Z", "Hard Rock Stadium", "Miami Gardens, Florida"),
  row(87, team("Colombia", "COL"), team("Ghana", "GHA"), "2026-07-04T01:30:00Z", "Arrowhead Stadium", "Kansas City, Missouri"),
];

// Remove the old generic R32 placeholder (real R32 fixtures now exist).
const { error: delErr } = await supabase
  .from("matches")
  .delete()
  .eq("api_id", 9000008);
if (delErr) console.warn("Could not remove old r32 placeholder (continuing):", delErr.message);

const { error } = await supabase
  .from("matches")
  .upsert(rows, { onConflict: "api_id" });

if (error) {
  console.error("Seed failed:", error.message);
  process.exit(1);
}
console.log(`Seeded ${rows.length} Round of 32 fixtures (M73–M88).`);
