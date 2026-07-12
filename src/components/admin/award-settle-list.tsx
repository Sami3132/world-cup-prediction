"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircleIcon,
  ChevronRightIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Input } from "@/components/ui/input";
import { FlagImage } from "@/components/ui/flag-image";
import { Spinner } from "@/components/ui/spinner";
import {
  WC_2026_COUNTRIES,
  getCountryName,
  getCountryFlagSrc,
} from "@/lib/countries";
import { playersForFilter } from "@/lib/players";
import type { Player } from "@/lib/players";
import { AWARD_DEFS } from "@/lib/award-defs";
import type { AwardSettleState } from "@/lib/awards";
import type { AwardType } from "@/lib/supabase/types";

export interface AdminAwardSettleProps {
  states: AwardSettleState[];
}

type SaveState = "idle" | "saving" | "saved" | "error";

// ─── API call ────────────────────────────────────────────────────────────────

async function callSettleAward(
  awardType: AwardType,
  winners: string[],
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch("/api/admin/awards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ award_type: awardType, winners }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json.error ?? "Failed" };
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error" };
  }
}

// ─── List ────────────────────────────────────────────────────────────────────

export function AwardSettleList({ states }: AdminAwardSettleProps) {
  const stateMap = new Map(states.map((s) => [s.type, s]));
  return (
    <div className="space-y-3">
      {AWARD_DEFS.map((def) => {
        const state = stateMap.get(def.type) ?? {
          type: def.type,
          isSettled: false,
          winners: [],
        };
        return def.kind === "country" ? (
          <CountrySettleCard key={def.type} def={def} settleState={state} />
        ) : (
          <PlayerSettleCard key={def.type} def={def} settleState={state} />
        );
      })}
    </div>
  );
}

// ─── Shared card shell ───────────────────────────────────────────────────────

function CardShell({
  label,
  hint,
  isSettled,
  children,
}: {
  label: string;
  hint: string;
  isSettled: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border-s bg-surface p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-condensed text-lg font-bold uppercase tracking-tight">
          {label}
        </h2>
        {isSettled && (
          <Badge variant="accent" className="shrink-0">
            Settled
          </Badge>
        )}
      </div>
      <p className="mt-0.5 text-xs text-t2">{hint}</p>
      <div className="mt-3">{children}</div>
    </section>
  );
}

// ─── Winner chips (multi-winner display + removal) ───────────────────────────

function WinnerChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove?: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-accent bg-accent-dim px-2.5 py-1 text-xs font-semibold text-accent">
      {label}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          className="ml-0.5 rounded-full p-0.5 hover:bg-accent/20"
        >
          <XMarkIcon className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}

// ─── Shared settle hook ──────────────────────────────────────────────────────

function useSettleCard(def: (typeof AWARD_DEFS)[0], settleState: AwardSettleState) {
  const router = useRouter();
  const [winners, setWinners] = useState<string[]>(settleState.winners);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);

  function addWinner(value: string) {
    const trimmed = value.trim();
    if (!trimmed || winners.includes(trimmed)) return;
    setWinners((prev) => [...prev, trimmed]);
    setSaveState("idle");
    setError(null);
  }

  function removeWinner(value: string) {
    setWinners((prev) => prev.filter((w) => w !== value));
    setSaveState("idle");
    setError(null);
  }

  async function settle() {
    if (winners.length === 0) return;
    setSaveState("saving");
    setError(null);
    const result = await callSettleAward(def.type as AwardType, winners);
    if (result.ok) {
      setSaveState("saved");
      router.refresh();
    } else {
      setSaveState("error");
      setError(result.error ?? "Failed");
    }
  }

  return { winners, addWinner, removeWinner, settle, saveState, error };
}

// ─── Country (Tournament Winner) settle card ─────────────────────────────────

function CountrySettleCard({
  def,
  settleState,
}: {
  def: (typeof AWARD_DEFS)[0];
  settleState: AwardSettleState;
}) {
  const { winners, addWinner, removeWinner, settle, saveState, error } =
    useSettleCard(def, settleState);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WC_2026_COUNTRIES;
    return WC_2026_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    );
  }, [query]);

  function choose(code: string) {
    setOpen(false);
    setQuery("");
    addWinner(code);
  }

  return (
    <CardShell
      label={def.label}
      hint={def.hint}
      isSettled={settleState.isSettled}
    >
      {/* Winner chips */}
      {winners.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {winners.map((w) => (
            <WinnerChip
              key={w}
              label={getCountryName(w)}
              onRemove={() => removeWinner(w)}
            />
          ))}
        </div>
      )}

      {/* Picker trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-border-s bg-s3 px-3 py-2.5 text-left"
      >
        <span className="text-sm text-t3">
          {winners.length === 0 ? "Choose winner" : "Add another winner"}
        </span>
        <ChevronRightIcon className="h-4 w-4 text-t3" />
      </button>

      <SettleFooter
        winners={winners}
        saveState={saveState}
        error={error}
        isSettled={settleState.isSettled}
        onSettle={settle}
      />

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        ariaLabel="Pick the winner"
      >
        <div className="pb-2">
          <h3 className="mb-3 font-condensed text-xl font-bold uppercase">
            {def.label}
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
                  type="button"
                  onClick={() => choose(c.code)}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm ${
                    winners.includes(c.code)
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
                  {winners.includes(c.code) && (
                    <CheckCircleIcon className="ml-auto h-4 w-4 shrink-0 text-accent" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </BottomSheet>
    </CardShell>
  );
}

// ─── Player settle card ───────────────────────────────────────────────────────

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

function PlayerSettleCard({
  def,
  settleState,
}: {
  def: (typeof AWARD_DEFS)[0];
  settleState: AwardSettleState;
}) {
  const { winners, addWinner, removeWinner, settle, saveState, error } =
    useSettleCard(def, settleState);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const pool = useMemo(() => playersForFilter(def.filter ?? "all"), [def.filter]);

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

  function choose(name: string) {
    setOpen(false);
    setQuery("");
    addWinner(name);
  }

  return (
    <CardShell
      label={def.label}
      hint={def.hint}
      isSettled={settleState.isSettled}
    >
      {/* Winner chips */}
      {winners.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {winners.map((w) => (
            <WinnerChip key={w} label={w} onRemove={() => removeWinner(w)} />
          ))}
        </div>
      )}

      {/* Picker trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-border-s bg-s3 px-3 py-2.5 text-left"
      >
        <span className="text-sm text-t3">
          {winners.length === 0 ? "Choose winner" : "Add another winner"}
        </span>
        <ChevronRightIcon className="h-4 w-4 text-t3" />
      </button>

      <SettleFooter
        winners={winners}
        saveState={saveState}
        error={error}
        isSettled={settleState.isSettled}
        onSettle={settle}
      />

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
                  type="button"
                  onClick={() => choose(p.name)}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left ${
                    winners.includes(p.name)
                      ? "border-accent bg-accent-dim"
                      : "border-border bg-surface hover:bg-s2"
                  }`}
                >
                  <PlayerRow p={p} />
                  {winners.includes(p.name) && (
                    <CheckCircleIcon className="h-5 w-5 shrink-0 text-accent" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      </BottomSheet>
    </CardShell>
  );
}

// ─── Shared footer (status + settle button) ──────────────────────────────────

function SettleFooter({
  winners,
  saveState,
  error,
  isSettled,
  onSettle,
}: {
  winners: string[];
  saveState: SaveState;
  error: string | null;
  isSettled: boolean;
  onSettle: () => void;
}) {
  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <div className="min-h-[1rem] text-xs">
        {saveState === "saving" && (
          <span className="flex items-center gap-1.5 text-t3">
            <Spinner size={12} /> Settling…
          </span>
        )}
        {saveState === "saved" && (
          <span className="flex items-center gap-1.5 text-accent">
            <CheckCircleIcon className="h-3.5 w-3.5" /> Settled
          </span>
        )}
        {saveState === "error" && (
          <span className="text-danger">{error}</span>
        )}
      </div>
      <Button
        size="sm"
        loading={saveState === "saving"}
        disabled={winners.length === 0}
        onClick={onSettle}
      >
        {saveState === "saved"
          ? "Re-settle"
          : isSettled
            ? "Update"
            : "Settle"}
      </Button>
    </div>
  );
}
