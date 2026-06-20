import { redirect } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { StandingsView } from "@/components/table/standings-view";
import { getCurrentUser } from "@/lib/auth";
import { getGroupStandings } from "@/lib/standings";

/** Live group-stage standings, recomputed from match results on every load. */
export default async function TablePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const groups = await getGroupStandings();

  return (
    <>
      <TopBar title="Group Tables" />
      <PageContainer className="py-4">
        <StandingsView groups={groups} />
      </PageContainer>
    </>
  );
}
