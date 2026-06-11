import Link from "next/link";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { getCountryName } from "@/lib/countries";
import { ArrowRightStartOnRectangleIcon, CogIcon } from "@heroicons/react/24/outline";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) return null; // layout guards this, but keep TS happy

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
              {getCountryName(user.favorite_country)}
            </p>
          </div>
        </div>

        {/* Stats placeholder (real numbers once predictions exist) */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            ["Points", "0.0"],
            ["Predictions", "0"],
            ["Exact", "0"],
          ].map(([label, value]) => (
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

        {/* Admin button */}
        {isAdmin(user) && (
          <Link href="/admin/results" className="block">
            <button className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-gold-dim bg-gold-dim py-3.5 font-medium text-gold transition-colors hover:bg-gold-dim/80 active:scale-98">
              <CogIcon className="h-5 w-5" />
              Enter Results
            </button>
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
