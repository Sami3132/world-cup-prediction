"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion, type Transition } from "framer-motion";
import {
  HomeIcon,
  ViewfinderCircleIcon,
  TableCellsIcon,
  ChartBarIcon,
  UsersIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import {
  HomeIcon as HomeSolid,
  ViewfinderCircleIcon as ViewfinderSolid,
  TableCellsIcon as TableSolid,
  ChartBarIcon as ChartSolid,
  UsersIcon as UsersSolid,
  UserCircleIcon as UserSolid,
} from "@heroicons/react/24/solid";
import { cn } from "@/lib/utils";

type IconType = React.ComponentType<{ className?: string }>;

interface Tab {
  href: string;
  label: string;
  icon: IconType; // outline (inactive)
  active: IconType; // solid (active, sits in the circle)
}

const TABS: Tab[] = [
  { href: "/home", label: "Home", icon: HomeIcon, active: HomeSolid },
  {
    href: "/predict",
    label: "Predict",
    icon: ViewfinderCircleIcon,
    active: ViewfinderSolid,
  },
  { href: "/table", label: "Bracket", icon: TableCellsIcon, active: TableSolid },
  {
    href: "/leaderboard",
    label: "Leaderboard",
    icon: ChartBarIcon,
    active: ChartSolid,
  },
  { href: "/groups", label: "Groups", icon: UsersIcon, active: UsersSolid },
  { href: "/profile", label: "Me", icon: UserCircleIcon, active: UserSolid },
];

/** How far (px) the active icon lifts up into the floating circle. Tweak to taste. */
const LIFT = 14;

/**
 * Premium, spring-based motion shared by the sliding circle and the icon lift,
 * so the circle and the rising icon feel like one floating element.
 */
const SPRING: Transition = {
  type: "spring",
  stiffness: 360,
  damping: 30,
  mass: 0.8,
};

/**
 * Animated bottom navigation with a floating circular indicator.
 *
 * The green circle is a single element that slides horizontally between tabs on
 * route change (Framer shared-layout via `layoutId`), so it travels from any tab
 * to any other — including skipping several — without disappearing/reappearing.
 * The previous active icon sinks back into the bar while the new one rises into
 * the arriving circle. State is driven purely by `usePathname`, and the navbar
 * itself is never recreated on navigation (only the necessary elements animate).
 */
export function BottomNav() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const transition = reduce ? { duration: 0 } : SPRING;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/90 backdrop-blur-md pb-safe">
      <ul className="relative mx-auto flex max-w-content items-stretch">
        {TABS.map((tab) => {
          const isActive =
            pathname === tab.href || pathname.startsWith(`${tab.href}/`);

          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                aria-label={tab.label}
                className="relative flex h-[56px] flex-col items-center justify-center gap-1 outline-none"
              >
                {/* Floating green circle — one element, slides between tabs.
                    Centered with negative margins (NOT translate): Framer's
                    layout animation owns `transform`, so any transform-based
                    centering gets clobbered after the first route change. */}
                {isActive && (
                  <motion.span
                    layoutId="nav-bubble"
                    initial={false}
                    transition={transition}
                    className="pointer-events-none absolute left-1/2 top-0 -ml-[26px] -mt-[18px] h-[52px] w-[52px] rounded-full bg-accent-strong shadow-glow-green ring-4 ring-bg"
                  />
                )}

                {/* Icon — lifts into the circle when active, sinks back when not. */}
                <motion.span
                  initial={false}
                  animate={{ y: isActive ? -LIFT : 0 }}
                  transition={transition}
                  className="relative z-10"
                >
                  <IconSwap tab={tab} isActive={isActive} />
                </motion.span>

                {/* Label — fades out as the icon lifts away. */}
                <motion.span
                  initial={false}
                  animate={{ opacity: isActive ? 0 : 1 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.18 }}
                  className={cn(
                    "text-[10px] font-medium",
                    isActive ? "text-accent" : "text-t2",
                  )}
                >
                  {tab.label}
                </motion.span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Crossfades the outline icon to its solid (white) variant when active. */
function IconSwap({ tab, isActive }: { tab: Tab; isActive: boolean }) {
  const Outline = tab.icon;
  const Solid = tab.active;
  return (
    <span className="relative block h-6 w-6">
      <Outline
        className={cn(
          "absolute inset-0 h-6 w-6 text-t2 transition-opacity duration-200 motion-reduce:transition-none",
          isActive ? "opacity-0" : "opacity-100",
        )}
      />
      <Solid
        className={cn(
          "absolute inset-0 h-6 w-6 text-white transition-opacity duration-200 motion-reduce:transition-none",
          isActive ? "opacity-100" : "opacity-0",
        )}
      />
    </span>
  );
}
