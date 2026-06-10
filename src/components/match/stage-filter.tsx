"use client";

export type StageFilterKey =
  | "all"
  | "group"
  | "r32"
  | "r16"
  | "qf"
  | "sf"
  | "final";

const CHIPS: { key: StageFilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "group", label: "Groups" },
  { key: "r32", label: "R32" },
  { key: "r16", label: "R16" },
  { key: "qf", label: "QF" },
  { key: "sf", label: "SF" },
  { key: "final", label: "Final" },
];

/** Does a match's stage belong to the given filter chip? ("Final" includes the 3rd-place match.) */
export function matchesStageFilter(key: StageFilterKey, stage: string): boolean {
  if (key === "all") return true;
  if (key === "final") return stage === "final" || stage === "third_place";
  return stage === key;
}

interface StageFilterProps {
  value: StageFilterKey;
  onChange: (key: StageFilterKey) => void;
}

/** Horizontally scrollable stage filter chips (no wrapping). */
export function StageFilter({ value, onChange }: StageFilterProps) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max gap-2">
        {CHIPS.map((chip) => {
          const active = chip.key === value;
          return (
            <button
              key={chip.key}
              onClick={() => onChange(chip.key)}
              aria-pressed={active}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm transition-colors ${
                active
                  ? "border border-accent bg-accent-dim text-accent"
                  : "border border-transparent bg-s2 text-t2 hover:bg-s3"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
