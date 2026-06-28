import { notFound, redirect } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import {
  ResultEntryList,
  type AdminMatch,
} from "@/components/admin/result-entry-list";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AdminResultsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isAdmin(user)) notFound(); // hide existence from non-admins

  const supabase = await createClient();
  const { data: matches } = await supabase
    .from("matches")
    .select(
      "id, stage, group_label, home_code, away_code, home_team, away_team, kickoff_utc, status, home_score_90, away_score_90, home_score_120, away_score_120, went_to_extra_time, penalty_winner",
    )
    .order("kickoff_utc", { ascending: true });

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
      <TopBar title="Enter results" />
      <PageContainer className="py-4">
        <p className="mb-4 text-sm text-t2">
          Enter the 90-minute score for a match to settle it — predictions are
          scored and the leaderboard updates immediately. Re-enter to correct a
          result. Knockout matches add extra-time and penalty-shootout fields.
        </p>
        <ResultEntryList matches={adminMatches} />
      </PageContainer>
    </>
  );
}
