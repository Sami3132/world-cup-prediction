import { redirect } from "next/navigation";
import { LockClosedIcon } from "@heroicons/react/24/outline";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { PredictTabs } from "@/components/match/predict-tabs";
import {
  CountryAwardCard,
  PlayerAwardCard,
} from "@/components/awards/award-cards";
import { getCurrentUser } from "@/lib/auth";
import { getAwards, AWARD_DEFS } from "@/lib/awards";

export default async function AwardsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { picks, currentStage, locked } = await getAwards();

  const stageBlurb =
    currentStage === "group"
      ? "Pick now for full points — award values drop once the knockouts begin."
      : currentStage === "r32"
        ? "We're in the Round of 32 — picks now lock at 75% value. Group-stage callers keep full points."
        : "We're in the Round of 16 — picks now lock at 50% value, the last chance before they close.";

  return (
    <>
      <TopBar title="Predict" />
      <PageContainer className="py-4">
        <PredictTabs active="awards" />

        {locked ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-border-s bg-s2 px-4 py-3 text-sm text-t2">
            <LockClosedIcon className="h-4 w-4 shrink-0" />
            Award predictions are closed.
          </div>
        ) : (
          <p className="mt-4 text-sm text-t2">
            Make your award picks. Each saves on its own — and the earlier you
            call it, the more it&apos;s worth. {stageBlurb}
          </p>
        )}

        <div className="mt-4 space-y-3">
          {AWARD_DEFS.map((def) => {
            const pick = picks[def.type];
            const common = {
              def,
              initialValue: pick?.value ?? "",
              initialStage: pick?.stage ?? null,
              currentStage,
              locked,
              pointsEarned: pick?.pointsEarned ?? null,
              isSettled: pick?.isSettled ?? false,
            };
            return def.kind === "country" ? (
              <CountryAwardCard key={def.type} {...common} />
            ) : (
              <PlayerAwardCard key={def.type} {...common} />
            );
          })}
        </div>
      </PageContainer>
    </>
  );
}
