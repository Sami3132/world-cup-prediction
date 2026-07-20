"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import confetti from "canvas-confetti";
import { XMarkIcon, CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/solid";
import { SparklesIcon } from "@heroicons/react/24/outline";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { getCountryFlagSrc } from "@/lib/countries";
import { FlagImage } from "@/components/ui/flag-image";
import type {
  CelebrationWinner,
  UserCelebrationStats,
  MatchPredictionDetail,
  AwardPredictionDetail,
  StageBreakdown,
} from "@/lib/celebration";

const STORAGE_KEY = "wc-celebration-seen-v1";

interface CelebrationProps {
  winners: CelebrationWinner[];
  userStats: UserCelebrationStats | null;
  publishedAt: string;
  username: string;
}

function pts(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

function scoreLine(home: number, away: number) {
  return `${home}–${away}`;
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-t3">
      {children}
    </p>
  );
}

// ─── Stat grid cell ───────────────────────────────────────────────────────────

function StatCell({
  label,
  value,
  accent,
  className,
}: {
  label: string;
  value: string;
  accent?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-border-s bg-s2 px-3 py-3",
        className,
      )}
    >
      <span className={cn("font-condensed text-2xl font-bold", accent ? "text-accent" : "text-text")}>
        {value}
      </span>
      <span className="mt-0.5 text-[11px] text-t3">{label}</span>
    </div>
  );
}

// ─── Stage breakdown row ──────────────────────────────────────────────────────

function StageRow({ s }: { s: StageBreakdown }) {
  const pct = s.predictions > 0 ? Math.round((s.correct / s.predictions) * 100) : 0;
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border-s bg-s2 px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-text">{s.label}</p>
        <p className="text-[11px] text-t3">
          {s.correct}/{s.predictions} correct · {s.exact} exact
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className="font-condensed text-base font-bold text-accent">+{pts(s.points)}</p>
        <p className="text-[11px] text-t3">{pct}% accuracy</p>
      </div>
    </div>
  );
}

// ─── Match prediction row ─────────────────────────────────────────────────────

function MatchRow({ m, type }: { m: MatchPredictionDetail; type: "exact" | "correct" }) {
  const flagHome = getCountryFlagSrc(m.homeCode) ?? "";
  const flagAway = getCountryFlagSrc(m.awayCode) ?? "";
  const predLabel =
    m.mode === "score"
      ? `${m.predictedHome}–${m.predictedAway}`
      : m.predictedResult === "home"
        ? `${m.homeCode} win`
        : m.predictedResult === "away"
          ? `${m.awayCode} win`
          : "Draw";

  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border-s bg-s2 px-3 py-2.5">
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <FlagImage src={flagHome} code={m.homeCode} name={m.homeTeam} size={18} className="shrink-0 rounded" />
        <span className="font-condensed text-sm font-bold text-text shrink-0">
          {scoreLine(m.actualHome, m.actualAway)}
        </span>
        <FlagImage src={flagAway} code={m.awayCode} name={m.awayTeam} size={18} className="shrink-0 rounded" />
        <span className="text-[11px] text-t3 truncate">· {predLabel}</span>
      </div>
      <div className="shrink-0 text-right">
        <span className={cn(
          "font-condensed text-sm font-bold",
          type === "exact" ? "text-gold" : "text-accent"
        )}>
          +{pts(m.pointsEarned)}
        </span>
        {type === "exact" && (
          <p className="text-[10px] text-gold/70">Exact ⭐</p>
        )}
      </div>
    </div>
  );
}

// ─── Award row ────────────────────────────────────────────────────────────────

function AwardRow({ a }: { a: AwardPredictionDetail }) {
  return (
    <div className={cn(
      "flex items-center gap-3 rounded-xl border px-3 py-2.5",
      a.correct
        ? "border-accent/30 bg-accent-dim"
        : a.isSettled
          ? "border-border-s bg-s2"
          : "border-border-s bg-s2 opacity-60"
    )}>
      <span className={cn("shrink-0", a.correct ? "text-accent" : "text-t3")}>
        {a.correct
          ? <CheckCircleIcon className="h-4 w-4" />
          : <XCircleIcon className="h-4 w-4" />
        }
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-text">{a.label}</p>
        <p className="truncate text-[11px] text-t2">{a.displayValue}</p>
      </div>
      <span className={cn(
        "shrink-0 font-condensed text-sm font-bold",
        a.correct ? "text-accent" : "text-t3"
      )}>
        {a.correct ? `+${pts(a.pointsEarned)}` : a.isSettled ? "0" : "—"}
      </span>
    </div>
  );
}

// ─── Collapsible section ──────────────────────────────────────────────────────

function CollapsibleSection({
  title,
  count,
  children,
  defaultOpen = false,
}: {
  title: string;
  count?: number;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-border-s bg-surface overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-text">
          {title}
          {count !== undefined && (
            <span className="rounded-full bg-s2 px-2 py-0.5 text-[11px] font-bold text-t3">
              {count}
            </span>
          )}
        </span>
        <span className={cn("text-t3 transition-transform", open && "rotate-180")}>▾</span>
      </button>
      {open && (
        <div className="border-t border-border px-4 pb-4 pt-3 space-y-2">
          {children}
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function TournamentCelebration({
  winners,
  userStats,
  publishedAt: _publishedAt,
  username,
}: CelebrationProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const confettiInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => setMounted(true), []);

  // Auto-open once per device (localStorage gates repeat views).
  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  const stopConfetti = useCallback(() => {
    if (confettiInterval.current) {
      clearInterval(confettiInterval.current);
      confettiInterval.current = null;
    }
    if (canvasRef.current) {
      canvasRef.current.remove();
      canvasRef.current = null;
    }
  }, []);

  const startConfetti = useCallback(() => {
    stopConfetti();

    const canvas = document.createElement("canvas");
    canvas.style.cssText =
      "position:fixed;top:0;left:0;width:100%;height:100%;z-index:9999;pointer-events:none;";
    document.body.appendChild(canvas);
    const myConfetti = confetti.create(canvas, { resize: true, useWorker: false });

    const fire = () => {
      myConfetti({
        particleCount: 60,
        angle: 60,
        spread: 70,
        origin: { x: 0, y: 0.6 },
        colors: ["#22c55e", "#facc15", "#f97316", "#3b82f6", "#ec4899", "#ffffff"],
        gravity: 1.2,
        scalar: 1.1,
      });
      myConfetti({
        particleCount: 60,
        angle: 120,
        spread: 70,
        origin: { x: 1, y: 0.6 },
        colors: ["#22c55e", "#facc15", "#f97316", "#3b82f6", "#ec4899", "#ffffff"],
        gravity: 1.2,
        scalar: 1.1,
      });
    };

    // Burst #1 — initial center burst
    myConfetti({
      particleCount: 180,
      spread: 100,
      origin: { x: 0.5, y: 0.3 },
      colors: ["#22c55e", "#facc15", "#f97316", "#3b82f6", "#ec4899", "#ffffff"],
      gravity: 1,
      scalar: 1.2,
    });
    fire(); // counts as burst #1

    // Bursts #2, #3, #4 — fire at 2.5s, 5s, 7.5s then stop
    let count = 1;
    confettiInterval.current = setInterval(() => {
      fire();
      count++;
      if (count >= 4) {
        stopConfetti();
      }
    }, 2500);

    canvasRef.current = canvas;
  }, [stopConfetti]);

  useEffect(() => {
    if (open) startConfetti();
    else stopConfetti();
    return stopConfetti;
  }, [open, startConfetti, stopConfetti]);

  function close() {
    setOpen(false);
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch {}
  }

  const isUserWinner = winners.some((w) => w.username === username);
  const winnerNames = winners.map((w) => w.username).join(" & ");

  if (!mounted) return null;

  return (
    <>
      {/* Floating reopen button — sits above the "new stage" info button */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-content justify-end px-4"
        style={{ paddingBottom: "calc(56px + env(safe-area-inset-bottom) + 1rem + 48px + 0.75rem)" }}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="View tournament celebration"
          className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold text-bg shadow-[0_0_16px_rgba(250,204,21,0.5)] transition-transform hover:scale-105 active:scale-95 text-2xl"
        >
          🎉
        </button>
      </div>

      {createPortal(
        <AnimatePresence>
          {open && (
            <div className="fixed inset-0 z-[150] flex items-end justify-center sm:items-center">
              <motion.div
                className="absolute inset-0 bg-black/80 backdrop-blur-md"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
              />
              <motion.div
                className="relative z-10 w-full max-w-[440px] overflow-y-auto overscroll-contain rounded-t-3xl border border-border-s bg-surface sm:rounded-3xl"
                style={{ maxHeight: "92dvh" }}
                initial={{ opacity: 0, y: 60 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 40 }}
                transition={{ type: "spring", damping: 26, stiffness: 300 }}
              >
                {/* Close */}
                <div className="sticky top-0 z-10 flex justify-end bg-surface/90 p-4 pb-0 backdrop-blur-sm">
                  <button
                    type="button"
                    onClick={close}
                    aria-label="Close"
                    className="grid h-8 w-8 place-items-center rounded-full text-t2 transition-colors hover:bg-s2 hover:text-text"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-5 px-5 pb-8 pt-2">
                  {/* Badge */}
                  <div className="flex justify-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-gold">
                      <SparklesIcon className="h-3.5 w-3.5" /> WC 2026 Final Results
                    </span>
                  </div>

                  {/* Trophy + winner */}
                  <div className="text-center">
                    <div className="text-6xl">🏆</div>
                    <h2 className="mt-3 font-condensed text-3xl font-extrabold uppercase leading-tight tracking-tight text-text">
                      {winners.length > 1 ? "Champions!" : "Champion!"}
                    </h2>
                    <p className="mt-1 font-condensed text-4xl font-extrabold uppercase tracking-tight text-gold">
                      {winnerNames}
                    </p>
                    <p className="mt-1 text-sm text-t2">
                      {pts(winners[0]?.totalPoints ?? 0)} points total
                    </p>
                  </div>

                  {/* Hype message */}
                  <div className="rounded-2xl border border-border-s bg-s2 px-4 py-3 text-center text-sm leading-relaxed text-t2">
                    {isUserWinner ? (
                      <>
                        🔥 <span className="font-bold text-gold">That&apos;s YOU!</span>{" "}
                        You called it from the start and nobody could touch you. Absolute legend.
                        WC Predictor 2026 Champion 👑
                      </>
                    ) : (
                      <>
                        What a tournament. 48 teams, 104 matches, and{" "}
                        <span className="font-semibold text-text">{winnerNames}</span>{" "}
                        predicted their way to the top. Respect to everyone who played — this was electric 🔥
                      </>
                    )}
                  </div>

                  {/* ── Personal stats ── */}
                  {userStats && (
                    <>
                      {/* Rank hero */}
                      <div className="flex items-center justify-center gap-4 rounded-2xl border border-accent/30 bg-accent-dim px-4 py-5">
                        <span className="font-condensed text-6xl font-extrabold text-accent">
                          {ordinal(userStats.rank)}
                        </span>
                        <div className="text-left">
                          <p className="font-condensed text-3xl font-bold text-text">
                            {pts(userStats.totalPoints)} pts
                          </p>
                          <p className="text-xs text-t3">
                            out of {userStats.totalPlayers} players
                          </p>
                        </div>
                      </div>

                      {/* Top-level stat grid */}
                      <div>
                        <SectionHeader>Tournament Summary</SectionHeader>
                        <div className="grid grid-cols-2 gap-2">
                          <StatCell label="Match Points" value={pts(userStats.matchPoints)} />
                          <StatCell label="Award Points" value={pts(userStats.awardPoints)} accent />
                          <StatCell label="Predictions Made" value={String(userStats.predictionsMade)} />
                          <StatCell label="Best Single Match" value={`+${pts(userStats.bestMatchPoints)}`} accent />
                          <StatCell label="Correct Results" value={String(userStats.correctResults)} />
                          <StatCell label="Exact Scores ⭐" value={String(userStats.exactScores)} accent />
                        </div>
                      </div>

                      {/* Stage breakdown */}
                      {userStats.stageBreakdown.length > 0 && (
                        <CollapsibleSection
                          title="Performance by Stage"
                          count={userStats.stageBreakdown.length}
                          defaultOpen
                        >
                          {userStats.stageBreakdown.map((s) => (
                            <StageRow key={s.stage} s={s} />
                          ))}
                        </CollapsibleSection>
                      )}

                      {/* Exact scores */}
                      {userStats.exactPredictions.length > 0 && (
                        <CollapsibleSection
                          title="⭐ Exact Scores"
                          count={userStats.exactPredictions.length}
                          defaultOpen
                        >
                          <p className="text-[11px] text-t3 mb-1">
                            You nailed the exact scoreline on these. Big brain energy.
                          </p>
                          {userStats.exactPredictions.map((m) => (
                            <MatchRow key={m.matchId} m={m} type="exact" />
                          ))}
                        </CollapsibleSection>
                      )}

                      {/* Correct results */}
                      {userStats.correctPredictions.length > 0 && (
                        <CollapsibleSection
                          title="✅ Correct Results"
                          count={userStats.correctPredictions.length}
                        >
                          {userStats.correctPredictions.map((m) => (
                            <MatchRow key={m.matchId} m={m} type="correct" />
                          ))}
                        </CollapsibleSection>
                      )}

                      {/* Award predictions */}
                      {userStats.awardDetails.length > 0 && (
                        <CollapsibleSection
                          title="🏅 Award Predictions"
                          count={userStats.awardDetails.length}
                          defaultOpen
                        >
                          {userStats.awardDetails.map((a) => (
                            <AwardRow key={a.awardType} a={a} />
                          ))}
                        </CollapsibleSection>
                      )}
                    </>
                  )}

                  {/* Footer */}
                  <p className="text-center text-sm italic text-t3">
                    WC Predictor 2026 —{" "}
                    <a
                      href="https://t.me/samiguish"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold not-italic text-accent underline-offset-2 hover:underline"
                    >
                      @Samiguish
                    </a>
                  </p>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
