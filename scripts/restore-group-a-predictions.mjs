// Restore predictions for the 4 missing Group A matches.
//
// Rules:
//   - Match 10101 (Mexico vs South Africa, Jun 11 19:00 UTC):
//       Users who joined before kickoff → quick "home" = 3 pts
//       ChronicLoser → exact score 2–0 = 5 pts
//   - Match 10102 (South Korea vs Czechia, Jun 12 02:00 UTC):
//       Users who joined before kickoff → quick "home" = 3 pts
//       ChronicLoser → exact score 2–1 = 5 pts
//   - Matches 10103 / 10104: no auto-predictions (you can add to MANUAL_OVERRIDES)
//
// MANUAL_OVERRIDES: add extra remembered predictions here.
// These take priority over the auto-rules and are inserted regardless of signup date.
// Format: { username, api_id, mode, predicted_result?, predicted_home?, predicted_away?, points }
//
//   node scripts/restore-group-a-predictions.mjs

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

// ─── MATCH CONFIG ────────────────────────────────────────────────────────────
// The 2 matches we're restoring with auto-rules.
const MATCH_RULES = [
  {
    api_id: 10101,
    kickoff: "2026-06-11T19:00:00Z",   // users must have joined before this
    actual_home: 2, actual_away: 0,     // Mexico 2–0 South Africa (home win)
    auto_result: "home",                // quick prediction given to present users
    auto_points: 3,                     // quick correct = 3 pts
  },
  {
    api_id: 10102,
    kickoff: "2026-06-12T02:00:00Z",   // users must have joined before this
    actual_home: 2, actual_away: 1,    // South Korea 2–1 Czechia (home win)
    auto_result: "home",               // quick prediction given to present users
    auto_points: 3,                    // quick correct = 3 pts
  },
];

// ─── MANUAL OVERRIDES ────────────────────────────────────────────────────────
// Add more specific remembered predictions here. These override auto-rules.
// Leave empty to use auto-rules only.
// Points are hardcoded:
//   mode "score" exact = 5, correct outcome = 2, wrong = 0
//   mode "quick" correct = 3, wrong = 0
const MANUAL_OVERRIDES = [
  // ChronicLoser got exact score on the South Korea vs Czechia match only
  // (he joined after the Mexico vs South Africa kickoff so missed that one)
  { username: "ChronicLoser", api_id: 10102, mode: "score", predicted_home: 2, predicted_away: 1 },

  // Add more here if you remember others:
  // { username: "SomeUser", api_id: 10101, mode: "quick", predicted_result: "home" },
  // { username: "SomeUser", api_id: 10101, mode: "score", predicted_home: 1, predicted_away: 0 },
];

// ─── SCORING ─────────────────────────────────────────────────────────────────
function getResult(home, away) {
  if (home > away) return "home";
  if (home < away) return "away";
  return "draw";
}

function scoreGroupPrediction(pred, rule) {
  if (pred.mode === "quick") {
    const correct = pred.predicted_result === getResult(rule.actual_home, rule.actual_away);
    return { points_earned: correct ? 3 : 0, result_correct: correct, score_exact: false };
  }
  const exact = pred.predicted_home === rule.actual_home && pred.predicted_away === rule.actual_away;
  const resultCorrect = getResult(pred.predicted_home, pred.predicted_away) === getResult(rule.actual_home, rule.actual_away);
  if (exact) return { points_earned: 5, result_correct: true, score_exact: true };
  if (resultCorrect) return { points_earned: 2, result_correct: true, score_exact: false };
  return { points_earned: 0, result_correct: false, score_exact: false };
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
const env = loadEnv();
const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

// Load the 4 restored matches.
const { data: matches } = await supabase
  .from("matches")
  .select("id, api_id, home_team, away_team, status, is_settled")
  .in("api_id", [10101, 10102, 10103, 10104]);

if (!matches?.length) {
  console.error("Group A matches not found. Run restore-group-a.mjs first.");
  process.exit(1);
}
const matchByApiId = new Map(matches.map((m) => [m.api_id, m]));

// Warn if matches aren't settled yet.
for (const rule of MATCH_RULES) {
  const m = matchByApiId.get(rule.api_id);
  if (m && !m.is_settled) {
    console.warn(`⚠ Match api_id ${rule.api_id} (${m.home_team} vs ${m.away_team}) is not settled yet.`);
    console.warn("  Settle it from /admin/results first for scores to appear correctly.");
  }
}

// Load all users with signup dates.
const { data: allUsers } = await supabase
  .from("users")
  .select("id, username, created_at");

const userByUsername = new Map((allUsers ?? []).map((u) => [u.username.toLowerCase(), u]));

// Build the full list of predictions to insert.
// Key: "username:api_id" → prediction row
const toInsert = new Map();

// Step 1: auto-rules (present users get quick correct).
for (const rule of MATCH_RULES) {
  const kickoffMs = new Date(rule.kickoff).getTime();
  for (const user of allUsers ?? []) {
    const joinedMs = new Date(user.created_at).getTime();
    if (joinedMs >= kickoffMs) continue; // joined after kickoff — skip
    const key = `${user.username.toLowerCase()}:${rule.api_id}`;
    toInsert.set(key, {
      user_id: user.id,
      match_id: matchByApiId.get(rule.api_id)?.id,
      mode: "quick",
      predicted_result: rule.auto_result,
      predicted_home: null,
      predicted_away: null,
      predicted_pen_winner: null,
      ...scoreGroupPrediction({ mode: "quick", predicted_result: rule.auto_result }, rule),
    });
  }
}

// Step 2: manual overrides (replace auto-rule for that user+match if exists).
for (const override of MANUAL_OVERRIDES) {
  const user = userByUsername.get(override.username.toLowerCase());
  if (!user) {
    console.warn(`⚠ Manual override: user "${override.username}" not found — skipping`);
    continue;
  }
  const rule = MATCH_RULES.find((r) => r.api_id === override.api_id);
  if (!rule) {
    console.warn(`⚠ Manual override: api_id ${override.api_id} not in MATCH_RULES — skipping`);
    continue;
  }
  const match = matchByApiId.get(override.api_id);
  if (!match) continue;
  const key = `${override.username.toLowerCase()}:${override.api_id}`;
  toInsert.set(key, {
    user_id: user.id,
    match_id: match.id,
    mode: override.mode,
    predicted_result: override.predicted_result ?? null,
    predicted_home: override.predicted_home ?? null,
    predicted_away: override.predicted_away ?? null,
    predicted_pen_winner: null,
    ...scoreGroupPrediction(override, rule),
  });
}

console.log(`\nPreparing to insert ${toInsert.size} predictions...`);

let inserted = 0;
let skipped = 0;
let errors = 0;

for (const [key, row] of toInsert) {
  const [username] = key.split(":");
  const match = matches.find((m) => m.id === row.match_id);

  // Skip if prediction already exists.
  const { data: existing } = await supabase
    .from("predictions")
    .select("id")
    .eq("user_id", row.user_id)
    .eq("match_id", row.match_id)
    .maybeSingle();

  if (existing) {
    skipped++;
    continue;
  }

  const { error } = await supabase.from("predictions").insert(row);
  if (error) {
    console.error(`✗ Failed for ${username} on api_id ${match?.api_id}:`, error.message);
    errors++;
  } else {
    const label = row.mode === "quick"
      ? `quick "${row.predicted_result}"`
      : `score ${row.predicted_home}–${row.predicted_away}`;
    console.log(`✓ ${username.padEnd(20)} | ${match?.home_team} vs ${match?.away_team} | ${label} | ${row.points_earned} pts`);
    inserted++;
  }
}

console.log(`\nDone: ${inserted} inserted, ${skipped} skipped, ${errors} errors.`);

// Rebuild leaderboard cache.
if (inserted > 0) {
  console.log("\nRebuilding leaderboard cache...");
  for (const user of allUsers ?? []) {
    const { data: preds } = await supabase
      .from("predictions")
      .select("points_earned, result_correct, score_exact")
      .eq("user_id", user.id)
      .not("points_earned", "is", null);
    const { data: awards } = await supabase
      .from("award_predictions")
      .select("points_earned")
      .eq("user_id", user.id);
    const matchPts = preds?.reduce((s, p) => s + (p.points_earned ?? 0), 0) ?? 0;
    const awardPts = awards?.reduce((s, a) => s + (a.points_earned ?? 0), 0) ?? 0;
    await supabase.from("leaderboard_cache").upsert({
      user_id: user.id,
      total_points: matchPts + awardPts,
      match_points: matchPts,
      award_points: awardPts,
      predictions_made: preds?.length ?? 0,
      correct_results: preds?.filter((p) => p.result_correct).length ?? 0,
      exact_scores: preds?.filter((p) => p.score_exact).length ?? 0,
      last_updated: new Date().toISOString(),
    });
  }
  console.log("✓ Leaderboard rebuilt.");
}
