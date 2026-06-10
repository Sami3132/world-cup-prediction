import { redirect } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { LeaderboardView } from "@/components/leaderboard/leaderboard-view";
import { getCurrentUser } from "@/lib/auth";
import { getLeaderboard } from "@/lib/leaderboard-read";

export default async function LeaderboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const page = await getLeaderboard({ viewerUserId: user.id, limit: 50 });

  return (
    <>
      <TopBar title="Leaderboard" />
      <PageContainer className="py-4">
        <LeaderboardView
          initialRows={page.rows}
          initialViewer={page.viewer}
          totalCount={page.totalCount}
        />
      </PageContainer>
    </>
  );
}
