import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { Button } from "@/components/ui/button";
import { ReadAloudButton } from "@/components/visit/ReadAloudButton";
import { FieldError, RedFlagNote } from "@/components/visit/SafetyNotes";
import { VisitStep, guardVisitStep } from "@/components/visit/VisitStep";
import { WarningSignChecklist } from "@/components/visit/WarningSignChecklist";
import { warningSigns } from "@/content";
import { updateDraft, type DraftRecord } from "@/db";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";
import { warningStepAnswered, type WarningState } from "@/logic/routing";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/visit/warning-signs")({
  beforeLoad: () => guardVisitStep("warning-signs"),
  component: () => (
    <VisitStep step="warning-signs">{(draft) => <WarningSigns draft={draft} />}</VisitStep>
  ),
});

/**
 * Visit step 3: warning-sign checklist (SPEC §6.4, FR-VIS-04). A blank
 * checklist is never treated as "none": the worker must tick signs or "None".
 */
function WarningSigns({ draft }: { draft: DraftRecord }) {
  const { t } = useT();
  const navigate = useNavigate();
  const [tried, setTried] = useState(false);
  const value: WarningState = { signs: draft.data.warningSigns, none: draft.data.warningNone };
  const answered = warningStepAnswered(value);

  const onChange = (next: WarningState) =>
    void updateDraft(draft.id, { data: { warningSigns: [...next.signs], warningNone: next.none } });

  const onContinue = () => {
    if (!answered) {
      setTried(true);
      return;
    }
    void navigate({ to: "/visit/next-step" });
  };

  return (
    <Page width="flow">
      <PageHeader eyebrow={t("visit.warning.eyebrow")} title={t("pages.visitWarningSigns")} />
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <p className="max-w-[56ch] text-lead font-bold">
          <T k={warningSigns.instructionKey} />
        </p>
        <ReadAloudButton text={t(warningSigns.instructionKey)} />
      </div>

      <div
        className={cn(
          "rounded-card",
          tried && !answered && "outline-2 outline-offset-4 outline-rust",
        )}
      >
        <WarningSignChecklist value={value} onChange={onChange} />
      </div>
      <div aria-live="assertive">
        {tried && !answered && <FieldError>{t("visit.warning.choose")}</FieldError>}
      </div>

      <RedFlagNote className="mt-6" />

      <Button
        size="lg"
        className={cn("mt-6 w-full md:w-auto", !answered && "opacity-60")}
        aria-disabled={!answered}
        onClick={onContinue}
      >
        {t("visit.warning.continue")}
        <ArrowRight aria-hidden="true" />
      </Button>
    </Page>
  );
}
