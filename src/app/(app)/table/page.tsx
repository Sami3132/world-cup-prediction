import { redirect } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { TableTabs } from "@/components/table/table-tabs";
import { getCurrentUser } from "@/lib/auth";
import { getGroupStandings } from "@/lib/standings";
import { getBracket } from "@/lib/bracket";

/** Group standings + knockout bracket, both recomputed from match data on load. */
export default async function TablePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [groups, bracket] = await Promise.all([
    getGroupStandings(),
    getBracket(),
  ]);

  return (
    <>
      <TopBar title="Bracket" />
      <PageContainer className="py-4">
        <TableTabs groups={groups} bracket={bracket} />
      </PageContainer>
    </>
  );
}
