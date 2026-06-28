import Link from "next/link";
import {
  TrophyIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  LockClosedIcon,
} from "@heroicons/react/24/solid";
import { AWARD_POINTS } from "@/lib/scoring";

/** The awards in display order, with short labels for the chip row. */
const AWARDS: { type: string; short: string; pts: number }[] = [
  { type: "winner", short: "Winner", pts: AWARD_POINTS.winner },
  { type: "best_player", short: "Best Player", pts: AWARD_POINTS.best_player },
  { type: "golden_boot", short: "Golden Boot", pts: AWARD_POINTS.golden_boot },
  { type: "top_assist", short: "Top Assister", pts: AWARD_POINTS.top_assist },
  { type: "golden_glove", short: "Golden Glove", pts: AWARD_POINTS.golden_glove },
  { type: "best_young", short: "Best Young", pts: AWARD_POINTS.best_young },
];

const TOTAL_AWARDS = AWARDS.length;

interface AwardsCardProps {
  /** Award types the user has already picked. */
  picked: string[];
  /** Whether the award window has locked (all Round-of-16 matches finished). */
  locked: boolean;
}

/**
 * Home-page hero card nudging users into their tournament award picks.
 * Gold "Kickoff" treatment with the points at stake, the five awards as chips,
 * progress, and a strong CTA. Adapts to picked / partial / complete / locked.
 */
export function AwardsCard({ picked, locked }: AwardsCardProps) {
  const pickedSet = new Set(picked);
  const count = AWARDS.filter((a) => pickedSet.has(a.type)).length;
  const complete = count >= TOTAL_AWARDS;
  const pointsLeft = AWARDS.filter((a) => !pickedSet.has(a.type)).reduce(
    (s, a) => s + a.pts,
    0,
  );

  let headline: string;
  let sub: string;
  let cta: string;
  if (locked) {
    headline = "Awards locked";
    sub = "The window has closed — see how your picks are tracking.";
    cta = "View your picks";
  } else if (complete) {
    headline = `All ${TOTAL_AWARDS} picks locked in`;
    sub = "You can still tweak them until the Round of 16 ends.";
    cta = "Review your picks";
  } else {
    headline = `${pointsLeft} pts up for grabs`;
    sub =
      count === 0
        ? "Call the winner, golden boot, glove and more before the knockouts."
        : `You've made ${count} of ${TOTAL_AWARDS} picks. Finish before the Round of 16 ends.`;
    cta = count === 0 ? "Make your picks" : "Finish your picks";
  }

  return (
    <Link
      href="/predict/awards"
      className="group relative block overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-gold-dim via-surface to-surface p-5 shadow-glow-gold transition-transform active:scale-[0.99]"
    >
      {/* Oversized decorative trophy */}
      <TrophyIcon
        aria-hidden
        className="pointer-events-none absolute -right-5 -top-6 h-36 w-36 rotate-12 text-gold/10"
      />

      <div className="relative">
        {/* Eyebrow */}
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold text-bg shadow-glow-gold">
            {locked ? (
              <LockClosedIcon className="h-5 w-5" />
            ) : complete ? (
              <CheckCircleIcon className="h-5 w-5" />
            ) : (
              <TrophyIcon className="h-5 w-5" />
            )}
          </span>
          <span className="text-[11px] font-bold uppercase tracking-widest text-gold">
            Tournament Awards
          </span>
        </div>

        {/* Headline */}
        <h3 className="mt-3 font-condensed text-3xl font-extrabold uppercase leading-none tracking-tight text-text">
          {headline}
        </h3>
        <p className="mt-1.5 max-w-[34ch] text-sm text-t2">{sub}</p>

        {/* Award chips */}
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {AWARDS.map((a) => {
            const done = pickedSet.has(a.type);
            return (
              <li
                key={a.type}
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  done
                    ? "bg-gold text-bg"
                    : "border border-gold/25 bg-gold-dim text-gold"
                }`}
              >
                {done && <CheckCircleIcon className="h-3.5 w-3.5" />}
                {a.short}
                <span
                  className={`font-condensed tabular-nums ${done ? "text-bg/70" : "text-gold/70"}`}
                >
                  {a.pts}
                </span>
              </li>
            );
          })}
        </ul>

        {/* Progress + CTA */}
        {!locked && (
          <div className="mt-4 flex items-center gap-1.5">
            {AWARDS.map((a, i) => (
              <span
                key={a.type}
                className={`h-1.5 flex-1 rounded-full ${
                  i < count ? "bg-gold" : "bg-s3"
                }`}
              />
            ))}
            <span className="ml-1 shrink-0 font-condensed text-sm font-bold tabular-nums text-gold">
              {count}/{TOTAL_AWARDS}
            </span>
          </div>
        )}

        <span className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2.5 text-sm font-bold text-bg transition-colors group-hover:bg-gold-strong">
          {cta}
          <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
