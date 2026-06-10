import { redirect } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { PredictTabs } from "@/components/match/predict-tabs";
import { MatchFeed } from "@/components/match/match-feed";
import { getCurrentUser } from "@/lib/auth";
import { getPredictFeed } from "@/lib/matches";

export default async function PredictPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const matches = await getPredictFeed();

  return (
    <>
      <TopBar title="Predict" />
      <PageContainer className="py-4">
        <PredictTabs active="matches" />
        <div className="mt-4">
          <MatchFeed initialMatches={matches} />
        </div>
      </PageContainer>
    </>
  );
}
