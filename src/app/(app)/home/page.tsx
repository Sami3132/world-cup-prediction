import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRightIcon, TrophyIcon } from "@heroicons/react/24/outline";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { NextMatchCard } from "@/components/home/next-match-card";
import { getCurrentUser } from "@/lib/auth";
import { getPredictFeed, type FeedMatch } from "@/lib/matches";
import { getLeaderboard } from "@/lib/leaderboard-read";
import { scoreLine } from "@/lib/utils";

function pts(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [feed, board] = await Promise.all([
    getPredictFeed(),
    getLeaderboard({ viewerUserId: user.id, limit: 1 }),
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

        {/* Awards nudge */}
        <section>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-t3">
            Awards
          </h2>
          <Link
            href="/predict/awards"
            className="flex items-center gap-3 rounded-2xl border border-border-s bg-surface p-4 transition-colors hover:bg-s2"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-dim text-gold">
              <TrophyIcon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-text">
                Make your award picks
              </span>
              <span className="block text-xs text-t2">
                Winner, golden boot and more — lock before the Round of 16 ends.
              </span>
            </span>
            <ChevronRightIcon className="h-5 w-5 shrink-0 text-t3" />
          </Link>
        </section>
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
