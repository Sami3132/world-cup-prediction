"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * A YouTube-style top progress bar for route changes. Next's App Router doesn't
 * expose navigation-start events, so we start the bar on internal link clicks and
 * History API calls, then complete it when the pathname/search actually changes.
 *
 * Self-contained (no nprogress dependency); respects prefers-reduced-motion.
 */
export function TopLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  // Keep timers in a ref so they're always current inside the [] effect.
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const trickle = useRef<ReturnType<typeof setInterval> | null>(null);

  // Stable function refs so the [] effect never captures stale closures.
  const clearTimers = useRef(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (trickle.current) {
      clearInterval(trickle.current);
      trickle.current = null;
    }
  });

  const start = useRef(() => {
    clearTimers.current();
    setVisible(true);
    setProgress(8);
    trickle.current = setInterval(() => {
      setProgress((p) => (p >= 90 ? p : p + (90 - p) * 0.12));
    }, 200);
  });

  const done = useRef(() => {
    clearTimers.current();
    setProgress(100);
    timers.current.push(
      setTimeout(() => {
        setVisible(false);
        timers.current.push(setTimeout(() => setProgress(0), 250));
      }, 200),
    );
  });

  // Complete whenever the resolved route (path or query) changes.
  useEffect(() => {
    done.current();
    return () => clearTimers.current();
  }, [pathname, searchParams]);

  // Start on internal navigations: link clicks + programmatic history changes.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement)?.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      const target = anchor.getAttribute("target");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        (target && target !== "_self") ||
        anchor.hasAttribute("download")
      ) {
        return;
      }

      // Only same-origin navigations to a different URL.
      try {
        const dest = new URL(href, window.location.href);
        if (dest.origin !== window.location.origin) return;
        if (dest.href === window.location.href) return;
      } catch {
        return;
      }
      start.current();
    };

    // Programmatic push navigations go through History API.
    const origPush = history.pushState;
    const origReplace = history.replaceState;
    history.pushState = function (...args) {
      origPush.apply(this, args);
      // Defer so the state update lands outside any active commit phase.
      setTimeout(() => start.current(), 0);
      return undefined as unknown as void;
    };
    history.replaceState = function (...args) {
      return origReplace.apply(this, args);
    };

    // Back/forward: navigation is instant (served from cache). The pathname
    // effect will fire done() immediately, so we just ensure any stuck bar
    // from a prior navigation is cleared.
    const onPopState = () => done.current();

    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPopState);
      history.pushState = origPush;
      history.replaceState = origReplace;
    };
  }, []);

  if (!visible && progress === 0) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[200] h-0.5"
    >
      <div
        className="h-full bg-accent shadow-[0_0_8px_var(--color-accent),0_0_4px_var(--color-accent)] transition-[width,opacity] duration-200 ease-out motion-reduce:transition-none"
        style={{
          width: `${progress}%`,
          opacity: visible ? 1 : 0,
        }}
      />
    </div>
  );
}
