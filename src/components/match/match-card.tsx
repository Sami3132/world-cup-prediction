"use client";

import { PencilSquareIcon } from "@heroicons/react/24/outline";
import { Badge, LiveDot } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { FlagImage } from "@/components/ui/flag-image";
import { getCountryFlagSrc } from "@/lib/countries";
import { formatKickoffTime, stageLabel, cn } from "@/lib/utils";
import type { FeedMatch } from "@/lib/matches";

interface MatchCardProps {
  match: FeedMatch;
  onPredict: (match: FeedMatch) => void;
}

/** Trim a one-decimal points value: 4.5 → "4.5", 20.0 → "20". */
function pts(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function MatchCard({ match, onPredict }: MatchCardProps) {
  const predictable =
    match.status === "upcoming" && new Date(match.kickoffUtc) > new Date();
  const interactive = predictable;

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
        <CardFooter match={match} predictable={predictable} />
      </div>
    </>
  );

  if (interactive) {
    return (
      <button
        onClick={() => onPredict(match)}
        className="w-full rounded-2xl border border-border-s bg-surface p-4 text-left transition-colors hover:bg-s2 active:scale-[0.99]"
      >
        {body}
      </button>
    );
  }
  return (
    <div className="rounded-2xl border border-border-s bg-surface p-4">{body}</div>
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
    return (
      <div className="flex shrink-0 items-center gap-1.5 font-condensed text-2xl font-extrabold tabular-nums text-t2">
        <span>{h}</span>
        <span className="text-t3">–</span>
        <span>{a}</span>
      </div>
    );
  }
  return <span className="shrink-0 px-1 text-xs font-medium text-t3">vs</span>;
}

function CardFooter({
  match,
  predictable,
}: {
  match: FeedMatch;
  predictable: boolean;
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
    return <p className="text-center text-xs text-t3">Locked</p>;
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
  const label =
    p.mode === "quick"
      ? p.predictedResult === "draw"
        ? "Draw"
        : p.predictedResult === "home"
          ? `${match.homeTeam} win`
          : `${match.awayTeam} win`
      : `${p.predictedHome}–${p.predictedAway}`;

  return (
    <span className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-s bg-s2 text-sm font-semibold text-text">
      <PencilSquareIcon className="h-4 w-4 text-t2" />
      {label}
      <span className="text-t3">· edit</span>
    </span>
  );
}
