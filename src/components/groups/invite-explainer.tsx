import {
  BoltIcon,
  TrophyIcon,
  UsersIcon,
  LockClosedIcon,
  ChartBarIcon,
} from "@heroicons/react/24/outline";

/**
 * "What is this?" explainer shown on the public invite landing, so a first-time
 * visitor understands the game without the inviter having to explain it.
 * Static + server-rendered (no client JS).
 */
export function InviteExplainer() {
  return (
    <div className="mt-12 space-y-8">
      <SectionLabel>How it works</SectionLabel>

      {/* Pitch */}
      <p className="text-center text-base leading-relaxed text-t2">
        <span className="font-semibold text-text">WC Predictor</span> is a free
        game for the <span className="text-accent">FIFA World Cup 2026</span>.
        Predict the result of every match, make your tournament award picks, and
        climb the leaderboard against your friends. The sharper your calls, the
        more points you earn.
      </p>

      {/* Two ways to predict */}
      <div className="space-y-3">
        <SubLabel>Two ways to predict each match</SubLabel>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ModeCard
            icon={<BoltIcon className="h-5 w-5" />}
            title="Quick"
            points="3 pts"
            desc="Just call the outcome — home win, draw, or away win. Safe and fast."
          />
          <ModeCard
            icon={<TrophyIcon className="h-5 w-5" />}
            title="Score"
            points="5 pts"
            desc="Predict the exact scoreline. Bigger risk, bigger reward."
            gold
          />
        </div>
      </div>

      {/* Points table */}
      <div className="space-y-3">
        <SubLabel>How points work</SubLabel>
        <div className="overflow-hidden rounded-2xl border border-border-s bg-surface">
          <PointsRow label="Quick — correct outcome" value="3 pts" />
          <PointsRow label="Score — exact scoreline" value="5 pts" gold />
          <PointsRow label="Score — right winner, wrong score" value="2 pts" />
          <PointsRow label="Wrong prediction" value="0 pts" muted last />
        </div>
        <p className="px-1 text-xs leading-relaxed text-t3">
          Points scale up in the knockout rounds — a Round-of-16 call is worth ×2,
          and the Final is worth ×5. Scores are judged on the 90-minute result
          (extra time and penalties don&apos;t count).
        </p>
      </div>

      {/* Feature trio */}
      <div className="space-y-3">
        <FeatureRow
          icon={<TrophyIcon className="h-5 w-5" />}
          title="Award picks"
          desc="Call the tournament winner, Golden Boot, and more before the Round of 16 ends — each is worth up to 50 bonus points."
        />
        <FeatureRow
          icon={<UsersIcon className="h-5 w-5" />}
          title="Compete with friends"
          desc="This invite drops you straight into a private group. See exactly who's on top among your crew, plus a global leaderboard."
        />
        <FeatureRow
          icon={<ChartBarIcon className="h-5 w-5" />}
          title="Jump in anytime"
          desc="Join whenever — even mid-tournament — and predict any match that hasn't kicked off yet."
        />
      </div>

      {/* Fair-play note */}
      <div className="flex items-start gap-3 rounded-2xl border border-border-s bg-s2 p-4">
        <LockClosedIcon className="mt-0.5 h-5 w-5 shrink-0 text-t3" />
        <p className="text-sm leading-relaxed text-t2">
          Every prediction <span className="font-semibold text-text">locks at
          kickoff</span> — no edits once the whistle blows, so everyone plays fair.
        </p>
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-border" />
      <span className="text-xs font-bold uppercase tracking-widest text-t3">
        {children}
      </span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

function SubLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-center text-xs font-bold uppercase tracking-widest text-t3">
      {children}
    </h2>
  );
}

function ModeCard({
  icon,
  title,
  points,
  desc,
  gold,
}: {
  icon: React.ReactNode;
  title: string;
  points: string;
  desc: string;
  gold?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border-s bg-surface p-4">
      <div className="flex items-center gap-2">
        <span
          className={`grid h-9 w-9 place-items-center rounded-xl ${
            gold ? "bg-gold-dim text-gold" : "bg-accent-dim text-accent"
          }`}
        >
          {icon}
        </span>
        <div>
          <p className="font-condensed text-lg font-bold uppercase leading-none tracking-tight">
            {title}
          </p>
          <p
            className={`mt-0.5 text-xs font-semibold ${gold ? "text-gold" : "text-accent"}`}
          >
            {points}
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-t2">{desc}</p>
    </div>
  );
}

function PointsRow({
  label,
  value,
  gold,
  muted,
  last,
}: {
  label: string;
  value: string;
  gold?: boolean;
  muted?: boolean;
  last?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between px-4 py-3 ${
        last ? "" : "border-b border-border"
      }`}
    >
      <span className="text-sm text-t2">{label}</span>
      <span
        className={`shrink-0 pl-3 font-condensed text-base font-bold tabular-nums ${
          muted ? "text-t3" : gold ? "text-gold" : "text-accent"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function FeatureRow({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border-s bg-surface p-4">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-dim text-accent">
        {icon}
      </span>
      <div>
        <p className="text-sm font-semibold text-text">{title}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-t2">{desc}</p>
      </div>
    </div>
  );
}
