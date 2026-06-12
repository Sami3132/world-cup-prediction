import Link from "next/link";
import { format } from "date-fns";
import {
  ArrowRightStartOnRectangleIcon,
  CogIcon,
} from "@heroicons/react/24/outline";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { getProfileStats } from "@/lib/profile";
import { getCountryName } from "@/lib/countries";

function pts(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) return null; // layout guards this, but keep TS happy

  const stats = await getProfileStats(user.id);
  const joined = user.created_at
    ? format(new Date(user.created_at), "MMMM yyyy")
    : null;

  const metrics: [string, string][] = [
    ["Points", pts(stats.points)],
    ["Predictions", String(stats.predictionsMade)],
    ["Exact", String(stats.exactScores)],
    ["Correct", String(stats.correctResults)],
    ["Rank", stats.rank ? `#${stats.rank}` : "—"],
  ];

  return (
    <>
      <TopBar title="Profile" />
      <PageContainer className="pt-6">
        {/* Identity card */}
        <div className="flex items-center gap-4 rounded-3xl border border-border-s bg-surface p-5 shadow-soft">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-dim font-condensed text-2xl font-extrabold text-accent">
            {user.username.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-condensed text-2xl font-bold uppercase tracking-tight">
              @{user.username}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-t2">
              <span className="grid h-5 w-7 place-items-center rounded bg-s3 text-[10px] font-bold text-text">
                {user.favorite_country}
              </span>
              {getCountryName(user.favorite_country)} fan
            </p>
            {joined && <p className="mt-0.5 text-xs text-t3">Joined {joined}</p>}
          </div>
        </div>

        {/* Stats */}
        <h3 className="mb-2 mt-6 text-xs font-bold uppercase tracking-widest text-t3">
          Stats
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {metrics.map(([label, value]) => (
            <div
              key={label}
              className="rounded-2xl border border-border bg-surface px-2 py-4 text-center"
            >
              <div className="font-score text-2xl font-extrabold tabular-nums text-gold">
                {value}
              </div>
              <div className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-t2">
                {label}
              </div>
            </div>
          ))}
        </div>

        {/* Admin entry (admins only) */}
        {isAdmin(user) && (
          <Link
            href="/admin/results"
            className="mt-6 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-gold-dim bg-gold-dim py-3.5 font-medium text-gold transition-colors hover:bg-gold-dim/80 active:scale-98"
          >
            <CogIcon className="h-5 w-5" />
            Enter Results
          </Link>
        )}

        {/* Sign out */}
        <form action="/auth/signout" method="post" className="mt-8">
          <button
            type="submit"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-border-s bg-transparent py-3.5 font-medium text-danger transition-colors hover:bg-danger-dim active:scale-98"
          >
            <ArrowRightStartOnRectangleIcon className="h-5 w-5" />
            Sign out
          </button>
        </form>
      </PageContainer>
    </>
  );
}
