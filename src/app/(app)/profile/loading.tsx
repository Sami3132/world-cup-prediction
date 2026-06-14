import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { Skeleton } from "@/components/ui/skeleton";

/** Instant skeleton for the profile page while it renders on the server. */
export default function ProfileLoading() {
  return (
    <>
      <TopBar title="Profile" />
      <PageContainer className="pt-6">
        {/* Identity card */}
        <div className="flex items-center gap-4 rounded-3xl border border-border-s bg-surface p-5">
          <Skeleton className="h-16 w-16 shrink-0 rounded-2xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>

        {/* Stats grid */}
        <Skeleton className="mb-2 mt-6 h-3 w-16" />
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>

        {/* Sign out */}
        <Skeleton className="mt-8 h-12 w-full rounded-xl" />
      </PageContainer>
    </>
  );
}
