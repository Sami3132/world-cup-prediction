import { redirect } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { NextMatchCard } from "@/components/home/next-match-card";
import { AwardsCard } from "@/components/home/awards-card";
import { getCurrentUser } from "@/lib/auth";
import { getPredictFeed, type FeedMatch } from "@/lib/matches";
import { getLeaderboard } from "@/lib/leaderboard-read";
import { getAwards } from "@/lib/awards";
import { scoreLine } from "@/lib/utils";

function pts(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [feed, board, awards] = await Promise.all([
    getPredictFeed(),
    getLeaderboard({ viewerUserId: user.id, limit: 1 }),
    getAwards(),
  ]);

  const now = Date.now();
  const nextMatch = feed.find(
    (m) => m.status === "upcoming" && new Date(m.kickoffUtc).getTime() > now,
  );
  const recent = feed
    .filter(
      (m) =>
        m.status === "finished" &&
        m.prediction &&
        m.prediction.pointsEarned != null,
    )
    .sort(
      (a, b) =>
        new Date(b.kickoffUtc).getTime() - new Date(a.kickoffUtc).getTime(),
    )
    .slice(0, 5);

  const name = user.display_name ?? user.username;
  const rank = board.viewer?.rank ?? null;
  const points = board.viewer?.totalPoints ?? 0;

  return (
    <>
      <TopBar title="WC 2026" />
      <PageContainer className="space-y-7 py-5">
        {/* Identity / rank */}
        <header>
          <p className="text-sm text-t2">Hi, {name}</p>
          <p className="mt-1 font-condensed text-4xl font-extrabold tabular-nums text-accent">
            {rank ? `#${rank}` : "—"}{" "}
            <span className="text-base font-semibold uppercase tracking-wide text-t3">
              Global
            </span>
          </p>
          <p className="font-condensed text-2xl font-bold tabular-nums text-text">
            {pts(points)} pts
          </p>
        </header>

        {/* Next match */}
        <section>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-t3">
            Next match
          </h2>
          {nextMatch ? (
            <NextMatchCard match={nextMatch} />
          ) : (
            <p className="rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-6 text-center text-sm text-t2">
              No upcoming matches.
            </p>
          )}
        </section>

        {/* Awards */}
        <section>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-t3">
            Awards
          </h2>
          <AwardsCard picked={Object.keys(awards.picks)} locked={awards.locked} />
        </section>

        {/* Recent results */}
        {recent.length > 0 && (
          <section>
            <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-t3">
              Recent results
            </h2>
            <div className="space-y-2">
              {recent.map((m) => (
                <RecentResult key={m.id} match={m} />
              ))}
            </div>
          </section>
        )}
      </PageContainer>
    </>
  );
}

function RecentResult({ match }: { match: FeedMatch }) {
  const p = match.prediction!;
  const h = match.homeScore ?? match.homeScore90 ?? 0;
  const a = match.awayScore ?? match.awayScore90 ?? 0;
  const earned = p.pointsEarned ?? 0;

  const label = p.scoreExact
    ? "Exact score"
    : p.resultCorrect
      ? "Right outcome"
      : "No points";
  const labelColor = p.scoreExact
    ? "text-accent"
    : p.resultCorrect
      ? "text-gold"
      : "text-t3";

  return (
    <div className="rounded-2xl border border-border-s bg-surface p-4">
      <div className="flex items-center justify-between">
        <span className="font-condensed text-base font-bold tabular-nums">
          {scoreLine(match.homeCode, h, a, match.awayCode)}
        </span>
        <span
          className={`font-condensed text-base font-bold ${earned > 0 ? "text-accent" : "text-t3"}`}
        >
          {earned > 0 ? `+${pts(earned)} pts` : "0 pts"}
        </span>
      </div>
      <p className={`mt-0.5 text-xs font-medium ${labelColor}`}>{label}</p>
    </div>
  );
}
