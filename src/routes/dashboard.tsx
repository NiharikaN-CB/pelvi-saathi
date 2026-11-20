import { useId, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, FlaskConical, Info } from "lucide-react";
import { LineArtFace } from "@/components/art/LineArtFace";
import { DraftChip } from "@/components/layout/Banners";
import { Page, PageHeader } from "@/components/layout/Page";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { ChoicePills } from "@/components/visit/Choices";
import { metrics } from "@/content";
import { DEMO_DASHBOARD_FIGURES, type DemoMetricId } from "@/content/demoData";
import { PLAN_CONFIG } from "@/content/tables";
import { PLAN_VALUES } from "@/components/education/PlanSummary";
import { db, getSetting, setSetting } from "@/db";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";
import { todayLocal } from "@/lib/dates";
import { DEMO_MODE_ENABLED } from "@/lib/version";
import { cn } from "@/lib/utils";
import { computeRealMetrics, type MetricRange, type RealMetrics } from "@/logic/metrics";
import type { WeekSource } from "@/logic/plan";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
});

type MetricItem = (typeof metrics.items)[number];
const COUNT_METRICS = metrics.items.filter((m) => m.id !== "adherence");
const ADHERENCE = metrics.items.find((m) => m.id === "adherence")!;

/**
 * Supervisor dashboard (SPEC §6.13, FR-DASH-01 to -03). Section A shows the
 * fixed fictional demo figures, only when enabled, in its own striped
 * container. Section B is calculated live from this device only. The two are
 * never combined.
 */
function DashboardPage() {
  const { t } = useT();
  const demoOn = useLiveQuery(() => getSetting("demoDashboardEnabled"), []);
  const showDemo = DEMO_MODE_ENABLED && demoOn === true;

  return (
    <Page>
      <PageHeader
        eyebrow={t("dashboard.eyebrow")}
        title={t("pages.dashboard")}
        lead={t("dashboard.lead")}
      />
      {DEMO_MODE_ENABLED && demoOn !== undefined && <DemoToggle checked={demoOn} />}
      {showDemo && <DemoSection />}
      <RealSection />
      <p className="mt-8 border-t border-hairline pt-4 text-small font-bold text-muted-foreground">
        {t("dashboard.footer")}
      </p>
    </Page>
  );
}

function DemoToggle({ checked }: { checked: boolean }) {
  const { t } = useT();
  const id = useId();
  return (
    <div className="mb-6 flex items-start gap-3 rounded-card border border-hairline bg-card p-4">
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={(v) => void setSetting("demoDashboardEnabled", v)}
        aria-describedby={`${id}-help`}
        className="mt-1 h-7 w-12 shrink-0 data-[state=checked]:bg-forest"
      />
      <div>
        <label htmlFor={id} className="block cursor-pointer text-body font-bold">
          {t("dashboard.demoToggle")}
        </label>
        <p id={`${id}-help`} className="text-small text-muted-foreground">
          {t("dashboard.demoToggleHelp")}
        </p>
      </div>
    </div>
  );
}

/** Section A — fictional figures from demoData.ts; never read from or written to Dexie. */
function DemoSection() {
  const { t } = useT();
  return (
    <section
      aria-labelledby="demo-title"
      className="demo-stripes mb-8 rounded-card border-2 border-dashed border-rose-button p-4 md:p-6"
      data-testid="demo-section"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="demo-title" className="text-h3 text-rose">
          {t("content.demo.sectionTitle")}
        </h2>
        <DemoBadge />
      </div>
      <p className="mt-2 rounded-card bg-cream p-3 text-body font-bold text-ink">
        <T k="content.demo.caption" />
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {COUNT_METRICS.map((m) => (
          <li
            key={m.id}
            className="relative rounded-card bg-leaf p-4 text-leaf-ink"
            data-testid={`demo-${m.id}`}
          >
            <DemoBadge className="mb-2" />
            <p
              className="font-display text-[2.8rem] leading-none"
              style={{ fontFamily: '"EB Garamond", Georgia, serif' }}
            >
              {DEMO_DASHBOARD_FIGURES[m.id as DemoMetricId]}
            </p>
            <p className="mt-2 text-body font-bold">{t(m.labelKey, PLAN_VALUES)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DemoBadge({ className }: { className?: string }) {
  const { t } = useT();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-rose-button px-2.5 py-0.5 text-caption font-bold tracking-wide text-white",
        className,
      )}
    >
      <FlaskConical className="size-3.5" aria-hidden="true" />
      {t("content.demo.badge")}
    </span>
  );
}

/** Section B — real entries on this device, calculated live from Dexie. */
function RealSection() {
  const { t } = useT();
  const rangeId = useId();
  const [range, setRange] = useState<MetricRange>("all");
  const today = todayLocal();
  const data = useLiveQuery(async () => {
    const d = db();
    const [visits, participants, checkins, ticks] = await Promise.all([
      d.visits.toArray(),
      d.participants.toArray(),
      d.checkins.toArray(),
      d.trackerTicks.toArray(),
    ]);
    return { visits, participants, checkins, ticks };
  }, []);
  const result: RealMetrics | null = data
    ? computeRealMetrics(data, { today, range }, PLAN_CONFIG)
    : null;

  return (
    <section aria-labelledby="real-title" data-testid="real-section">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="real-title" className="text-h3 text-rose">
          {t("dashboard.realTitle")}
        </h2>
        <DraftChip />
      </div>

      {result && !result.hasRealEntries ? (
        <div
          className="mt-4 flex flex-col items-center gap-3 rounded-card border border-dashed border-teal bg-card p-6 text-center"
          data-testid="empty-state"
        >
          <LineArtFace className="h-32 w-28" />
          <p className="text-lead font-bold">{t("dashboard.empty")}</p>
          <Button asChild>
            <Link to="/visit/start">
              {t("home.startVisit")}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      ) : (
        <div className="mt-3">
          <p id={rangeId} className="text-small font-bold">
            {t("dashboard.rangeLabel")}
          </p>
          <ChoicePills
            className="mt-1 [&>button]:min-h-12 [&>button]:min-w-0 [&>button]:px-4 [&>button]:text-body"
            value={range}
            onChange={setRange}
            labelledBy={rangeId}
            options={(["7d", "30d", "all"] as const).map((r) => ({
              value: r,
              label: t(`dashboard.ranges.${r}`),
            }))}
          />
        </div>
      )}

      <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {COUNT_METRICS.map((m) => (
          <MetricTile
            key={m.id}
            metric={m}
            value={
              result
                ? String(
                    result[
                      m.id as keyof Omit<
                        RealMetrics,
                        "adherence" | "weeksBySource" | "hasRealEntries"
                      >
                    ],
                  )
                : "–"
            }
          />
        ))}
        <MetricTile
          metric={ADHERENCE}
          wide
          value={result ? `${Math.round(result.adherence.ratio * 100)}%` : "–"}
          detail={
            result
              ? t("dashboard.sessions", {
                  done: result.adherence.ticked,
                  total: result.adherence.expected,
                })
              : undefined
          }
        />
      </ul>

      {result?.hasRealEntries && <SourceBreakdown weeks={result.weeksBySource} />}
    </section>
  );
}

function MetricTile({
  metric,
  value,
  detail,
  wide = false,
}: {
  metric: MetricItem;
  value: string;
  detail?: string | undefined;
  wide?: boolean;
}) {
  const { t } = useT();
  const label = t(metric.labelKey);
  return (
    <li
      className={cn(
        "flex flex-col rounded-card bg-leaf p-4 text-leaf-ink",
        wide && "col-span-2 lg:col-span-4",
      )}
      data-testid={`real-${metric.id}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p
          className="font-display text-[2.8rem] leading-none"
          style={{ fontFamily: '"EB Garamond", Georgia, serif' }}
          data-testid={`real-${metric.id}-value`}
        >
          {value}
        </p>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="-me-2 -mt-2 text-leaf-ink hover:bg-cream/50"
              aria-label={t("dashboard.info", { metric: label })}
            >
              <Info aria-hidden="true" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 max-w-[calc(100vw-32px)] rounded-card border-2 border-teal bg-cream text-ink">
            <p className="text-body font-bold">{label}</p>
            <p className="mt-2 text-small font-bold text-teal">{t("dashboard.definition")}</p>
            <p className="text-small">
              <T k={metric.definitionKey} values={PLAN_VALUES} />
            </p>
            <p className="mt-2 text-small font-bold text-teal">{t("dashboard.caveat")}</p>
            <p className="text-small">
              <T k={metric.caveatKey} />
            </p>
          </PopoverContent>
        </Popover>
      </div>
      <p className="mt-2 text-body font-bold">{label}</p>
      {detail && <p className="text-small">{detail}</p>}
    </li>
  );
}

function SourceBreakdown({ weeks }: { weeks: Record<WeekSource, number> }) {
  const { t } = useT();
  return (
    <section
      aria-labelledby="source-title"
      className="mt-6 rounded-card border border-hairline bg-card p-4"
    >
      <h3 id="source-title" className="text-h4 text-ink">
        {t("dashboard.sourceTitle")}
      </h3>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="source-breakdown">
        {(["paper", "app", "both", "none"] as const).map((s) => (
          <div key={s} className="rounded-card bg-blush p-3 text-teal">
            <dt className="text-small font-bold">{t(`dashboard.source.${s}`)}</dt>
            <dd className="text-h3 font-bold" data-testid={`source-${s}`}>
              {weeks[s]}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
