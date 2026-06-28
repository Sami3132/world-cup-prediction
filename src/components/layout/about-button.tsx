"use client";

import { useState } from "react";
import { InformationCircleIcon } from "@heroicons/react/24/outline";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { DevCredit } from "@/components/ui/dev-credit";
import { STAGE_MULTIPLIERS, AWARD_POINTS, pointTiers } from "@/lib/scoring";

// Real numbers, pulled from the scoring engine so they never drift from behaviour.
// The Round of 32 is the worked example here (clean values: 6 / 15 / 4 / 5).
const r32 = pointTiers("r32");
const finalT = pointTiers("final");

const STAGE_ROWS: [string, number][] = [
  ["Group stage", STAGE_MULTIPLIERS.group],
  ["Round of 32", STAGE_MULTIPLIERS.r32],
  ["Round of 16", STAGE_MULTIPLIERS.r16],
  ["Quarter-final", STAGE_MULTIPLIERS.qf],
  ["Semi-final", STAGE_MULTIPLIERS.sf],
  ["Third place", STAGE_MULTIPLIERS.third_place],
  ["Final", STAGE_MULTIPLIERS.final],
];

const AWARD_ROWS: [string, number][] = [
  ["Tournament Winner", AWARD_POINTS.winner],
  ["Best Player", AWARD_POINTS.best_player],
  ["Golden Boot", AWARD_POINTS.golden_boot],
  ["Top Assister", AWARD_POINTS.top_assist],
  ["Golden Glove", AWARD_POINTS.golden_glove],
  ["Best Young Player", AWARD_POINTS.best_young],
];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6 first:mt-0">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-t3">
        {title}
      </h3>
      {children}
    </section>
  );
}

/** A label + points badge row. */
function PointRow({
  label,
  value,
  tone = "accent",
}: {
  label: string;
  value: string;
  tone?: "accent" | "gold" | "muted";
}) {
  const cls =
    tone === "gold"
      ? "text-gold"
      : tone === "muted"
        ? "text-t3"
        : "text-accent";
  return (
    <li className="flex items-center justify-between gap-3 px-3 py-2.5">
      <span className="min-w-0 text-sm text-text">{label}</span>
      <span
        className={`shrink-0 font-condensed text-sm font-bold tabular-nums ${cls}`}
      >
        {value}
      </span>
    </li>
  );
}

/**
 * Global "About game" trigger + info modal. Lives in the TopBar so it appears on
 * every page. Explains the rules and — the common point of confusion — exactly
 * how points are scored, with live numbers from the scoring engine.
 */
export function AboutButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="About the game"
        className="flex min-h-[36px] items-center gap-1.5 rounded-full border border-border-s bg-s2 px-3 text-xs font-semibold text-t2 transition-colors hover:bg-s3 hover:text-text active:scale-98"
      >
        <InformationCircleIcon className="h-4 w-4" />
        About game
      </button>

      <BottomSheet open={open} onClose={() => setOpen(false)} ariaLabel="About the game">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-dim text-accent">
            <InformationCircleIcon className="h-5 w-5" />
          </span>
          <h2 className="font-condensed text-xl font-bold uppercase tracking-tight text-text">
            How the game works
          </h2>
        </div>

        <div className="-mx-4 mt-3 max-h-[74vh] overflow-y-auto px-4 pb-2">
          <Section title="The basics">
            <p className="text-sm leading-relaxed text-t2">
              Predict any World Cup match before it kicks off — you can join at
              any time, even mid-tournament. Predictions{" "}
              <span className="font-medium text-text">lock at kickoff</span> and
              can&apos;t be changed after. Each match can be predicted two ways:
              a quick pick or an exact score.
            </p>
            <p className="mt-2 text-xs text-t3">
              Point values below use the Round of 32 as the example — they scale
              up each knockout round (see Multipliers).
            </p>
          </Section>

          <Section title="Quick pick — play it safe">
            <p className="mb-2 text-sm leading-relaxed text-t2">
              Just call the outcome: home win, draw, or away win. In the
              knockouts a draw means it goes to penalties.
            </p>
            <ul className="overflow-hidden rounded-2xl border border-border bg-surface">
              <PointRow label="Correct outcome" value={`${r32.quick} pts`} />
              <li className="border-t border-border" />
              <PointRow label="Wrong outcome" value="0 pts" tone="muted" />
            </ul>
          </Section>

          <Section title="Score pick — risk &amp; reward">
            <p className="mb-2 text-sm leading-relaxed text-t2">
              Predict the exact scoreline. Bigger payoff, harder to nail.
            </p>
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
              <PointRow label="Exact score" value={`${r32.exact} pts`} />
              <PointRow
                label="Right winner, wrong score"
                value={`${r32.outcome} pts`}
                tone="gold"
              />
              <PointRow label="Wrong outcome" value="0 pts" tone="muted" />
            </ul>
            <p className="mt-2 rounded-xl bg-s2 px-3 py-2 text-xs leading-relaxed text-t2">
              Scores are judged on the{" "}
              <span className="font-semibold text-text">
                final score before penalties
              </span>{" "}
              — the 90-minute score in the group stage, or the score after extra
              time (120&apos;) in the knockouts.
            </p>
          </Section>

          <Section title="Extra time &amp; penalties">
            <p className="mb-2 text-sm leading-relaxed text-t2">
              From the Round of 32, a level game goes to extra time and then a
              penalty shootout. Predict a{" "}
              <span className="font-medium text-text">Draw</span> if you think
              it&apos;ll go to penalties — then optionally call who wins the
              shootout for a bonus.
            </p>
            <ul className="overflow-hidden rounded-2xl border border-border bg-surface">
              <PointRow
                label="Name the penalty shootout winner"
                value={`+${r32.penBonus} pts`}
                tone="gold"
              />
            </ul>
            <p className="mt-2 rounded-xl bg-s2 px-3 py-2 text-xs leading-relaxed text-t2">
              Heads up: a team-win pick scores{" "}
              <span className="font-semibold text-text">0</span> if that team
              only advances on penalties — predict the Draw to cover that. The
              bonus is only on a Draw prediction.
            </p>
          </Section>

          <Section title="Knockout multipliers">
            <p className="mb-2 text-sm leading-relaxed text-t2">
              The further the tournament goes, the more every prediction is
              worth. Your base points are multiplied by the stage:
            </p>
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
              {STAGE_ROWS.map(([label, m]) => (
                <li
                  key={label}
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <span className="text-sm text-text">{label}</span>
                  <span className="shrink-0 font-condensed text-sm font-bold tabular-nums text-accent">
                    ×{m}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 rounded-xl bg-s2 px-3 py-2 text-xs leading-relaxed text-t2">
              Example: an exact score is worth{" "}
              <span className="font-semibold text-text">{r32.exact} pts</span>{" "}
              in the Round of 32 and climbs to{" "}
              <span className="font-semibold text-gold">
                {finalT.exact} pts
              </span>{" "}
              in the Final.
            </p>
          </Section>

          <Section title="Tournament awards">
            <p className="mb-2 text-sm leading-relaxed text-t2">
              Make six one-off picks for the tournament. These lock when the
              Round of 16 ends, so get them in early.
            </p>
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
              {AWARD_ROWS.map(([label, p]) => (
                <PointRow
                  key={label}
                  label={label}
                  value={`${p} pts`}
                  tone="gold"
                />
              ))}
            </ul>
          </Section>

          <Section title="Leaderboards & groups">
            <p className="text-sm leading-relaxed text-t2">
              Climb the global leaderboard, or create a private group and compete
              with friends. Tap anyone on a leaderboard to see their stats and
              their predictions on matches that have kicked off.
            </p>
          </Section>

          <DevCredit className="mt-8" />
        </div>
      </BottomSheet>
    </>
  );
}
