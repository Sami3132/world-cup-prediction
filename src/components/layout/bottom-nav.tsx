"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HomeIcon,
  ViewfinderCircleIcon,
  ChartBarIcon,
  UsersIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import {
  HomeIcon as HomeSolid,
  ViewfinderCircleIcon as ViewfinderSolid,
  ChartBarIcon as ChartSolid,
  UsersIcon as UsersSolid,
  UserCircleIcon as UserSolid,
} from "@heroicons/react/24/solid";
import { cn } from "@/lib/utils";

type IconType = React.ComponentType<{ className?: string }>;

const TABS: {
  href: string;
  label: string;
  icon: IconType;
  active: IconType;
}[] = [
  { href: "/home", label: "Home", icon: HomeIcon, active: HomeSolid },
  {
    href: "/predict",
    label: "Predict",
    icon: ViewfinderCircleIcon,
    active: ViewfinderSolid,
  },
  {
    href: "/leaderboard",
    label: "Boards",
    icon: ChartBarIcon,
    active: ChartSolid,
  },
  { href: "/groups", label: "Groups", icon: UsersIcon, active: UsersSolid },
  { href: "/profile", label: "Me", icon: UserCircleIcon, active: UserSolid },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/90 backdrop-blur-md pb-safe">
      <ul className="mx-auto flex max-w-content items-stretch">
        {TABS.map((tab) => {
          const isActive =
            pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = isActive ? tab.active : tab.icon;
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex h-[56px] flex-col items-center justify-center gap-1 transition-colors",
                  isActive ? "text-accent" : "text-t2 hover:text-text",
                )}
              >
                <Icon className="h-6 w-6" />
                <span className="text-[10px] font-medium">{tab.label}</span>
                <span
                  className={cn(
                    "absolute bottom-1.5 h-1 w-1 rounded-full",
                    isActive ? "bg-accent" : "bg-transparent",
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
