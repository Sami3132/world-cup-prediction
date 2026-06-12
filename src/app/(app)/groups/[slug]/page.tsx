import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Cog6ToothIcon, PlayIcon } from "@heroicons/react/24/outline";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/ui/badge";
import { InviteShareCard } from "@/components/groups/invite-share-card";
import { LeaveGroupButton } from "@/components/groups/leave-group-button";
import { JoinGroupButton } from "@/components/groups/join-group-button";
import { LeaderboardView } from "@/components/leaderboard/leaderboard-view";
import { getCurrentUser } from "@/lib/auth";
import { getGroupForViewer } from "@/lib/groups";
import { getGroupLeaderboard } from "@/lib/leaderboard-read";

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const group = await getGroupForViewer(slug, user.id);
  if (!group) notFound();

  const board = await getGroupLeaderboard({
    memberIds: group.members.map((m) => m.userId),
    viewerUserId: user.id,
    limit: 50,
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const inviteUrl = `${appUrl}/g/${group.inviteCode}`;
  const displayPath = `${appUrl.replace(/^https?:\/\//, "")}/g/${group.inviteCode}`;

  return (
    <>
      <TopBar
        title={group.name}
        action={
          group.isAdmin ? (
            <Link
              href={`/groups/${group.slug}/settings`}
              aria-label="Group settings"
              className="-mr-1 grid h-9 w-9 place-items-center rounded-lg text-t2 hover:bg-s2"
            >
              <Cog6ToothIcon className="h-5 w-5" />
            </Link>
          ) : undefined
        }
      />
      <PageContainer className="space-y-6 py-5">
        <header>
          <div className="flex items-center gap-2">
            <h1 className="font-condensed text-3xl font-extrabold uppercase tracking-tight">
              {group.name}
            </h1>
            {group.isAdmin && <Badge variant="accent">Admin</Badge>}
          </div>
          <p className="mt-1 text-sm text-t2">
            {group.memberCount}{" "}
            {group.memberCount === 1 ? "member" : "members"}
            {!group.isPublic && " · Private"}
          </p>
          {group.description && (
            <p className="mt-2 text-sm text-t2">{group.description}</p>
          )}
        </header>

        {/* Member actions: share the invite (only members can read the code,
            enforced server-side) and jump straight to predicting. */}
        {group.isMember && (
          <div className="space-y-2">
            <InviteShareCard
              groupName={group.name}
              inviteUrl={inviteUrl}
              displayPath={displayPath}
            />
            <Link
              href="/predict"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 font-bold text-bg shadow-glow-green transition-transform active:scale-98 hover:bg-accent-strong"
            >
              {/* <PlayIcon className="h-5 w-5" /> */}
              Predict now
            </Link>
          </div>
        )}

        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-t3">
            Ranking
          </h2>
          <LeaderboardView
            initialRows={board.rows}
            initialViewer={board.viewer}
            totalCount={board.totalCount}
            endpoint={`/api/groups/${group.slug}/leaderboard`}
          />
        </section>

        {!group.isMember ? (
          <JoinGroupButton
            code={group.inviteCode}
            isAuthed
            loginHref="/login"
          />
        ) : (
          !group.isAdmin && (
            <LeaveGroupButton slug={group.slug} groupName={group.name} />
          )
        )}
      </PageContainer>
    </>
  );
}
