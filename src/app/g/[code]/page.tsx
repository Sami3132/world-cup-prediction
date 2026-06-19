import Link from "next/link";
import type { Metadata } from "next";
import { UsersIcon } from "@heroicons/react/24/outline";
import { JoinGroupButton } from "@/components/groups/join-group-button";
import { InviteExplainer } from "@/components/groups/invite-explainer";
import { DevCredit } from "@/components/ui/dev-credit";
import { getCurrentUser } from "@/lib/auth";
import { getGroupByInviteCode } from "@/lib/groups";

/**
 * Public invite landing. Reached via the shareable link `…/g/[code]`.
 * No auth required to view; joining sends signed-out visitors through /login first.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const group = await getGroupByInviteCode(code);

  if (!group) {
    return {
      title: "Invite not found | WC Predictor",
      description: "This WC Predictor invite link is invalid or has expired.",
    };
  }

  const summary = group.description
    ? `${group.description} Join ${group.name} on WC Predictor and compete on every World Cup match.`
    : `Join ${group.name} on WC Predictor and compete on every World Cup match.`;

  return {
    title: `Join ${group.name} | WC Predictor`,
    description: summary,
    openGraph: {
      title: `Join ${group.name} on WC Predictor`,
      description: summary,
      type: "website",
      images: ["/FIFA_World_Cup_2026_open_graph.png.webp"],
    },
    twitter: {
      card: "summary_large_image",
      title: `Join ${group.name} on WC Predictor`,
      description: summary,
      images: ["/FIFA_World_Cup_2026_open_graph.png.webp"],
    },
  };
}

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
    <main className="mx-auto flex min-h-dvh max-w-content flex-col px-5 pb-14 pt-safe">
      {/* Hero + primary join */}
      <div className="w-full pt-14 text-center">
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
            No account yet? Signing in creates one
          </p>
        )}
      </div>

      {/* What is this — for first-time visitors */}
      <InviteExplainer />

      {/* Secondary join so they don't have to scroll back up */}
      <div className="mt-10">
        <JoinGroupButton code={code} isAuthed={!!user} loginHref={loginHref} />
        {/* <p className="mt-3 text-center text-xs text-t3">
          Joining {group.name} · free, no app to download.
        </p> */}
      </div>

      <DevCredit className="mt-10" />
    </main>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-content flex-col justify-center px-5 pb-10 pt-safe">
      {children}
    </main>
  );
}
