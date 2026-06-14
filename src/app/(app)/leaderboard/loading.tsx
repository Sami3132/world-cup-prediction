import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { Skeleton } from "@/components/ui/skeleton";

/** Instant skeleton for the leaderboard while it renders on the server. */
export default function LeaderboardLoading() {
  return (
    <>
      <TopBar title="Leaderboard" />
      <PageContainer className="space-y-4 py-4">
        {/* Filter chips */}
        <div className="flex gap-2 overflow-hidden">
          {["w-16", "w-20", "w-12", "w-12", "w-12"].map((w, i) => (
            <Skeleton key={i} className={`h-8 shrink-0 rounded-full ${w}`} />
          ))}
        </div>

        {/* Your-rank card */}
        <Skeleton className="h-16 w-full rounded-2xl" />

        {/* Ranked rows */}
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      </PageContainer>
    </>
  );
}
