import { CalendarDays } from "lucide-react";
import { DraftChip } from "@/components/layout/Banners";
import { plan } from "@/content";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";

/** Plan values for interpolation into plan text. */
export const PLAN_VALUES = {
  count: plan.items.contractionsPerSession,
  perDay: plan.items.sessionsPerDay,
  weeks: plan.items.durationWeeks,
  percent: Math.round(plan.items.completionThreshold * 100),
};

/**
 * The 12-week plan explanation (SPEC §6.9, FR-PLAN-01): 8 contractions,
 * 3 times a day, for 12 weeks, "Dose subject to clinical sign-off".
 * No personalisation of the dose.
 */
export function PlanSummary() {
  const { t } = useT();
  return (
    <section
      className="rounded-card bg-leaf p-4 text-leaf-ink md:p-6"
      aria-labelledby="plan-summary"
    >
      <h2 id="plan-summary" className="flex items-start gap-3 text-h3 text-leaf-ink">
        <CalendarDays className="mt-1 size-7 shrink-0" aria-hidden="true" strokeWidth={1.75} />
        {t(plan.items.summaryKey, PLAN_VALUES)}
      </h2>
      <p className="mt-3 inline-flex rounded-full border-2 border-leaf-ink px-3 py-1 text-small font-bold">
        {t(plan.items.signOffKey)}
      </p>
      <p className="mt-3 text-body">
        <T k={plan.items.sameForEveryoneKey} />
      </p>
      <DraftChip className="mt-3" />
    </section>
  );
}
