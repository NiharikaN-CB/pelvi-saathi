import { Moon, Sun, Sunrise, type LucideIcon } from "lucide-react";
import { plan, warningSigns } from "@/content";
import { useT } from "@/i18n";
import { parseLocalDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { PLAN_VALUES } from "./PlanSummary";

const SESSION_ICONS: Record<string, LucideIcon> = { sunrise: Sunrise, sun: Sun, moon: Moon };

/**
 * Printable paper tracker (SPEC §6.9): 12 weeks × 7 days, 3 tick boxes a day,
 * the participant code and start date, and the red-flag footer. No name field.
 * Hidden on screen unless `preview` is set.
 */
export function PaperTracker({
  code,
  startDate,
  preview = false,
}: {
  code: string;
  startDate: string;
  preview?: boolean;
}) {
  const { t, lng } = useT();
  const weeks = Array.from({ length: plan.items.durationWeeks }, (_, i) => i + 1);
  const days = Array.from({ length: 7 }, (_, i) => i + 1);
  const date = new Intl.DateTimeFormat(lng, { dateStyle: "long" }).format(
    parseLocalDate(startDate),
  );
  const sessions = plan.items.sessions;

  return (
    <section
      className={cn(
        "print-tracker bg-white text-black",
        preview ? "overflow-x-auto rounded-card border p-4" : "print-only",
      )}
      data-testid="paper-tracker"
    >
      <header className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-black pb-2">
        <div>
          <h2 className="text-[18pt] font-bold" style={{ fontFamily: "inherit" }}>
            PelviSaathi · {t("plan.tracker.title")}
          </h2>
          <p className="text-[11pt]">{t(plan.items.summaryKey, PLAN_VALUES)}</p>
        </div>
        <div className="text-end text-[12pt] font-bold">
          <p lang="en">{t("plan.tracker.codeLine", { code })}</p>
          <p>{t("plan.tracker.startLine", { date })}</p>
        </div>
      </header>
      <p className="mt-1 flex flex-wrap items-center gap-3 text-[10pt]">
        {t("plan.tracker.legend")}
        {sessions.map((s) => {
          const Icon = SESSION_ICONS[s.icon] ?? Sun;
          return (
            <span key={s.id} className="inline-flex items-center gap-1">
              <Icon className="size-4" aria-hidden="true" />
              {t(s.labelKey)}
            </span>
          );
        })}
      </p>
      <table className="mt-2 w-full border-collapse text-[9pt]">
        <thead>
          <tr>
            <th scope="col" className="border border-black px-1 py-0.5 text-start">
              {t("plan.tracker.weekHeader")}
            </th>
            {days.map((d) => (
              <th key={d} scope="col" className="border border-black px-1 py-0.5">
                {t("plan.tracker.dayHeader", { n: d })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w}>
              <th
                scope="row"
                className="whitespace-nowrap border border-black px-1 py-0.5 text-start"
              >
                {t("plan.tracker.week", { n: w })}
              </th>
              {days.map((d) => (
                <td key={d} className="border border-black px-1 py-1">
                  <div className="flex justify-center gap-1">
                    {sessions.map((s) => {
                      const Icon = SESSION_ICONS[s.icon] ?? Sun;
                      return (
                        <span key={s.id} className="flex flex-col items-center">
                          <Icon className="size-2.5" aria-hidden="true" />
                          <span className="block size-3.5 border border-black" aria-hidden="true" />
                        </span>
                      );
                    })}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[10pt]">{t("plan.tracker.encourage")}</p>
      <p className="mt-1 border-2 border-black p-1.5 text-[11pt] font-bold">
        {t(warningSigns.redFlagKey)}
      </p>
    </section>
  );
}
