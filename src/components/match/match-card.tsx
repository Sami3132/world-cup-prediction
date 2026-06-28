"use client";

import { PencilSquareIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import { Badge, LiveDot } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { FlagImage } from "@/components/ui/flag-image";
import { getCountryFlagSrc } from "@/lib/countries";
import { formatKickoffTime, stageLabel, isTbdTeams, cn } from "@/lib/utils";
import { roundGateStage } from "@/lib/predict-window";
import {
  MatchInsights,
  hasInsights,
  type FormResult,
} from "./match-insights";
import type { FeedMatch } from "@/lib/matches";
import type { GroupStanding } from "@/lib/standings";

interface MatchCardProps {
  match: FeedMatch;
  onPredict: (match: FeedMatch) => void;
  /** The match's group table (null for knockout). */
  standing?: GroupStanding | null;
  /** Each team's results so far (already keyed by code upstream). */
  homeForm?: FormResult[];
  awayForm?: FormResult[];
  /** False when this match's knockout round hasn't opened yet (previous round unfinished). */
  roundOpen?: boolean;
}

/** Trim a one-decimal points value: 4.5 → "4.5", 20.0 → "20". */
function pts(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/** The user's pick in words: "Brazil win" / "Draw" / "Draw · penalties BRA" / "2–1". */
export function predictionLabel(
  match: FeedMatch,
  p: NonNullable<FeedMatch["prediction"]>,
): string {
  const knockout = match.stage !== "group";
  const winnerCode =
    p.predictedPenWinner === "home"
      ? match.homeCode
      : p.predictedPenWinner === "away"
        ? match.awayCode
        : null;

  if (p.mode === "quick") {
    if (p.predictedResult === "draw") {
      return winnerCode ? `Draw · penalties ${winnerCode}` : "Draw";
    }
    if (p.predictedResult === "home") return `${match.homeTeam} win`;
    return `${match.awayTeam} win`;
  }
  const score = `${p.predictedHome}–${p.predictedAway}`;
  if (knockout && p.predictedHome === p.predictedAway && winnerCode) {
    return `${score} · penalties ${winnerCode}`;
  }
  return score;
}

export function MatchCard({
  match,
  onPredict,
  standing = null,
  homeForm = [],
  awayForm = [],
  roundOpen = true,
}: MatchCardProps) {
  const teamsTbd = isTbdTeams(match.homeCode, match.awayCode);
  const predictable =
    match.status === "upcoming" &&
    new Date(match.kickoffUtc) > new Date() &&
    !teamsTbd &&
    roundOpen;
  const interactive = predictable;

  // A team's own match never appears in its "results so far".
  const homeResults = homeForm.filter((f) => f.matchId !== match.id);
  const awayResults = awayForm.filter((f) => f.matchId !== match.id);
  const showInsights = hasInsights({
    standing,
    homeForm: homeResults,
    awayForm: awayResults,
  });

  const body = (
    <>
      {/* Header: local time + stage */}
      <div className="mb-3 flex items-center justify-between">
        <span className="font-condensed text-sm font-semibold tabular-nums text-t2">
          {formatKickoffTime(match.kickoffUtc)}
        </span>
        <span className="text-xs font-semibold uppercase tracking-wide text-t3">
          {stageLabel(match.stage, match.groupLabel)}
        </span>
      </div>

      {/* Teams */}
      <div className="flex items-center justify-between gap-3">
        <TeamSide
          code={match.homeCode}
          flag={match.homeFlag}
          name={match.homeTeam}
        />
        <MidColumn match={match} />
        <TeamSide
          code={match.awayCode}
          flag={match.awayFlag}
          name={match.awayTeam}
          align="right"
        />
      </div>

      {/* Footer: state-dependent */}
      <div className="mt-4">
        <CardFooter
          match={match}
          predictable={predictable}
          roundOpen={roundOpen}
        />
      </div>
    </>
  );

  // Card container holds the predict area and the insights toggle as *siblings*
  // (can't nest the toggle button inside the predict button).
  return (
    <div className="overflow-hidden rounded-2xl border border-border-s bg-surface">
      {interactive ? (
        <button
          onClick={() => onPredict(match)}
          className="block w-full p-4 text-left transition-colors hover:bg-s2 active:scale-[0.99]"
        >
          {body}
        </button>
      ) : (
        <div className="p-4">{body}</div>
      )}

      {showInsights && (
        <div className="border-t border-border px-4">
          <MatchInsights
            homeCode={match.homeCode}
            homeTeam={match.homeTeam}
            awayCode={match.awayCode}
            awayTeam={match.awayTeam}
            standing={standing}
            homeForm={homeResults}
            awayForm={awayResults}
          />
        </div>
      )}
    </div>
  );
}

function TeamSide({
  code,
  flag,
  name,
  align = "left",
}: {
  code: string;
  flag: string;
  name: string;
  align?: "left" | "right";
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 items-center gap-2.5",
        align === "right" && "flex-row-reverse text-right",
      )}
    >
      <FlagImage src={flag || (getCountryFlagSrc(code) ?? "")} code={code} name={name} size={32} />
      <span className="min-w-0 truncate text-xs text-t2">{name}</span>
    </div>
  );
}

/** The middle column: live/finished scores, or a neutral "vs" for upcoming. */
function MidColumn({ match }: { match: FeedMatch }) {
  if (match.status === "live") {
    return (
      <div className="flex shrink-0 items-center gap-1.5 font-condensed text-2xl font-extrabold tabular-nums">
        <span className="text-text">{match.homeScore ?? 0}</span>
        <span className="text-t3">–</span>
        <span className="text-text">{match.awayScore ?? 0}</span>
      </div>
    );
  }
  if (match.status === "finished") {
    const h = match.homeScore ?? match.homeScore90 ?? 0;
    const a = match.awayScore ?? match.awayScore90 ?? 0;
    const pensCode = match.penaltyWinner
      ? match.penaltyWinner === "home"
        ? match.homeCode
        : match.awayCode
      : null;
    return (
      <div className="flex shrink-0 flex-col items-center">
        <div className="flex items-center gap-1.5 font-condensed text-2xl font-extrabold tabular-nums text-t2">
          <span>{h}</span>
          <span className="text-t3">–</span>
          <span>{a}</span>
        </div>
        {pensCode && (
          <span className="text-[10px] font-semibold uppercase tracking-wide text-t3">
            penalties {pensCode}
          </span>
        )}
      </div>
    );
  }
  return <span className="shrink-0 px-1 text-xs font-medium text-t3">vs</span>;
}

function CardFooter({
  match,
  predictable,
  roundOpen,
}: {
  match: FeedMatch;
  predictable: boolean;
  roundOpen: boolean;
}) {
  // State 4 — live
  if (match.status === "live") {
    return (
      <div className="flex items-center justify-center gap-2">
        <Badge variant="live">
          <LiveDot /> Live
        </Badge>
        {match.liveMinute != null && (
          <span className="text-sm font-semibold text-live">
            {match.liveMinute}&apos;
          </span>
        )}
      </div>
    );
  }

  // States 5–8 — finished
  if (match.status === "finished") {
    if (!match.isSettled && match.prediction) {
      return (
        <p className="flex items-center justify-center gap-2 text-sm text-t3">
          <Spinner size={14} /> Calculating…
        </p>
      );
    }
    if (match.prediction && match.prediction.pointsEarned != null) {
      const earned = match.prediction.pointsEarned;
      const positive = earned > 0;
      return (
        <p className="text-center text-sm font-semibold">
          <span
            className={positive ? "text-accent" : "text-t3"}
          >
            {positive ? `+${pts(earned)} pts` : "0 pts"}
          </span>
        </p>
      );
    }
    // No prediction (state 7) — result already shown above; nothing more.
    return (
      <p className="text-center text-xs text-t3">No prediction</p>
    );
  }

  // States 1–3 — upcoming
  if (!predictable) {
    // Knockout placeholder — matchup not decided yet, so no prediction possible.
    if (isTbdTeams(match.homeCode, match.awayCode)) {
      return (
        <p className="flex items-center justify-center gap-1.5 text-xs text-t3">
          <LockClosedIcon className="h-3.5 w-3.5" />
          Teams to be decided
        </p>
      );
    }
    // Round not open yet — teams may be known, but the previous round is still
    // in progress (no concurrent predictions across rounds).
    if (!roundOpen) {
      const gate = roundGateStage(match.stage);
      return (
        <p className="flex items-center justify-center gap-1.5 text-xs text-t3">
          <LockClosedIcon className="h-3.5 w-3.5" />
          {gate ? `Opens after the ${stageLabel(gate)}` : "Locked"}
        </p>
      );
    }
    // Locked (kickoff passed) — surface the user's pick if they made one.
    if (match.prediction) {
      return (
        <span className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-s2/60 text-sm font-semibold text-t2">
          <LockClosedIcon className="h-4 w-4 text-t3" />
          {predictionLabel(match, match.prediction)}
          <span className="text-t3">· locked</span>
        </span>
      );
    }
    return (
      <p className="flex items-center justify-center gap-1.5 text-xs text-t3">
        <LockClosedIcon className="h-3.5 w-3.5" />
        Locked · no prediction
      </p>
    );
  }

  const p = match.prediction;
  if (!p) {
    // State 1
    return (
      <span className="flex h-11 w-full items-center justify-center rounded-xl bg-accent font-bold text-bg shadow-glow-green">
        Predict
      </span>
    );
  }

  // States 2 & 3 — show the pick, editable
  return (
    <span className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-s bg-s2 text-sm font-semibold text-text">
      <PencilSquareIcon className="h-4 w-4 text-t2" />
      {predictionLabel(match, p)}
      <span className="text-t3">· edit</span>
    </span>
  );
}
