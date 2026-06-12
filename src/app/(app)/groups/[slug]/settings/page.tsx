import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { GroupSettingsForm } from "@/components/groups/group-settings-form";
import { DeleteGroupButton } from "@/components/groups/delete-group-button";
import { MemberList } from "@/components/groups/member-list";
import { getCurrentUser } from "@/lib/auth";
import { getGroupForViewer } from "@/lib/groups";

export default async function GroupSettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const group = await getGroupForViewer(slug, user.id);
  if (!group) notFound();
  // Only the admin may manage settings — bounce members back to the group.
  if (!group.isAdmin) redirect(`/groups/${slug}`);

  return (
    <>
      <TopBar
        title="Group settings"
        action={
          <Link
            href={`/groups/${slug}`}
            aria-label="Back to group"
            className="-mr-1 grid h-9 w-9 place-items-center rounded-lg text-t2 hover:bg-s2"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </Link>
        }
      />
      <PageContainer className="space-y-10 py-6">
        <GroupSettingsForm
          slug={slug}
          initialName={group.name}
          initialDescription={group.description ?? ""}
          initialIsPublic={group.isPublic}
        />

        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-t3">
            Members ({group.memberCount})
          </h2>
          <MemberList slug={slug} members={group.members} canManage />
        </section>

        <section>
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-widest text-danger">
            Danger zone
          </h2>
          <p className="mb-3 text-sm text-t2">
            Deleting the group removes it for all {group.memberCount}{" "}
            {group.memberCount === 1 ? "member" : "members"}. This can&apos;t be
            undone.
          </p>
          <DeleteGroupButton slug={slug} groupName={group.name} />
        </section>
      </PageContainer>
    </>
  );
}
