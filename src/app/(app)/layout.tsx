import { redirect } from "next/navigation";
import { BottomNav } from "@/components/layout/bottom-nav";
import { KnockoutAnnouncement } from "@/components/announcements/knockout-announcement";
import { getAuthUser, getCurrentUser } from "@/lib/auth";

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

  return (
    <div className="min-h-dvh pb-[calc(56px+env(safe-area-inset-bottom))]">
      {children}
      <KnockoutAnnouncement />
      <BottomNav />
    </div>
  );
}
