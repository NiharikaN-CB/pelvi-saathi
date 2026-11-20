import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, CircleHelp } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { Button } from "@/components/ui/button";
import { DraftChip } from "@/components/layout/Banners";
import { InfoNote } from "@/components/visit/SafetyNotes";
import { VisitStep, guardVisitStep } from "@/components/visit/VisitStep";
import { finishVisit } from "@/components/visit/finishVisit";
import { screening } from "@/content";
import { ROUTING_TABLE } from "@/content/routingTable";
import type { DraftRecord } from "@/db";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";
import { matchNextStep } from "@/logic/routing";

export const Route = createFileRoute("/visit/assess")({
  beforeLoad: () => guardVisitStep("assess"),
  component: () => <VisitStep step="assess">{(draft) => <Assess draft={draft} />}</VisitStep>,
});

/** "Seek assessment" guidance — end of that path (SPEC §6.6). */
function Assess({ draft }: { draft: DraftRecord }) {
  const { t } = useT();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const { guidanceKey } = matchNextStep(
    draft.data.answers,
    { signs: draft.data.warningSigns, none: draft.data.warningNone },
    ROUTING_TABLE,
  );

  const finish = async () => {
    setBusy(true);
    try {
      const saved = await finishVisit(draft, "assess");
      await navigate({ to: "/visit/done", state: { visitId: saved.id, visitOutcome: "assess" } });
    } catch {
      toast.error(t("visit.saveFailed"));
      setBusy(false);
    }
  };

  return (
    <Page width="flow">
      <PageHeader eyebrow={t("visit.assess.eyebrow")} title={t("pages.visitAssess")} />
      <article className="rounded-card border-2 border-teal bg-blush p-4 text-teal md:p-6">
        <p className="flex items-start gap-3 text-lead font-bold">
          <CircleHelp className="mt-1 size-7 shrink-0" aria-hidden="true" strokeWidth={1.75} />
          <span>{guidanceKey && <T k={guidanceKey} />}</span>
        </p>
        <DraftChip className="mt-4" />
      </article>
      <InfoNote className="mt-4">
        <T k={screening.noteKey} />
      </InfoNote>
      <Button
        size="lg"
        className="mt-6 w-full md:w-auto"
        disabled={busy}
        onClick={() => void finish()}
      >
        <CheckCircle2 aria-hidden="true" />
        {t("visit.finish")}
      </Button>
    </Page>
  );
}
