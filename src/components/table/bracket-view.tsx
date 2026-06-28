import { FlagImage } from "@/components/ui/flag-image";
import { getCountryFlagSrc, stageLabel } from "@/lib/countries";
import type { Bracket, BracketNode, BracketTeam } from "@/lib/bracket";
import styles from "./bracket-view.module.css";

/** One team line inside a match card. */
function TeamLine({
  team,
  score,
  isWinner,
  finished,
  wonOnPens,
}: {
  team: BracketTeam | null;
  score: number | null;
  isWinner: boolean;
  finished: boolean;
  wonOnPens: boolean;
}) {
  if (!team) {
    return (
      <div className="flex h-7 items-center gap-1.5 px-2">
        <span className="h-[18px] w-[18px] shrink-0 rounded bg-s3/60" aria-hidden />
        <span className="text-xs text-t3">TBD</span>
      </div>
    );
  }

  return (
    <div
      className={`flex h-7 items-center gap-1.5 px-2 ${
        finished && !isWinner ? "opacity-55" : ""
      }`}
    >
      <FlagImage
        src={team.flag || (getCountryFlagSrc(team.code) ?? "")}
        code={team.code}
        name={team.name}
        size={18}
        className="shrink-0 rounded"
      />
      <span
        className={`min-w-0 flex-1 truncate text-xs ${
          isWinner ? "font-bold text-text" : "font-medium text-t2"
        }`}
      >
        {team.code}
      </span>
      {wonOnPens && (
        <span className="text-[9px] font-bold uppercase tracking-wide text-accent">
          P
        </span>
      )}
      {score != null && (
        <span
          className={`font-condensed text-sm tabular-nums ${
            isWinner ? "font-bold text-text" : "text-t2"
          }`}
        >
          {score}
        </span>
      )}
    </div>
  );
}

/** A single match card (two team lines). */
function MatchCard({ node }: { node: BracketNode }) {
  const finished = node.status === "finished";
  const onPens =
    finished && node.homeScore != null && node.homeScore === node.awayScore;

  return (
    <div className="w-full overflow-hidden rounded-lg border border-border-s bg-surface">
      <TeamLine
        team={node.home}
        score={node.homeScore}
        isWinner={node.winnerSide === "home"}
        finished={finished}
        wonOnPens={onPens && node.winnerSide === "home"}
      />
      <div className="h-px bg-border" />
      <TeamLine
        team={node.away}
        score={node.awayScore}
        isWinner={node.winnerSide === "away"}
        finished={finished}
        wonOnPens={onPens && node.winnerSide === "away"}
      />
    </div>
  );
}

export function BracketView({ bracket }: { bracket: Bracket }) {
  const lastIndex = bracket.rounds.length - 1;

  return (
    <div className="mt-4">
      <p className="mb-3 px-1 text-xs text-t3">
        Fixed knockout bracket · winners advance left → right. Later rounds fill in
        as results are settled.
      </p>

      {/* Horizontal scroll — five columns exceed the phone-width container.
          Scrollbar hidden (matches the rest of the app's scroll rows). */}
      <div
        className={`-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${styles.line}`}
      >
        <div className={styles.bracket}>
          {bracket.rounds.map((round, i) => (
            <div
              key={round.stage}
              className={[
                styles.round,
                i === 0 ? styles.first : "",
                i === lastIndex ? styles.last : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <div className={styles.head}>
                <span className="text-[11px] font-bold uppercase tracking-wide text-t3">
                  {stageLabel(round.stage)}
                </span>
              </div>
              <div className={styles.matches}>
                {round.nodes.map((node) => (
                  <div key={node.matchNo} className={styles.match}>
                    <MatchCard node={node} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Third-place play-off — sits outside the tree (semi-final losers). */}
      <div className="mt-5">
        <h3 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wide text-t3">
          {stageLabel("third_place")}
        </h3>
        <div className="max-w-[200px]">
          <MatchCard node={bracket.thirdPlace} />
        </div>
      </div>
    </div>
  );
}
