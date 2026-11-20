import { useState } from "react";
import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { ContentDraftBanner } from "@/components/layout/Banners";
import { Page, PageHeader } from "@/components/layout/Page";
import { PlanSummary } from "@/components/education/PlanSummary";
import { ParticipantPicker } from "@/components/plan/ParticipantPicker";
import { TrackerView } from "@/components/plan/TrackerView";
import { Button } from "@/components/ui/button";
import { RedFlagNote } from "@/components/visit/SafetyNotes";
import { db } from "@/db";
import { useT } from "@/i18n";

export const Route = createFileRoute("/plan")({
  component: PlanPage,
});

/**
 * 12-week plan overview and per-participant tracker (SPEC §6.11). The chosen
 * code travels in router state, never in the URL (SPEC §10).
 */
function PlanPage() {
  const { t } = useT();
  const initial = useRouterState({ select: (s) => s.location.state.participantCode ?? null });
  const [code, setCode] = useState<string | null>(initial);
  const participant = useLiveQuery(
    async () => (code ? ((await db().participants.get(code)) ?? null) : null),
    [code],
  );

  return (
    <Page width="flow">
      <ContentDraftBanner className="mb-4" />
      <PageHeader eyebrow={t("plan.eyebrow")} title={t("pages.plan")} lead={t("tracker.lead")} />
      <PlanSummary />
      <RedFlagNote className="mt-4" />

      <div className="mt-8">
        {participant ? (
          <>
            <Button variant="ghost" className="mb-3" onClick={() => setCode(null)}>
              <ArrowLeft aria-hidden="true" />
              {t("participants.change")}
            </Button>
            <TrackerView participant={participant} />
            <Button asChild size="lg" className="mt-6 w-full md:w-auto">
              <Link to="/check-in" state={{ participantCode: participant.code }}>
                <ClipboardCheck aria-hidden="true" />
                {t("tracker.startCheckin")}
              </Link>
            </Button>
          </>
        ) : (
          <ParticipantPicker onSelect={(p) => setCode(p.code)} />
        )}
      </div>
    </Page>
  );
}
