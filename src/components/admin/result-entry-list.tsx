"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { stageLabel, formatKickoffDate, formatKickoffTime } from "@/lib/utils";
import type { PenWinner } from "@/lib/supabase/types";

export interface AdminMatch {
  id: string;
  stage: string;
  groupLabel: string | null;
  homeCode: string;
  awayCode: string;
  homeTeam: string;
  awayTeam: string;
  kickoffUtc: string;
  status: string;
  homeScore90: number | null;
  awayScore90: number | null;
  homeScore120: number | null;
  awayScore120: number | null;
  wentToExtraTime: boolean;
  penaltyWinner: PenWinner | null;
}

export function ResultEntryList({ matches }: { matches: AdminMatch[] }) {
  const [hideSettled, setHideSettled] = useState(false);
  const visible = hideSettled
    ? matches.filter((m) => m.status !== "finished")
    : matches;

  return (
    <div>
      <label className="mb-3 flex items-center gap-2 text-sm text-t2">
        <input
          type="checkbox"
          checked={hideSettled}
          onChange={(e) => setHideSettled(e.target.checked)}
          className="h-4 w-4 accent-[var(--color-accent)]"
        />
        Hide settled matches
      </label>

      <div className="space-y-2">
        {visible.map((m) => (
          <ResultRow key={m.id} match={m} />
        ))}
      </div>
    </div>
  );
}

const clamp = (v: string) => v.replace(/\D/g, "").slice(0, 2);

function ResultRow({ match }: { match: AdminMatch }) {
  const router = useRouter();
  const knockout = match.stage !== "group";

  const [home, setHome] = useState(match.homeScore90?.toString() ?? "");
  const [away, setAway] = useState(match.awayScore90?.toString() ?? "");
  const [extraTime, setExtraTime] = useState(match.wentToExtraTime);
  const [home120, setHome120] = useState(match.homeScore120?.toString() ?? "");
  const [away120, setAway120] = useState(match.awayScore120?.toString() ?? "");
  const [penWinner, setPenWinner] = useState<PenWinner | null>(match.penaltyWinner);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const settled = match.status === "finished";

  // Final non-penalty score = 120' when extra time was played, else 90'.
  const finalHome = knockout && extraTime ? home120 : home;
  const finalAway = knockout && extraTime ? away120 : away;
  const finalReady = finalHome !== "" && finalAway !== "";
  const level = finalReady && parseInt(finalHome, 10) === parseInt(finalAway, 10);
  const needsPenWinner = knockout && level;

  const baseValid = home !== "" && away !== "";
  const etValid = !knockout || !extraTime || (home120 !== "" && away120 !== "");
  const penValid = !needsPenWinner || penWinner !== null;
  const valid = baseValid && etValid && penValid;

  function reset() {
    setSaved(false);
    setError(null);
  }

  async function save() {
    if (!valid) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/admin/matches/${match.id}/result`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          home_score: parseInt(home, 10),
          away_score: parseInt(away, 10),
          went_to_extra_time: knockout ? extraTime : false,
          home_score_120:
            knockout && extraTime ? parseInt(home120, 10) : null,
          away_score_120:
            knockout && extraTime ? parseInt(away120, 10) : null,
          penalty_winner: needsPenWinner ? penWinner : null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Failed");
        setSaving(false);
        return;
      }
      setSaved(true);
      setSaving(false);
      router.refresh();
    } catch {
      setError("Network error");
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-border-s bg-surface p-3">
      <div className="mb-2 flex items-center justify-between text-xs text-t3">
        <span className="uppercase tracking-wide">
          {stageLabel(match.stage, match.groupLabel)}
        </span>
        <span>
          {formatKickoffDate(match.kickoffUtc)} · {formatKickoffTime(match.kickoffUtc)}
          {settled && (
            <Badge variant="accent" className="ml-2">
              Settled
            </Badge>
          )}
        </span>
      </div>

      {/* 90-minute score */}
      <div className="flex items-center gap-2">
        <span className="w-14 text-right font-condensed text-sm font-bold uppercase">
          {match.homeCode}
        </span>
        <ScoreBox
          value={home}
          onChange={(v) => {
            setHome(clamp(v));
            reset();
          }}
          label={`${match.homeTeam} score`}
        />
        <span className="text-t3">–</span>
        <ScoreBox
          value={away}
          onChange={(v) => {
            setAway(clamp(v));
            reset();
          }}
          label={`${match.awayTeam} score`}
        />
        <span className="w-14 font-condensed text-sm font-bold uppercase">
          {match.awayCode}
        </span>
        {knockout && <span className="text-[10px] uppercase text-t3">90&apos;</span>}
        <div className="ml-auto">
          <Button size="sm" loading={saving} disabled={!valid} onClick={save}>
            {saved ? "Saved" : settled ? "Update" : "Settle"}
          </Button>
        </div>
      </div>

      {/* Knockout extras */}
      {knockout && (
        <div className="mt-2.5 space-y-2.5 border-t border-border pt-2.5">
          <label className="flex items-center gap-2 text-sm text-t2">
            <input
              type="checkbox"
              checked={extraTime}
              onChange={(e) => {
                setExtraTime(e.target.checked);
                reset();
              }}
              className="h-4 w-4 accent-[var(--color-accent)]"
            />
            Went to extra time
          </label>

          {extraTime && (
            <div className="flex items-center gap-2">
              <span className="w-14 text-right font-condensed text-sm font-bold uppercase">
                {match.homeCode}
              </span>
              <ScoreBox
                value={home120}
                onChange={(v) => {
                  setHome120(clamp(v));
                  reset();
                }}
                label={`${match.homeTeam} 120-minute score`}
              />
              <span className="text-t3">–</span>
              <ScoreBox
                value={away120}
                onChange={(v) => {
                  setAway120(clamp(v));
                  reset();
                }}
                label={`${match.awayTeam} 120-minute score`}
              />
              <span className="w-14 font-condensed text-sm font-bold uppercase">
                {match.awayCode}
              </span>
              <span className="text-[10px] uppercase text-t3">120&apos;</span>
            </div>
          )}

          {needsPenWinner && (
            <div>
              <p className="mb-1.5 text-xs text-t3">Penalty shootout winner</p>
              <div className="grid grid-cols-2 gap-2">
                <PenButton
                  label={match.homeCode}
                  selected={penWinner === "home"}
                  onClick={() => {
                    setPenWinner("home");
                    reset();
                  }}
                />
                <PenButton
                  label={match.awayCode}
                  selected={penWinner === "away"}
                  onClick={() => {
                    setPenWinner("away");
                    reset();
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

function ScoreBox({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <input
      inputMode="numeric"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="–"
      aria-label={label}
      className="h-10 w-12 rounded-lg border border-border-s bg-s3 text-center font-condensed text-lg font-bold tabular-nums text-text focus:border-accent focus:outline-none"
    />
  );
}

function PenButton({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex h-10 items-center justify-center rounded-lg border font-condensed text-sm font-bold uppercase transition-colors ${
        selected
          ? "border-accent bg-accent-dim text-accent"
          : "border-border-s bg-surface text-text hover:bg-s2"
      }`}
    >
      {label}
    </button>
  );
}
