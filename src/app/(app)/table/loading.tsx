import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { Skeleton } from "@/components/ui/skeleton";

/** Instant skeleton for the group tables while they render on the server. */
export default function TableLoading() {
  return (
    <>
      <TopBar title="Group Tables" />
      <PageContainer className="py-4">
        {/* Legend */}
        <Skeleton className="h-4 w-56" />

        {/* Stacked group tables */}
        <div className="mt-4 space-y-4">
          {Array.from({ length: 3 }).map((_, g) => (
            <div key={g}>
              <Skeleton className="h-10 w-full rounded-t-2xl" />
              <div className="space-y-2 rounded-b-2xl border border-border-s bg-surface p-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 w-full" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </PageContainer>
    </>
  );
}
