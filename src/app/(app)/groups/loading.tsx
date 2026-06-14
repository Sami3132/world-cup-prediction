import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { Skeleton } from "@/components/ui/skeleton";

/** Instant skeleton for the groups page while it renders on the server. */
export default function GroupsLoading() {
  return (
    <>
      <TopBar title="Groups" />
      <PageContainer className="space-y-7 py-5">
        {/* Create group button */}
        <Skeleton className="h-12 w-full rounded-xl" />

        {/* Join with an invite */}
        <section className="space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </section>

        {/* My groups */}
        <section className="space-y-3">
          <Skeleton className="h-3 w-24" />
          <div className="space-y-2">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        </section>
      </PageContainer>
    </>
  );
}
