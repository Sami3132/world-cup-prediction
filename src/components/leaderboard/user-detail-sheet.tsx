"use client";

import { useEffect, useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { FlagImage } from "@/components/ui/flag-image";
import { Spinner } from "@/components/ui/spinner";
import { getCountryFlagSrc, getCountryName } from "@/lib/countries";
import { stageLabel, formatKickoffDate } from "@/lib/utils";
import {
  CheckCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import type { UserDetail, UserPredictionDetail } from "@/lib/user-detail";

interface UserDetailSheetProps {
  /** User to show; the sheet is open whenever this is non-null. */
  userId: string | null;
  /** Username for the header, shown instantly before the fetch resolves. */
  username?: string | null;
  favoriteCountry?: string | null;
  onClose: () => void;
}

function fmtPts(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/** "BRA win" / "Draw" / "Draw · penalties BRA" / "2–1" / "1–1 · penalties BRA" for the pick. */
function pickLabel(p: UserPredictionDetail): string {
  const knockout = p.stage !== "group";
  const winnerCode =
    p.predictedPenWinner === "home"
      ? p.homeCode
      : p.predictedPenWinner === "away"
        ? p.awayCode
        : null;

  if (p.mode === "score") {
    const score = `${p.predictedHome}–${p.predictedAway}`;
    return knockout && p.predictedHome === p.predictedAway && winnerCode
      ? `${score} · penalties ${winnerCode}`
      : score;
  }
  if (p.predictedResult === "home") return `${p.homeCode} win`;
  if (p.predictedResult === "away") return `${p.awayCode} win`;
  return winnerCode ? `Draw · penalties ${winnerCode}` : "Draw";
}

function PredictionRow({ p }: { p: UserPredictionDetail }) {
  const hasScore = p.homeScore != null && p.awayScore != null;
  const settled = p.isSettled && p.pointsEarned != null;

  // Points tier colour.
  let badge: React.ReactNode = null;
  if (p.status === "live") {
    badge = (
      <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-live">
        <span className="h-1.5 w-1.5 animate-live-pulse rounded-full bg-live" />
        {p.liveMinute ? `${p.liveMinute}'` : "Live"}
      </span>
    );
  } else if (settled) {
    const tier = p.scoreExact
      ? "text-pts-high"
      : p.resultCorrect
        ? "text-pts-mid"
        : "text-pts-zero";
    badge = (
      <span className={`font-condensed text-sm font-bold tabular-nums ${tier}`}>
        {p.pointsEarned! > 0 ? `+${fmtPts(p.pointsEarned!)}` : "0"} pts
      </span>
    );
  } else {
    badge = <span className="text-xs text-t3">calculating…</span>;
  }

  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-t3">
          <span>{stageLabel(p.stage, p.groupLabel)}</span>
          <span className="text-t3/60">·</span>
          <span>{formatKickoffDate(p.kickoffUtc)}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <FlagImage
            src={p.homeFlag || (getCountryFlagSrc(p.homeCode) ?? "")}
            code={p.homeCode}
            name={p.homeTeam}
            size={18}
          />
          <span className="font-medium text-text">{p.homeCode}</span>
          <span className="font-condensed font-bold tabular-nums text-text">
            {hasScore ? `${p.homeScore}–${p.awayScore}` : "vs"}
          </span>
          <span className="font-medium text-text">{p.awayCode}</span>
          <FlagImage
            src={p.awayFlag || (getCountryFlagSrc(p.awayCode) ?? "")}
            code={p.awayCode}
            name={p.awayTeam}
            size={18}
          />
          {p.penaltyWinner && (
            <span className="text-[10px] font-semibold uppercase tracking-wide text-t3">
              penalties {p.penaltyWinner === "home" ? p.homeCode : p.awayCode}
            </span>
          )}
        </div>
        <div className="mt-1 text-xs text-t2">
          Picked{" "}
          <span className="font-medium text-text">{pickLabel(p)}</span>
          <span className="ml-1 text-t3">
            ({p.mode === "score" ? "Score" : "Quick"})
          </span>
        </div>
      </div>
      <div className="shrink-0 text-right">{badge}</div>
    </li>
  );
}

export function UserDetailSheet({
  userId,
  username,
  favoriteCountry,
  onClose,
}: UserDetailSheetProps) {
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setDetail(null);
    setError(false);
    setLoading(true);
    fetch(`/api/users/${userId}`)
      .then((res) => {
        if (!res.ok) throw new Error("failed");
        return res.json();
      })
      .then((data: UserDetail) => {
        if (active) setDetail(data);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  // Prefer fresh data; fall back to the row's username/country for an instant header.
  const headUsername = detail?.username ?? username ?? "";
  const headCountry = detail?.favoriteCountry ?? favoriteCountry ?? "";

  const stats = detail?.stats;
  const metrics: [string, string][] = stats
    ? [
        ["Points", fmtPts(stats.points)],
        ["Rank", stats.rank ? `#${stats.rank}` : "—"],
        ["Predicted", String(stats.predictionsMade)],
        ["Exact", String(stats.exactScores)],
        ["Correct", String(stats.correctResults)],
      ]
    : [];

  return (
    <BottomSheet
      open={userId != null}
      onClose={onClose}
      ariaLabel={headUsername ? `${headUsername} profile` : "User profile"}
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <FlagImage
          src={getCountryFlagSrc(headCountry) ?? ""}
          code={headCountry}
          name={getCountryName(headCountry)}
          size={44}
          className="shrink-0 rounded-xl"
        />
        <div className="min-w-0">
          <h2 className="truncate font-condensed text-xl font-bold uppercase tracking-tight text-text">
            {headUsername}
          </h2>
          {headCountry && (
            <p className="truncate text-xs text-t2">
              {getCountryName(headCountry)} fan
            </p>
          )}
        </div>
      </div>

      <div className="-mx-4 mt-4 max-h-[72vh] overflow-y-auto px-4 pb-2">
        {loading && (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        )}

        {error && (
          <p className="py-10 text-center text-sm text-t2">
            Couldn&apos;t load this profile. Try again.
          </p>
        )}

        {detail && !loading && (
          <>
            {/* Stat summary */}
            <div className="grid grid-cols-5 gap-1.5">
              {metrics.map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl border border-border bg-surface px-1 py-3 text-center"
                >
                  <div className="font-score text-lg font-extrabold tabular-nums text-gold">
                    {value}
                  </div>
                  <div className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-t2">
                    {label}
                  </div>
                </div>
              ))}
            </div>

            {/* Award picks (always public) */}
            {detail.awards.length > 0 && (
              <>
                <h3 className="mb-2 mt-6 text-xs font-bold uppercase tracking-widest text-t3">
                  Award picks
                </h3>
                <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                  {detail.awards.map((a) => {
                    const correct = a.isSettled && a.pointsEarned != null && a.pointsEarned > 0;
                    const wrong = a.isSettled && a.pointsEarned != null && a.pointsEarned === 0;
                    return (
                      <li
                        key={a.type}
                        className="flex items-center justify-between gap-3 px-3 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-bold uppercase tracking-widest text-t3">
                            {a.label}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-text">
                            {a.flagCode && (
                              <FlagImage
                                src={getCountryFlagSrc(a.flagCode) ?? ""}
                                code={a.flagCode}
                                name={getCountryName(a.flagCode)}
                                size={18}
                              />
                            )}
                            <span className="truncate">
                              {a.kind === "country"
                                ? getCountryName(a.value)
                                : a.value}
                            </span>
                          </div>
                        </div>
                        <div className="shrink-0 flex items-center gap-1.5">
                          {a.isSettled && a.pointsEarned != null ? (
                            <>
                              {correct ? (
                                <CheckCircleIcon className="h-4 w-4 text-accent" />
                              ) : (
                                <XCircleIcon className="h-4 w-4 text-t3" />
                              )}
                              <span className={`font-condensed text-sm font-bold tabular-nums ${correct ? "text-accent" : "text-t3"}`}>
                                {correct ? `+${fmtPts(a.pointsEarned)}` : "0"} pts
                              </span>
                            </>
                          ) : (
                            <span className="font-condensed text-sm font-bold tabular-nums text-gold">
                              {a.points} pts
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            {/* Predictions (locked matches only) */}
            <h3 className="mb-2 mt-6 text-xs font-bold uppercase tracking-widest text-t3">
              Predictions
            </h3>
            {detail.predictions.length === 0 ? (
              <p className="rounded-2xl border border-border bg-surface px-3 py-6 text-center text-sm text-t2">
                No predictions on matches that have kicked off yet.
              </p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                {detail.predictions.map((p) => (
                  <PredictionRow key={p.matchId} p={p} />
                ))}
              </ul>
            )}
            <p className="mt-3 px-1 text-center text-[11px] text-t3">
              Predictions become visible once a match kicks off.
            </p>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
