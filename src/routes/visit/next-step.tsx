import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Check, CircleHelp, Compass, Minus, X } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { Button } from "@/components/ui/button";
import { InfoNote } from "@/components/visit/SafetyNotes";
import { VisitStep, guardVisitStep } from "@/components/visit/VisitStep";
import { screening, warningSigns } from "@/content";
import { OUTCOME_CONTENT, ROUTING_TABLE } from "@/content/routingTable";
import type { DraftRecord, Outcome, YesNo } from "@/db";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";
import { matchNextStep } from "@/logic/routing";
import type { VisitPath } from "@/logic/visitGuard";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/visit/next-step")({
  beforeLoad: () => guardVisitStep("next-step"),
  component: () => <VisitStep step="next-step">{(draft) => <NextStep draft={draft} />}</VisitStep>,
});

/**
 * Visit step 4: recap and exactly one outcome card (SPEC §6.5, FR-VIS-05).
 * The outcome comes from routing.json via matchNextStep(); no condition is named.
 */
function NextStep({ draft }: { draft: DraftRecord }) {
  const { t } = useT();
  const { answers, warningSigns: signs, warningNone } = draft.data;
  const decision = matchNextStep(answers, { signs, none: warningNone }, ROUTING_TABLE);

  return (
    <Page width="flow">
      <PageHeader eyebrow={t("visit.nextStep.eyebrow")} title={t("pages.visitNextStep")} />

      <section
        aria-labelledby="recap"
        className="rounded-card border border-hairline bg-card p-4 shadow-soft"
      >
        <h2 id="recap" className="text-h4 text-ink">
          {t("visit.nextStep.recapTitle")}
        </h2>
        <ol className="mt-3 grid gap-3">
          {screening.items.map((q, i) => (
            <li
              key={q.id}
              className="flex items-start justify-between gap-3 border-b border-hairline pb-3 last:border-0"
            >
              <span className="text-body">
                <span className="font-bold">{i + 1}. </span>
                <T k={q.textKey} />
              </span>
              <AnswerChip value={answers[q.id as "q1" | "q2" | "q3"]} />
            </li>
          ))}
        </ol>
        <h3 className="mt-4 text-body font-bold">{t("visit.nextStep.warningTitle")}</h3>
        {signs.length === 0 ? (
          <p className="mt-1 flex items-center gap-2 text-body">
            <Check className="size-5 text-forest" aria-hidden="true" />
            {t(warningSigns.noneKey)}
          </p>
        ) : (
          <ul className="mt-1 grid gap-1">
            {signs.map((id) => {
              const sign = warningSigns.items.find((s) => s.id === id);
              return (
                <li key={id} className="flex items-center gap-2 text-body font-bold">
                  <AlertTriangle className="size-5 text-rust" aria-hidden="true" />
                  {sign ? t(sign.labelKey) : id}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <InfoNote className="mt-4">
        <T k={screening.noteKey} />
      </InfoNote>

      <h2 className="mt-8 text-h3 text-rose">{t("visit.nextStep.outcomeTitle")}</h2>
      <OutcomeCard outcome={decision.outcome} />
    </Page>
  );
}

function AnswerChip({ value }: { value: YesNo | null }) {
  const { t } = useT();
  const label =
    value === "yes" ? t("common.yes") : value === "no" ? t("common.no") : t("common.notAnswered");
  const Icon = value === "yes" ? Check : value === "no" ? X : Minus;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-small font-bold",
        value === null ? "border-rust bg-card text-ink" : "border-teal bg-cream text-teal",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </span>
  );
}

const OUTCOME_STYLE: Record<
  Outcome,
  { card: string; icon: typeof AlertTriangle; iconClass: string }
> = {
  refer: { card: "border-2 border-rust bg-card", icon: AlertTriangle, iconClass: "text-rust" },
  proceed: { card: "bg-leaf text-leaf-ink", icon: Compass, iconClass: "text-leaf-ink" },
  assess: {
    card: "border-2 border-teal bg-blush text-teal",
    icon: CircleHelp,
    iconClass: "text-teal",
  },
};

/** Exactly one outcome card, with that outcome's single action. */
function OutcomeCard({ outcome }: { outcome: Outcome }) {
  const { t } = useT();
  const content = OUTCOME_CONTENT[outcome];
  const style = OUTCOME_STYLE[outcome];
  const Icon = style.icon;
  return (
    <article
      className={cn("mt-3 rounded-card p-4 md:p-6", style.card)}
      data-testid="outcome-card"
      data-outcome={outcome}
    >
      <h3 className="flex items-center gap-3 text-h3">
        <Icon
          className={cn("size-8 shrink-0", style.iconClass)}
          aria-hidden="true"
          strokeWidth={1.75}
        />
        <span
          className={
            outcome === "proceed"
              ? "text-leaf-ink"
              : outcome === "assess"
                ? "text-teal"
                : "text-ink"
          }
        >
          {t(content.titleKey)}
        </span>
      </h3>
      <p className="mt-3 text-lead">
        <T k={content.bodyKey} />
      </p>
      <Button
        asChild
        size="lg"
        variant={outcome === "proceed" ? "secondary" : "default"}
        className="mt-5 w-full md:w-auto"
      >
        <Link to={content.to as VisitPath}>
          {t(content.actionKey)}
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </article>
  );
}
