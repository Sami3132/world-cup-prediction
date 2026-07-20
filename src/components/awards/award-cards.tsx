"use client";

import { useMemo, useState } from "react";
import {
  CheckCircleIcon,
  ChevronRightIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FlagImage } from "@/components/ui/flag-image";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  WC_2026_COUNTRIES,
  getCountryName,
  getCountryFlagSrc,
} from "@/lib/countries";
import { playersForFilter, type Player } from "@/lib/players";
import {
  awardPointsAtStage,
  PICK_STAGE_LABEL,
  type PickStage,
} from "@/lib/award-scoring";
import type { AwardDef } from "@/lib/awards";

type SaveState = "idle" | "saving" | "saved" | "error";

interface SaveResult {
  ok: boolean;
  error?: string;
  stage?: PickStage;
  points?: number;
}

async function saveAward(awardType: string, value: string): Promise<SaveResult> {
  try {
    const res = await fetch("/api/awards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ award_type: awardType, predicted_value: value }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json.error ?? "Could not save" };
    return { ok: true, stage: json.stage, points: json.points };
  } catch {
    return { ok: false, error: "Network error" };
  }
}

function fmtPts(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/** Shared per-card props once the tier system is in play. */
interface AwardCardProps {
  def: AwardDef;
  initialValue: string;
  /** Tier the existing pick is locked at, or null if there's no pick yet. */
  initialStage: PickStage | null;
  /** Tier a pick made/changed right now would lock at. */
  currentStage: PickStage;
  locked: boolean;
  /** Actual points earned after the award is settled (null until then). */
  pointsEarned: number | null;
  /** Whether the admin has settled this award. */
  isSettled: boolean;
}

/**
 * Pick state + the "changing this lowers your points" guard, shared by the
 * country and player cards. A change that would drop an already-locked value
 * routes through a confirm dialog; anything else (new pick, or a same-or-higher
 * tier) saves immediately.
 */
function useAwardPick(props: AwardCardProps) {
  const { def, initialValue, initialStage, currentStage } = props;
  const [value, setValue] = useState(initialValue);
  const [savedStage, setSavedStage] = useState<PickStage | null>(
    initialValue ? initialStage : null,
  );
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  const currentPoints = awardPointsAtStage(def.type, currentStage);
  const lockedPoints =
    savedStage != null ? awardPointsAtStage(def.type, savedStage) : null;

  async function doSave(next: string) {
    setValue(next);
    setState("saving");
    setError(null);
    const r = await saveAward(def.type, next);
    if (r.ok) {
      setState("saved");
      if (r.stage) setSavedStage(r.stage);
    } else {
      setState("error");
      setError(r.error ?? "Could not save");
    }
  }

  /** Request a pick change — guarding against an accidental value drop. */
  function request(next: string) {
    if (next === value) return;
    if (lockedPoints != null && currentPoints < lockedPoints) {
      setPending(next);
      return;
    }
    void doSave(next);
  }

  function confirmPending() {
    if (pending != null) {
      const v = pending;
      setPending(null);
      void doSave(v);
    }
  }

  return {
    value,
    state,
    error,
    savedStage,
    currentPoints,
    lockedPoints,
    pending,
    request,
    confirmPending,
    cancelPending: () => setPending(null),
  };
}

/** The tier/points helper line under each card's title. */
function pickNote(
  def: AwardDef,
  savedStage: PickStage | null,
  currentStage: PickStage,
  lockedPoints: number | null,
  currentPoints: number,
): string {
  if (savedStage != null && lockedPoints != null) {
    if (currentPoints < lockedPoints) {
      return `Locked at ${PICK_STAGE_LABEL[savedStage]} (${fmtPts(lockedPoints)} pts). Changing now locks ${fmtPts(currentPoints)} pts.`;
    }
    return `Locked at ${PICK_STAGE_LABEL[savedStage]} · ${fmtPts(lockedPoints)} pts`;
  }
  if (currentStage === "group") {
    return `Full value — ${fmtPts(def.points)} pts before the knockouts begin`;
  }
  return `Worth ${fmtPts(currentPoints)} pts now (${PICK_STAGE_LABEL[currentStage]}) — drops each round`;
}

function CardShell({
  def,
  points,
  note,
  pointsEarned,
  isSettled,
  children,
}: {
  def: AwardDef;
  points: number;
  note?: string;
  pointsEarned?: number | null;
  isSettled?: boolean;
  children: React.ReactNode;
}) {
  const correct = isSettled && pointsEarned != null && pointsEarned > 0;
  const wrong = isSettled && pointsEarned != null && pointsEarned === 0;

  return (
    <section className={`rounded-2xl border bg-surface p-4 ${
      correct ? "border-accent/40" : wrong ? "border-border-s" : "border-border-s"
    }`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-condensed text-lg font-bold uppercase tracking-tight">
          {def.label}
        </h2>
        <div className="flex items-center gap-1.5 shrink-0">
          {isSettled && pointsEarned != null ? (
            <>
              {correct ? (
                <CheckCircleIcon className="h-4 w-4 text-accent" />
              ) : (
                <XCircleIcon className="h-4 w-4 text-t3" />
              )}
              <span className={`font-condensed text-sm font-bold ${correct ? "text-accent" : "text-t3"}`}>
                {correct ? `+${fmtPts(pointsEarned)} pts` : "0 pts"}
              </span>
            </>
          ) : (
            <span className="font-condensed text-sm font-bold text-gold">
              {fmtPts(points)} pts
            </span>
          )}
        </div>
      </div>
      <p className="mt-0.5 text-xs text-t2">{def.hint}</p>
      {note && <p className="mt-1 text-[11px] text-t3">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function StatusLine({ state, error }: { state: SaveState; error: string | null }) {
  if (state === "saving")
    return (
      <span className="flex items-center gap-1.5 text-xs text-t3">
        <Spinner size={12} /> Saving…
      </span>
    );
  if (state === "saved")
    return (
      <span className="flex items-center gap-1.5 text-xs text-accent">
        <CheckCircleIcon className="h-3.5 w-3.5" /> Saved
      </span>
    );
  if (state === "error")
    return <span className="text-xs text-danger">{error}</span>;
  return null;
}

/** Confirm dialog shown when a change would lower a locked pick's value. */
function LowerValueDialog({
  def,
  pending,
  lockedPoints,
  currentPoints,
  currentStage,
  saving,
  onConfirm,
  onCancel,
}: {
  def: AwardDef;
  pending: string | null;
  lockedPoints: number | null;
  currentPoints: number;
  currentStage: PickStage;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ConfirmDialog
      open={pending != null}
      onClose={onCancel}
      onConfirm={onConfirm}
      title="Lock a lower value?"
      description={`Changing your ${def.label} now locks it at ${PICK_STAGE_LABEL[currentStage]} — ${fmtPts(currentPoints)} pts, down from ${lockedPoints != null ? fmtPts(lockedPoints) : "—"} pts. This can't be undone.`}
      confirmLabel="Change pick"
      confirmVariant="primary"
      loading={saving}
    />
  );
}

/** Tournament Winner — country picker (compact, bottom-sheet search). */
export function CountryAwardCard(props: AwardCardProps) {
  const { def, currentStage, locked, pointsEarned, isSettled } = props;
  const pick = useAwardPick(props);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WC_2026_COUNTRIES;
    return WC_2026_COUNTRIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    );
  }, [query]);

  const headlinePoints = pick.lockedPoints ?? pick.currentPoints;
  const note = pickNote(
    def,
    pick.savedStage,
    currentStage,
    pick.lockedPoints,
    pick.currentPoints,
  );

  function choose(code: string) {
    setOpen(false);
    pick.request(code);
  }

  return (
    <CardShell
      def={def}
      points={headlinePoints}
      note={locked ? undefined : note}
      pointsEarned={pointsEarned}
      isSettled={isSettled}
    >
      {locked ? (
        <div>
          <p className="text-sm font-semibold text-text">
            {pick.value ? getCountryName(pick.value) : "No pick"}
          </p>
          {isSettled && pick.value && (
            <p className="mt-1 text-[11px] text-t3">
              Locked at {pick.savedStage ? PICK_STAGE_LABEL[pick.savedStage] : "—"}
              {" · "}potential {fmtPts(headlinePoints)} pts
            </p>
          )}
        </div>
      ) : (
        <>
          <button
            onClick={() => setOpen(true)}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-border-s bg-s3 px-3 py-2.5 text-left"
          >
            <span className="flex items-center gap-2">
              {pick.value ? (
                <>
                  <FlagImage
                    src={getCountryFlagSrc(pick.value) ?? ""}
                    code={pick.value}
                    name={getCountryName(pick.value)}
                    size={24}
                    className="shrink-0 rounded"
                  />
                  <span className="text-sm text-text">
                    {getCountryName(pick.value)}
                  </span>
                </>
              ) : (
                <span className="text-sm text-t3">Choose a team</span>
              )}
            </span>
            <ChevronRightIcon className="h-4 w-4 text-t3" />
          </button>
          <div className="mt-2 min-h-[1rem]">
            <StatusLine state={pick.state} error={pick.error} />
          </div>
        </>
      )}

      <BottomSheet open={open} onClose={() => setOpen(false)} ariaLabel="Pick the winner">
        <div className="pb-2">
          <h3 className="mb-3 font-condensed text-xl font-bold uppercase">
            Tournament Winner
          </h3>
          <Input
            placeholder="Search teams"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
          <div className="mt-3 max-h-[50vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-2">
              {filtered.map((c) => (
                <button
                  key={c.code}
                  onClick={() => choose(c.code)}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm ${
                    pick.value === c.code
                      ? "border-accent bg-accent-dim text-text"
                      : "border-border bg-surface text-t2 hover:bg-s2"
                  }`}
                >
                  <FlagImage
                    src={getCountryFlagSrc(c.code) ?? ""}
                    code={c.code}
                    name={getCountryName(c.code)}
                    size={24}
                    className="shrink-0 rounded"
                  />
                  <span className="truncate">{getCountryName(c.code)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </BottomSheet>

      <LowerValueDialog
        def={def}
        pending={pick.pending}
        lockedPoints={pick.lockedPoints}
        currentPoints={pick.currentPoints}
        currentStage={currentStage}
        saving={pick.state === "saving"}
        onConfirm={pick.confirmPending}
        onCancel={pick.cancelPending}
      />
    </CardShell>
  );
}

function PlayerRow({ p }: { p: Player }) {
  return (
    <span className="flex items-center gap-2">
      <FlagImage
        src={getCountryFlagSrc(p.code) ?? ""}
        code={p.code}
        name={getCountryName(p.code)}
        size={22}
        className="shrink-0 rounded"
      />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm text-text">{p.name}</span>
        <span className="truncate text-[11px] text-t3">
          {p.pos} · {p.club}
        </span>
      </span>
    </span>
  );
}

/** Player awards — pick from the eligible squad list (bottom-sheet search). */
export function PlayerAwardCard(props: AwardCardProps) {
  const { def, currentStage, locked, pointsEarned, isSettled } = props;
  const pick = useAwardPick(props);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const pool = useMemo(
    () => playersForFilter(def.filter ?? "all"),
    [def.filter],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? pool.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.club.toLowerCase().includes(q) ||
            getCountryName(p.code).toLowerCase().includes(q),
        )
      : pool;
    return list.slice(0, 100);
  }, [query, pool]);

  const selected = useMemo(
    () => pool.find((p) => p.name === pick.value),
    [pool, pick.value],
  );

  const headlinePoints = pick.lockedPoints ?? pick.currentPoints;
  const note = pickNote(
    def,
    pick.savedStage,
    currentStage,
    pick.lockedPoints,
    pick.currentPoints,
  );

  function choose(name: string) {
    setOpen(false);
    setQuery("");
    pick.request(name);
  }

  if (locked) {
    return (
      <CardShell
        def={def}
        points={headlinePoints}
        pointsEarned={pointsEarned}
        isSettled={isSettled}
      >
        <div>
          <p className="text-sm font-semibold text-text">
            {pick.value || "No pick"}
          </p>
          {isSettled && pick.value && (
            <p className="mt-1 text-[11px] text-t3">
              Locked at {pick.savedStage ? PICK_STAGE_LABEL[pick.savedStage] : "—"}
              {" · "}potential {fmtPts(headlinePoints)} pts
            </p>
          )}
        </div>
      </CardShell>
    );
  }

  return (
    <CardShell
      def={def}
      points={headlinePoints}
      note={note}
      pointsEarned={pointsEarned}
      isSettled={isSettled}
    >
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-border-s bg-s3 px-3 py-2.5 text-left"
      >
        {selected ? (
          <PlayerRow p={selected} />
        ) : pick.value ? (
          // Pre-existing free-text pick from before the picker existed.
          <span className="text-sm text-text">{pick.value}</span>
        ) : (
          <span className="text-sm text-t3">Choose a player</span>
        )}
        <ChevronRightIcon className="h-4 w-4 shrink-0 text-t3" />
      </button>
      <div className="mt-2 min-h-[1rem]">
        <StatusLine state={pick.state} error={pick.error} />
      </div>

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        ariaLabel={`Pick the ${def.label}`}
      >
        <div className="pb-2">
          <h3 className="mb-3 font-condensed text-xl font-bold uppercase">
            {def.label}
          </h3>
          <Input
            placeholder="Search players, clubs, teams"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
          <div className="mt-3 max-h-[55vh] space-y-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-1 py-6 text-center text-sm text-t3">
                No players found
              </p>
            ) : (
              filtered.map((p) => (
                <button
                  key={`${p.code}-${p.name}`}
                  onClick={() => choose(p.name)}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left ${
                    pick.value === p.name
                      ? "border-accent bg-accent-dim"
                      : "border-border bg-surface hover:bg-s2"
                  }`}
                >
                  <PlayerRow p={p} />
                  {pick.value === p.name && (
                    <CheckCircleIcon className="h-5 w-5 shrink-0 text-accent" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      </BottomSheet>

      <LowerValueDialog
        def={def}
        pending={pick.pending}
        lockedPoints={pick.lockedPoints}
        currentPoints={pick.currentPoints}
        currentStage={currentStage}
        saving={pick.state === "saving"}
        onConfirm={pick.confirmPending}
        onCancel={pick.cancelPending}
      />
    </CardShell>
  );
}
