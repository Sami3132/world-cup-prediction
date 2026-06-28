"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  InformationCircleIcon,
  XMarkIcon,
  ClockIcon,
  BoltIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

// Bump the version suffix to re-announce something new to everyone later.
const STORAGE_KEY = "wc-r32-intro-seen-v1";

type IconType = React.ComponentType<{ className?: string }>;

const ITEMS: { icon: IconType; title: string; body: string }[] = [
  // {
  //   icon: ClockIcon,
  //   title: "Extra time, then penalties",
  //   body: "A level game plays 120 minutes, then a penalty shootout decides who goes through",
  // },
  // {
  //   icon: BoltIcon,
  //   title: "Penalty winner bonus",
  //   body: "Predict a Draw, then optionally call who wins the penalty shootout for extra points. Totally optional",
  // },
  // {
  //   icon: ExclamationTriangleIcon,
  //   title: "Worth knowing",
  //   body: "A team-win pick scores nothing if they only win on penalties — predict the Draw to cover that",
  // },
];

/**
 * Round-of-32 "new stage" announcement. Auto-opens once per device (gated on
 * localStorage), and never again after the player closes it. A floating info
 * button above the bottom nav reopens it anytime.
 */
export function KnockoutAnnouncement() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  // Auto-open on first visit only. Runs once on mount (the app shell stays
  // mounted across client navigations, so it won't re-trigger on every page).
  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) setOpen(true);
    } catch {
      // localStorage unavailable (private mode etc.) — just don't auto-open.
    }
  }, []);

  // Any close path marks it read, so it won't auto-appear again.
  function close() {
    setOpen(false);
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignore
    }
  }

  return (
    <>
      {/* Reopen button — lower right of the content column, above the bottom nav.
          Wrapper is full-width + centered so on desktop the FAB hugs the phone
          column's right edge (not the far screen edge); inline padding keeps the
          calc() valid (Tailwind arbitrary calc can drop the spaces CSS needs). */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-content justify-end px-4"
        style={{ paddingBottom: "calc(56px + env(safe-area-inset-bottom) + 1rem)" }}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="What's new: Round of 32"
          className="pointer-events-auto grid h-12 w-12 place-items-center rounded-full bg-accent text-bg shadow-glow-green transition-transform hover:bg-accent-strong active:scale-95"
        >
          <InformationCircleIcon className="h-6 w-6" />
        </button>
      </div>

      <Modal
        open={open}
        onClose={close}
        ariaLabel="Round of 32 — what's new"
        className="shadow-glow-green"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold uppercase tracking-widest text-accent">
              New stage
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="grid h-8 w-8 place-items-center rounded-full text-t2 transition-colors hover:bg-s2 hover:text-text"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          <h2 className="mt-3 font-condensed text-4xl font-extrabold uppercase leading-none tracking-tight text-text">
            Round of 32
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-t2">
            Welcomeeee to the next stage of the world cup tournament, <b>Round of 32</b>. From now on unlike the group stage, the upcoming games are not limited to <b>90 minutes</b> but have a chance of proceeding to <b>120th minute (Extra Time)</b> or <b>Penalty</b>. It's a do or die situation as it's a knockout stage and I'm personally excited for this as it adds more way of predicting games. For this round every prediction is worth more compared to the previous ones. Quick score now gets you <b className="text-accent">6 points</b>, Exact score - <b className="text-accent">15 points</b> and right outcome - <b className="text-accent">4 points</b>. And adding spice to the game, for those who predict draw, they have an option to predict the penalty shootout for a bonus point of <b className="text-accent">5 points</b>🔥. This will absolutely mess up the leaderboard and we're here for it. Those who are at the bottom of the leaderboard or new to the game, do not give up as there is still enough points to catchup. Points keep multiplying as the stage advances.
          </p>

          <ul className="mt-4 space-y-2.5">
            {ITEMS.map(({ icon: Icon, title, body }) => (
              <li
                key={title}
                className="flex gap-3 rounded-2xl border border-border bg-surface p-3"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-dim text-accent">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  {/* <p className="text-sm font-semibold text-text">{title}</p> */}
                  <p className="mt-0.5 text-sm leading-relaxed text-t2">{body}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-4 rounded-xl bg-s2 px-3 py-2 text-sm leading-relaxed text-t2">
            And don't forget to select tournament awards as there is a pool of points that are going to be added to your total at the end of the world cup. Use the button below to choose your tournament winner right now. 
          </p>

          <Button
            fullWidth
            className="mt-5"
            onClick={() => {
              close();
              router.push("/predict/awards");
            }}
          >
            Choose tournament awards
          </Button>
           <p className="mt-6 text-md italic text-t2">
            Word from the developer -{" "}
            <a
              href="https://t.me/samiguish"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold not-italic text-accent underline-offset-2 hover:underline"
            >
              @Samiguish
            </a>
          </p>
        </div>
      </Modal>
    </>
  );
}
