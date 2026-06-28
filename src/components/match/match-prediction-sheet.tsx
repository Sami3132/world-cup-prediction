"use client";

import { useEffect, useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { FlagImage } from "@/components/ui/flag-image";
import { getCountryFlagSrc } from "@/lib/countries";
import { usePredictionPrefs } from "@/stores/prediction-prefs";
import {
  STAGE_MULTIPLIERS,
  getResult,
  isKnockout,
  pointTiers,
} from "@/lib/scoring";
import {
  stageLabel,
  formatKickoffTime,
  formatKickoffDate,
} from "@/lib/utils";
import {
  MatchInsights,
  hasInsights,
  type FormResult,
} from "./match-insights";
import type { FeedMatch, FeedPrediction } from "@/lib/matches";
import type { GroupStanding } from "@/lib/standings";
import type {
  PenWinner,
  PredictionMode,
  PredictionResult,
} from "@/lib/supabase/types";

interface MatchPredictionSheetProps {
  match: FeedMatch | null;
  open: boolean;
  onClose: () => void;
  onSaved: (matchId: string, prediction: FeedPrediction) => void;
  standing?: GroupStanding | null;
  homeForm?: FormResult[];
  awayForm?: FormResult[];
}

const clampScore = (raw: string): string => {
  const digits = raw.replace(/\D/g, "").slice(0, 2);
  if (digits === "") return "";
  return String(Math.min(20, parseInt(digits, 10)));
};

export function MatchPredictionSheet({
  match,
  open,
  onClose,
  onSaved,
  standing = null,
  homeForm = [],
  awayForm = [],
}: MatchPredictionSheetProps) {
  const { preferredMode, setPreferredMode } = usePredictionPrefs();
  const [mode, setMode] = useState<PredictionMode>("quick");
  const [quickPick, setQuickPick] = useState<PredictionResult | null>(null);
  const [penWinner, setPenWinner] = useState<PenWinner | null>(null);
  const [home, setHome] = useState("");
  const [away, setAway] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const existing = match?.prediction ?? null;

  // Seed the sheet whenever it opens for a (different) match.
  useEffect(() => {
    if (!open || !match) return;
    if (existing) {
      setMode(existing.mode);
      setQuickPick(existing.predictedResult);
      setPenWinner(existing.predictedPenWinner);
      setHome(existing.predictedHome?.toString() ?? "");
      setAway(existing.predictedAway?.toString() ?? "");
    } else {
      setMode(preferredMode);
      setQuickPick(null);
      setPenWinner(null);
      setHome("");
      setAway("");
    }
    setError(null);
    setSubmitting(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, match?.id]);

  if (!match) return null;

  const tiers = pointTiers(match.stage);
  const multiplier = STAGE_MULTIPLIERS[match.stage] ?? 1;
  const knockout = isKnockout(match.stage);

  const scoreValid = home !== "" && away !== "";
  const canSubmit = mode === "quick" ? quickPick !== null : scoreValid;

  // "Penalties" = quick "draw" pick, or a level scoreline — knockout only.
  const scoreLevel = scoreValid && parseInt(home, 10) === parseInt(away, 10);
  const isPens =
    knockout &&
    (mode === "quick" ? quickPick === "draw" : scoreLevel);
  // The shootout pick only travels when the prediction actually means penalties.
  const penToSend = isPens ? penWinner : null;

  function switchMode(next: PredictionMode) {
    setMode(next);
    setPreferredMode(next);
    setPenWinner(null);
    setError(null);
  }

  async function submit() {
    if (!canSubmit || !match) return;
    setSubmitting(true);
    setError(null);

    const payload =
      mode === "quick"
        ? {
            match_id: match.id,
            mode,
            predicted_result: quickPick,
            predicted_pen_winner: penToSend,
          }
        : {
            match_id: match.id,
            mode,
            predicted_home: parseInt(home, 10),
            predicted_away: parseInt(away, 10),
            predicted_pen_winner: penToSend,
          };

    try {
      const res = await fetch("/api/predictions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Could not save prediction");
        setSubmitting(false);
        return;
      }
      const saved: FeedPrediction =
        mode === "quick"
          ? {
              mode: "quick",
              predictedResult: quickPick,
              predictedHome: null,
              predictedAway: null,
              predictedPenWinner: penToSend,
              pointsEarned: null,
              resultCorrect: null,
              scoreExact: null,
            }
          : {
              mode: "score",
              predictedResult: null,
              predictedHome: parseInt(home, 10),
              predictedAway: parseInt(away, 10),
              predictedPenWinner: penToSend,
              pointsEarned: null,
              resultCorrect: null,
              scoreExact: null,
            };
      onSaved(match.id, saved);
      setSubmitting(false);
      onClose();
    } catch {
      setError("Network error — try again");
      setSubmitting(false);
    }
  }

  const impliedResult = scoreValid
    ? getResult(parseInt(home, 10), parseInt(away, 10))
    : null;
  const impliedLabel =
    impliedResult === "home"
      ? `${match.homeTeam} win`
      : impliedResult === "away"
        ? `${match.awayTeam} win`
        : impliedResult === "draw"
          ? "Draw"
          : null;

  // Once a penalty winner is chosen, fold the shootout bonus into the totals.
  const withPen = isPens && penWinner !== null;
  const sum1 = (a: number, b: number) => Math.round((a + b) * 10) / 10;

  const quickEstimateLine =
    quickPick == null
      ? "Tap to pick an outcome"
      : withPen
        ? `Draw ${tiers.quick} + penalty ${tiers.penBonus} = ${sum1(tiers.quick, tiers.penBonus)} pts`
        : `Correct outcome: ${tiers.quick} pts`;

  const scoreEstimateLine = !impliedLabel
    ? "Enter a scoreline"
    : withPen
      ? `${impliedLabel} · Exact ${sum1(tiers.exact, tiers.penBonus)} pts, outcome ${sum1(tiers.outcome, tiers.penBonus)} pts (incl. penalty)`
      : `${impliedLabel} · Exact ${tiers.exact} pts, outcome ${tiers.outcome} pts`;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      ariaLabel="Make a prediction"
      height="h-[85dvh]"
    >
      <div className="flex h-full flex-col pb-2">
        {/* Match meta */}
        <p className="text-xs font-semibold uppercase tracking-widest text-t3">
          {stageLabel(match.stage, match.groupLabel)}
        </p>
        <p className="mt-1 text-sm text-t2">
          {formatKickoffDate(match.kickoffUtc)} · {formatKickoffTime(match.kickoffUtc)}
          {match.venue ? ` · ${match.venue}` : ""}
        </p>

        {/* Teams */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex flex-1 flex-col items-center gap-2">
            <FlagImage src={match.homeFlag || (getCountryFlagSrc(match.homeCode) ?? "")} code={match.homeCode} name={match.homeTeam} size={44} />
            <span className="text-center text-xs text-t2">{match.homeTeam}</span>
          </div>
          <span className="font-condensed text-lg font-bold text-t3">vs</span>
          <div className="flex flex-1 flex-col items-center gap-2">
            <FlagImage src={match.awayFlag || (getCountryFlagSrc(match.awayCode) ?? "")} code={match.awayCode} name={match.awayTeam} size={44} />
            <span className="text-center text-xs text-t2">{match.awayTeam}</span>
          </div>
        </div>

        {/* Form & group table */}
        {hasInsights({ standing, homeForm, awayForm }) && (
          <div className="mt-4 rounded-xl border border-border-s bg-surface px-3">
            <MatchInsights
              homeCode={match.homeCode}
              homeTeam={match.homeTeam}
              awayCode={match.awayCode}
              awayTeam={match.awayTeam}
              standing={standing}
              homeForm={homeForm.filter((f) => f.matchId !== match.id)}
              awayForm={awayForm.filter((f) => f.matchId !== match.id)}
            />
          </div>
        )}

        {/* Mode toggle */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-s3 p-1">
          {(["quick", "score"] as const).map((m) => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              aria-pressed={mode === m}
              className={`rounded-lg py-2 text-sm font-semibold capitalize transition-colors ${
                mode === m ? "bg-accent text-bg" : "text-t2 hover:text-text"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Mode body */}
        {mode === "quick" ? (
          <div className="mt-4">
            <div className="grid grid-cols-3 gap-2">
              <OutcomeButton
                label={match.homeCode}
                sub="win"
                selected={quickPick === "home"}
                onClick={() => setQuickPick("home")}
              />
              <OutcomeButton
                label="Draw"
                selected={quickPick === "draw"}
                onClick={() => setQuickPick("draw")}
              />
              <OutcomeButton
                label={match.awayCode}
                sub="win"
                selected={quickPick === "away"}
                onClick={() => setQuickPick("away")}
              />
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex items-center justify-center gap-4">
              <ScoreInput
                value={home}
                onChange={(v) => setHome(clampScore(v))}
                label={match.homeCode}
              />
              <span className="font-condensed text-4xl font-extrabold text-t3">–</span>
              <ScoreInput
                value={away}
                onChange={(v) => setAway(clampScore(v))}
                label={match.awayCode}
              />
            </div>
            {knockout && (
              <p className="mt-2 text-center text-xs text-t3">
                Final score after extra time — a level game is decided on penalties.
              </p>
            )}
          </div>
        )}

        {/* Penalty winner — knockout only; always shown, locked until a Draw is predicted. */}
        {knockout && (
          <PenWinnerBox
            enabled={isPens}
            mode={mode}
            homeTeam={match.homeTeam}
            homeCode={match.homeCode}
            awayTeam={match.awayTeam}
            awayCode={match.awayCode}
            value={penWinner}
            onChange={setPenWinner}
            bonus={tiers.penBonus}
          />
        )}

        <PointEstimate
          line={mode === "quick" ? quickEstimateLine : scoreEstimateLine}
          multiplier={multiplier}
          show={mode === "quick" ? quickPick !== null : scoreValid}
        />

        {error && (
          <p role="alert" className="mt-3 text-center text-sm text-danger">
            {error}
          </p>
        )}

        <div className="mt-auto pt-5">
          <Button fullWidth disabled={!canSubmit} loading={submitting} onClick={submit}>
            {existing ? "Update prediction" : "Confirm prediction"}
          </Button>
          <p className="mt-2 font-bold text-white text-center text-xs text-t3">
            Locks at {formatKickoffTime(match.kickoffUtc)} ·{" "}
            {formatKickoffDate(match.kickoffUtc)}
          </p>
        </div>
      </div>
    </BottomSheet>
  );
}

function OutcomeButton({
  label,
  sub,
  selected,
  onClick,
}: {
  label: string;
  sub?: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={selected}
      className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border transition-colors ${
        selected
          ? "border-accent bg-accent-dim text-accent"
          : "border-border-s bg-surface text-text hover:bg-s2"
      }`}
    >
      <span className="font-condensed text-lg font-bold uppercase">{label}</span>
      {sub && <span className="text-[10px] uppercase tracking-wide text-t3">{sub}</span>}
    </button>
  );
}

function ScoreInput({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0"
        aria-label={`${label} score`}
        className="h-20 w-20 rounded-2xl border border-border-s bg-s3 text-center font-condensed text-5xl font-extrabold tabular-nums text-text placeholder-t3 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
      />
      <span className="font-condensed text-xs font-bold uppercase tracking-wide text-t2">
        {label}
      </span>
    </div>
  );
}

function PointEstimate({
  line,
  multiplier,
  show,
}: {
  line: string;
  multiplier: number;
  show: boolean;
}) {
  return (
    <div className="mt-4 rounded-xl bg-s2 px-4 py-3 text-center">
      <p className="text-sm font-semibold text-text">{line}</p>
      {show && (
        <p className="mt-0.5 text-xs text-t3">Stage ×{multiplier} applied</p>
      )}
    </div>
  );
}

/**
 * Optional penalty-winner bonus pick (knockout only). Always rendered so players see it
 * up front; interactive only when the prediction is a Draw (quick) or a level score (score),
 * since only a draw goes to penalties. Tapping the selected option again clears it.
 */
function PenWinnerBox({
  enabled,
  mode,
  homeTeam,
  homeCode,
  awayTeam,
  awayCode,
  value,
  onChange,
  bonus,
}: {
  enabled: boolean;
  mode: PredictionMode;
  homeTeam: string;
  homeCode: string;
  awayTeam: string;
  awayCode: string;
  value: PenWinner | null;
  onChange: (v: PenWinner | null) => void;
  bonus: number;
}) {
  const opts: { side: PenWinner; team: string; code: string }[] = [
    { side: "home", team: homeTeam, code: homeCode },
    { side: "away", team: awayTeam, code: awayCode },
  ];
  const help = enabled
    ? `A draw goes to penalties — pick who wins for +${bonus} bonus pts.`
    : mode === "quick"
      ? "Only a draw goes to penalties. Pick Draw above to choose a winner."
      : "Only a draw goes to penalties. Enter a level score to choose a winner.";

  return (
    <div
      className={`mt-4 rounded-xl border p-3 ${
        enabled ? "border-border-s bg-surface" : "border-border bg-surface/50"
      }`}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-t3">
          Penalty winner
        </p>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-accent">
          optional bonus
        </span>
      </div>
      <p className={`mb-2 text-xs ${enabled ? "text-t2" : "text-t3"}`}>{help}</p>
      <div className="grid grid-cols-2 gap-2">
        {opts.map((o) => {
          const selected = enabled && value === o.side;
          return (
            <button
              key={o.side}
              type="button"
              disabled={!enabled}
              aria-pressed={selected}
              onClick={() => onChange(selected ? null : o.side)}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-2 transition-colors ${
                selected
                  ? "border-accent bg-accent-dim text-accent"
                  : enabled
                    ? "border-border-s bg-s2 text-text hover:bg-s3"
                    : "cursor-not-allowed border-border bg-s2/40 text-t3"
              }`}
            >
              <span className="font-condensed text-sm font-bold uppercase">
                {o.code}
              </span>
              <span className="truncate text-xs">{o.team}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
