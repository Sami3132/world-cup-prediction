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

  const { picks, locked } = await getAwards();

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
            Make your five award picks. Each saves on its own — they lock when the
            Round of 16 ends.
          </p>
        )}

        <div className="mt-4 space-y-3">
          {AWARD_DEFS.map((def) =>
            def.kind === "country" ? (
              <CountryAwardCard
                key={def.type}
                def={def}
                initialValue={picks[def.type] ?? ""}
                locked={locked}
              />
            ) : (
              <PlayerAwardCard
                key={def.type}
                def={def}
                initialValue={picks[def.type] ?? ""}
                locked={locked}
              />
            ),
          )}
        </div>
      </PageContainer>
    </>
  );
}
