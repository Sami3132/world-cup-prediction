import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { Skeleton } from "@/components/ui/skeleton";

/** Instant skeleton for the home dashboard while it renders on the server. */
export default function HomeLoading() {
  return (
    <>
      <TopBar title="WC 2026" />
      <PageContainer className="space-y-7 py-5">
        {/* Identity / rank */}
        <header className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-7 w-28" />
        </header>

        {/* Next match */}
        <section className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </section>

        {/* Awards */}
        <section className="space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </section>

        {/* Recent results */}
        <section className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <div className="space-y-2">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
        </section>
      </PageContainer>
    </>
  );
}
