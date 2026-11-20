import { useEffect, useId, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, PencilOff, Printer } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { PaperTracker } from "@/components/education/PaperTracker";
import { PlanSummary } from "@/components/education/PlanSummary";
import { Button } from "@/components/ui/button";
import { FieldError, RedFlagNote } from "@/components/visit/SafetyNotes";
import { VisitStep, guardVisitStep } from "@/components/visit/VisitStep";
import { finishVisit } from "@/components/visit/finishVisit";
import { ensureDraftPlan, updateDraft, type DraftRecord } from "@/db";
import { useT } from "@/i18n";
import { isLocalDateString, todayLocal } from "@/lib/dates";

/**
 * Visit step 7: issue the 12-week plan (SPEC §6.9, FR-PLAN-01/-02). Guarded:
 * a visit with any warning sign is redirected to /visit/refer (SPEC §4.4).
 * No free-text field exists here (or anywhere), so no name can be typed in.
 */
export const Route = createFileRoute("/visit/plan")({
  beforeLoad: () => guardVisitStep("plan"),
  component: () => <VisitStep step="plan">{(draft) => <VisitPlan draft={draft} />}</VisitStep>,
});

function VisitPlan({ draft }: { draft: DraftRecord }) {
  const { t } = useT();
  const navigate = useNavigate();
  const dateId = useId();
  const [busy, setBusy] = useState(false);
  const today = todayLocal();
  const code = draft.data.participantCode;
  const startDate = draft.data.planStartDate;
  const dateValid = !!startDate && isLocalDateString(startDate) && startDate <= today;

  useEffect(() => {
    if (!code || !startDate) void ensureDraftPlan(draft.id, today);
  }, [draft.id, code, startDate, today]);

  const finish = async () => {
    if (!code || !startDate || !dateValid) return;
    setBusy(true);
    try {
      const saved = await finishVisit(draft, "proceed", {
        code,
        createdAt: Date.now(),
        planStartDate: startDate,
        status: "active",
        firstVisitId: draft.id,
      });
      await navigate({ to: "/visit/done", state: { visitId: saved.id, visitOutcome: "proceed" } });
    } catch {
      toast.error(t("visit.saveFailed"));
      setBusy(false);
    }
  };

  return (
    <Page width="flow">
      <div className="no-print">
        <PageHeader eyebrow={t("plan.eyebrow")} title={t("pages.visitPlan")} />
        <PlanSummary />

        <section
          aria-labelledby="code-label"
          className="mt-6 rounded-card border-2 border-rose-button bg-card p-4 text-center md:p-6"
        >
          <h2 id="code-label" className="eyebrow text-rose-deep">
            {t("plan.codeLabel")}
          </h2>
          <p
            lang="en"
            className="mt-2 text-[3.4rem] font-semibold leading-none tracking-wider text-rose-deep md:text-[4.5rem]"
            style={{ fontFamily: '"EB Garamond", Georgia, serif' }}
            data-testid="participant-code"
            aria-live="polite"
          >
            {code ?? t("plan.generating")}
          </p>
          <p className="mt-3 flex items-start justify-center gap-2 text-body font-bold text-ink">
            <PencilOff className="mt-0.5 size-5 shrink-0 text-teal" aria-hidden="true" />
            {t("plan.codeInstruction")}
          </p>
        </section>

        <div className="mt-6">
          <label htmlFor={dateId} className="block text-body font-bold">
            {t("plan.startDate")}
          </label>
          <p className="text-small text-muted-foreground">{t("plan.startDateHelp")}</p>
          <input
            id={dateId}
            type="date"
            max={today}
            value={startDate ?? ""}
            onChange={(e) => {
              const value = e.target.value;
              if (isLocalDateString(value))
                void updateDraft(draft.id, { data: { planStartDate: value } });
            }}
            aria-invalid={!dateValid || undefined}
            className="mt-2 min-h-12 rounded-button border-2 border-teal bg-card px-3 text-body"
          />
          {startDate && !dateValid && <FieldError>{t("plan.startDateInvalid")}</FieldError>}
        </div>

        <RedFlagNote className="mt-6" />

        <div className="mt-6 flex flex-col gap-3 md:flex-row">
          <Button
            variant="outline"
            size="lg"
            disabled={!code || !dateValid}
            onClick={() => window.print()}
          >
            <Printer aria-hidden="true" />
            {t("plan.printTracker")}
          </Button>
          <Button size="lg" disabled={busy || !code || !dateValid} onClick={() => void finish()}>
            <CheckCircle2 aria-hidden="true" />
            {t("visit.finish")}
          </Button>
        </div>
      </div>
      {code && startDate && dateValid && <PaperTracker code={code} startDate={startDate} />}
    </Page>
  );
}
