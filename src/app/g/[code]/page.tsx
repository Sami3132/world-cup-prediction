import Link from "next/link";
import { UsersIcon } from "@heroicons/react/24/outline";
import { JoinGroupButton } from "@/components/groups/join-group-button";
import { getCurrentUser } from "@/lib/auth";
import { getGroupByInviteCode } from "@/lib/groups";

/**
 * Public invite landing. Reached via the shareable link `…/g/[code]`.
 * No auth required to view; joining sends signed-out visitors through /login first.
 */
export default async function InviteLandingPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const [group, user] = await Promise.all([
    getGroupByInviteCode(code),
    getCurrentUser(),
  ]);

  if (!group) {
    return (
      <Shell>
        <div className="text-center">
          <h1 className="font-condensed text-3xl font-extrabold uppercase tracking-tight">
            Invite not found
          </h1>
          <p className="mt-2 text-sm text-t2">
            This invite link is invalid or has expired.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block text-sm font-medium text-accent hover:underline"
          >
            Go to WC Predictor
          </Link>
        </div>
      </Shell>
    );
  }

  const loginHref = `/login?redirect=${encodeURIComponent(`/g/${code}`)}`;

  return (
    <Shell>
      <div className="w-full text-center">
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-accent-dim shadow-glow-green">
          <UsersIcon className="h-7 w-7 text-accent" />
        </div>
        <p className="text-sm font-medium uppercase tracking-widest text-t3">
          You&apos;ve been invited to
        </p>
        <h1 className="mt-2 font-condensed text-4xl font-extrabold uppercase tracking-tight">
          {group.name}
        </h1>
        <p className="mt-1.5 text-sm text-t2">
          {group.memberCount} {group.memberCount === 1 ? "member" : "members"}
        </p>
        {group.description && (
          <p className="mx-auto mt-3 max-w-xs text-sm text-t2">
            {group.description}
          </p>
        )}

        <div className="mt-8">
          <JoinGroupButton code={code} isAuthed={!!user} loginHref={loginHref} />
        </div>

        {!user && (
          <p className="mt-4 text-xs text-t3">
            No account yet? Signing in creates one — it&apos;s free.
          </p>
        )}
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-content flex-col justify-center px-5 pb-10 pt-safe">
      {children}
    </main>
  );
}
