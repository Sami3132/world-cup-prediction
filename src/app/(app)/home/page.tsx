import { redirect } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { NextMatchCard } from "@/components/home/next-match-card";
import { AwardsCard } from "@/components/home/awards-card";
import { FlagImage } from "@/components/ui/flag-image";
import { getCurrentUser } from "@/lib/auth";
import { getPredictFeed, type FeedMatch } from "@/lib/matches";
import { getLeaderboard } from "@/lib/leaderboard-read";
import { getAwards } from "@/lib/awards";
import { getGroupStandings } from "@/lib/standings";
import { getCountryFlagSrc } from "@/lib/countries";
import { stageLabel, isTbdTeams } from "@/lib/utils";
import { isRoundOpen } from "@/lib/predict-window";

function pts(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [feed, board, awards, standings] = await Promise.all([
    getPredictFeed(),
    getLeaderboard({ viewerUserId: user.id, limit: 1 }),
    getAwards(),
    getGroupStandings(),
  ]);

  const now = Date.now();
  // Skip knockout placeholders and not-yet-open rounds — the "next match" should
  // be one you can actually predict right now.
  const nextMatch = feed.find(
    (m) =>
      m.status === "upcoming" &&
      new Date(m.kickoffUtc).getTime() > now &&
      !isTbdTeams(m.homeCode, m.awayCode) &&
      isRoundOpen(m.stage, feed),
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
            <NextMatchCard
              match={nextMatch}
              standings={standings}
              allMatches={feed}
            />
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
  // Final non-penalty score (settle writes it to home_score); 90' as a fallback.
  const h = match.homeScore ?? match.homeScore90 ?? 0;
  const a = match.awayScore ?? match.awayScore90 ?? 0;
  const earned = p.pointsEarned ?? 0;
  const knockout = match.stage !== "group";
  const pensCode = match.penaltyWinner
    ? match.penaltyWinner === "home"
      ? match.homeCode
      : match.awayCode
    : null;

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

  // What the user predicted, in words.
  const pickWinnerCode =
    p.predictedPenWinner === "home"
      ? match.homeCode
      : p.predictedPenWinner === "away"
        ? match.awayCode
        : null;
  const pick =
    p.mode === "score"
      ? knockout && p.predictedHome === p.predictedAway && pickWinnerCode
        ? `${p.predictedHome}–${p.predictedAway} · penalties ${pickWinnerCode}`
        : `${p.predictedHome}–${p.predictedAway}`
      : p.predictedResult === "home"
        ? `${match.homeCode} win`
        : p.predictedResult === "away"
          ? `${match.awayCode} win`
          : pickWinnerCode
            ? `Draw · penalties ${pickWinnerCode}`
            : "Draw";

  return (
    <div className="rounded-2xl border border-border-s bg-surface p-4">
      {/* Result */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <FlagImage
            src={match.homeFlag || (getCountryFlagSrc(match.homeCode) ?? "")}
            code={match.homeCode}
            name={match.homeTeam}
            size={20}
          />
          <span className="text-sm font-medium text-text">{match.homeCode}</span>
          <span className="font-condensed text-lg font-bold tabular-nums text-text">
            {h}–{a}
          </span>
          <span className="text-sm font-medium text-text">{match.awayCode}</span>
          <FlagImage
            src={match.awayFlag || (getCountryFlagSrc(match.awayCode) ?? "")}
            code={match.awayCode}
            name={match.awayTeam}
            size={20}
          />
          {pensCode && (
            <span className="text-[10px] font-semibold uppercase tracking-wide text-t3">
              penalties {pensCode}
            </span>
          )}
        </div>
        <span
          className={`shrink-0 font-condensed text-base font-bold tabular-nums ${earned > 0 ? "text-accent" : "text-t3"}`}
        >
          {earned > 0 ? `+${pts(earned)}` : "0"} pts
        </span>
      </div>

      {/* Your prediction + outcome */}
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2 text-xs">
        <span className="min-w-0 truncate text-t2">
          {stageLabel(match.stage, match.groupLabel)} · You picked{" "}
          <span className="font-medium text-text">{pick}</span>
          <span className="ml-1 text-t3">
            ({p.mode === "score" ? "Score" : "Quick"})
          </span>
        </span>
        <span className={`shrink-0 font-medium ${labelColor}`}>{label}</span>
      </div>
    </div>
  );
}
