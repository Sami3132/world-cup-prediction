import { redirect } from "next/navigation";
import { BottomNav } from "@/components/layout/bottom-nav";
import { KnockoutAnnouncement } from "@/components/announcements/knockout-announcement";
import { TournamentCelebration } from "@/components/announcements/celebration";
import { getAuthUser, getCurrentUser } from "@/lib/auth";
import { getCelebrationData, getUserCelebrationStats } from "@/lib/celebration";

/**
 * Authenticated app shell. Middleware already redirects unauthenticated users to
 * /login; here we additionally enforce onboarding (a users-profile row must exist).
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authUser = await getAuthUser();
  if (!authUser) redirect("/login");

  const profile = await getCurrentUser();
  if (!profile) redirect("/onboarding");

  // Load celebration data — only fetch user stats when celebration is active
  // and the user joined before it was published (exclude post-tournament signups).
  const celebration = await getCelebrationData();
  const showCelebration =
    celebration.active &&
    celebration.publishedAt != null &&
    new Date(profile.created_at) <= new Date(celebration.publishedAt);

  const userStats = showCelebration
    ? await getUserCelebrationStats(profile.id)
    : null;

  return (
    <div className="min-h-dvh pb-[calc(56px+env(safe-area-inset-bottom))]">
      {children}
      <KnockoutAnnouncement />
      {showCelebration && celebration.winners.length > 0 && (
        <TournamentCelebration
          winners={celebration.winners}
          userStats={userStats}
          publishedAt={celebration.publishedAt!}
          username={profile.username}
        />
      )}
      <BottomNav />
    </div>
  );
}
