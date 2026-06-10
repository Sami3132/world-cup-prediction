import { redirect } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { PredictTabs } from "@/components/match/predict-tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { TrophyIcon } from "@heroicons/react/24/outline";
import { getCurrentUser } from "@/lib/auth";

export default async function AwardsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <>
      <TopBar title="Predict" />
      <PageContainer className="py-4">
        <PredictTabs active="awards" />
        <div className="mt-4">
          <EmptyState
            icon={<TrophyIcon className="h-7 w-7" />}
            title="Award picks coming soon"
            description="Predict the tournament winner, golden boot, and more. Picks lock when the last Round of 16 match ends."
          />
        </div>
      </PageContainer>
    </>
  );
}
