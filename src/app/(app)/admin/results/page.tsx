import { notFound, redirect } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import {
  ResultEntryList,
  type AdminMatch,
} from "@/components/admin/result-entry-list";
import { AwardSettleList } from "@/components/admin/award-settle-list";
import { CelebrationToggle } from "@/components/admin/celebration-toggle";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getAwardSettleStates } from "@/lib/awards";
import { getCelebrationData } from "@/lib/celebration";

export default async function AdminResultsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isAdmin(user)) notFound();

  const supabase = await createClient();
  const [{ data: matches }, awardStates, celebration] = await Promise.all([
    supabase
      .from("matches")
      .select(
        "id, stage, group_label, home_code, away_code, home_team, away_team, kickoff_utc, status, home_score_90, away_score_90, home_score_120, away_score_120, went_to_extra_time, penalty_winner",
      )
      .order("kickoff_utc", { ascending: true }),
    getAwardSettleStates(),
    getCelebrationData(),
  ]);

  const adminMatches: AdminMatch[] = (matches ?? []).map((m) => ({
    id: m.id,
    stage: m.stage,
    groupLabel: m.group_label,
    homeCode: m.home_code,
    awayCode: m.away_code,
    homeTeam: m.home_team,
    awayTeam: m.away_team,
    kickoffUtc: m.kickoff_utc,
    status: m.status,
    homeScore90: m.home_score_90,
    awayScore90: m.away_score_90,
    homeScore120: m.home_score_120,
    awayScore120: m.away_score_120,
    wentToExtraTime: m.went_to_extra_time,
    penaltyWinner: m.penalty_winner,
  }));

  return (
    <>
      <TopBar title="Admin" />
      <PageContainer className="py-4 space-y-8">
        {/* ── Match results ── */}
        <section>
          <h2 className="mb-3 font-condensed text-xl font-bold uppercase tracking-tight">
            Match Results
          </h2>
          <p className="mb-4 text-sm text-t2">
            Enter the 90-minute score for a match to settle it — predictions are
            scored and the leaderboard updates immediately. Re-enter to correct a
            result. Knockout matches add extra-time and penalty-shootout fields.
          </p>
          <ResultEntryList matches={adminMatches} />
        </section>

        {/* ── Award winners ── */}
        <section>
          <h2 className="mb-3 font-condensed text-xl font-bold uppercase tracking-tight">
            Award Winners
          </h2>
          <p className="mb-4 text-sm text-t2">
            Declare the real-world winner for each award. Users who predicted
            correctly earn full points for their locked tier. Multiple winners
            are supported for shared awards (e.g. co-Golden Boot holders).
            Re-settling updates the result.
          </p>
          <AwardSettleList states={awardStates} />
        </section>

        {/* ── Celebration ── */}
        <section>
          <h2 className="mb-3 font-condensed text-xl font-bold uppercase tracking-tight">
            Tournament Celebration
          </h2>
          <p className="mb-4 text-sm text-t2">
            Publish the end-of-tournament celebration. All users who joined
            before this is published will see a confetti celebration with the
            winner and their personal stats. Only publish once all matches and
            awards are settled.
          </p>
          <CelebrationToggle active={celebration.active} />
        </section>
      </PageContainer>
    </>
  );
}