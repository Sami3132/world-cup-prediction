import Link from "next/link";
import { PlusIcon } from "@heroicons/react/24/outline";
import { redirect } from "next/navigation";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { GroupCard } from "@/components/groups/group-card";
import { JoinByCodeForm } from "@/components/groups/join-by-code-form";
import { getCurrentUser } from "@/lib/auth";
import { getMyGroups, getPublicGroups } from "@/lib/groups";

export default async function GroupsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [myGroups, publicGroups] = await Promise.all([
    getMyGroups(user.id),
    getPublicGroups(user.id),
  ]);

  return (
    <>
      <TopBar title="Groups" />
      <PageContainer className="space-y-7 py-5">
        <Link
          href="/groups/new"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 font-bold text-bg shadow-glow-green transition-transform active:scale-98 hover:bg-accent-strong"
        >
          <PlusIcon className="h-5 w-5" />
          Create group
        </Link>

        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-t3">
            Join with an invite
          </h2>
          <JoinByCodeForm />
        </section>

        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-t3">
            My groups
          </h2>
          {myGroups.length > 0 ? (
            <div className="space-y-2">
              {myGroups.map((g) => (
                <GroupCard key={g.id} group={g} />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-6 text-center text-sm text-t2">
              You haven&apos;t joined any groups yet. Create one or paste an
              invite link above.
            </p>
          )}
        </section>

        {publicGroups.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-t3">
              Discover public groups
            </h2>
            <div className="space-y-2">
              {publicGroups.map((g) => (
                <GroupCard key={g.id} group={g} />
              ))}
            </div>
          </section>
        )}
      </PageContainer>
    </>
  );
}
