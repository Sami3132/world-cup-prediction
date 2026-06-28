"use client";

import { useState } from "react";
import { StandingsView } from "./standings-view";
import { BracketView } from "./bracket-view";
import type { GroupStanding } from "@/lib/standings";
import type { Bracket } from "@/lib/bracket";

type View = "bracket" | "groups";

const TABS: { key: View; label: string }[] = [
  { key: "bracket", label: "Bracket" },
  { key: "groups", label: "Groups" },
];

/** Tables page shell: switches between group standings and the knockout bracket. */
export function TableTabs({
  groups,
  bracket,
}: {
  groups: GroupStanding[];
  bracket: Bracket;
}) {
  const [view, setView] = useState<View>("bracket");

  return (
    <>
      {/* Segmented Groups | Bracket control, sticky under the top bar. */}
      <div className="sticky top-[52px] z-30 -mx-4 bg-bg/80 px-4 py-2.5 backdrop-blur-md">
        <div className="inline-flex gap-1 rounded-full border border-border-s bg-s2 p-1">
          {TABS.map((t) => {
            const active = view === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setView(t.key)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-accent-dim text-accent"
                    : "text-t2 hover:text-text"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {view === "groups" ? (
        <StandingsView groups={groups} />
      ) : (
        <BracketView bracket={bracket} />
      )}
    </>
  );
}
