import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { Skeleton } from "@/components/ui/skeleton";

/** Instant skeleton for the predict feed while it renders on the server. */
export default function PredictLoading() {
  return (
    <>
      <TopBar title="Predict" />
      <PageContainer className="py-4">
        {/* Matches | Awards tabs */}
        <Skeleton className="h-10 w-full rounded-xl" />

        <div className="mt-4 space-y-4">
          {/* Stage filter chips */}
          <div className="flex gap-2 overflow-hidden">
            {["w-14", "w-20", "w-12", "w-12", "w-12", "w-12"].map((w, i) => (
              <Skeleton key={i} className={`h-8 shrink-0 rounded-full ${w}`} />
            ))}
          </div>

          {/* Date separator + match cards */}
          <Skeleton className="h-3 w-28" />
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-2xl" />
            ))}
          </div>
        </div>
      </PageContainer>
    </>
  );
}
