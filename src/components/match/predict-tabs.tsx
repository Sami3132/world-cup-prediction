import Link from "next/link";

/** Matches | Awards tab bar for the /predict section. */
export function PredictTabs({ active }: { active: "matches" | "awards" }) {
  const tabs = [
    { key: "matches", label: "Matches", href: "/predict" },
    { key: "awards", label: "Awards", href: "/predict/awards" },
  ] as const;

  return (
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-s3 p-1">
      {tabs.map((t) => {
        const isActive = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            className={`rounded-lg py-2 text-center text-sm font-semibold transition-colors ${
              isActive ? "bg-accent text-bg" : "text-t2 hover:text-text"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
