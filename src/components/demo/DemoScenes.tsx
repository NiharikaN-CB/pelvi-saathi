/**
 * Read-only scenes for Demo mode (SPEC §6.16). They render real components
 * and run the real pure decision logic on the fictional demo participant, but
 * hold no state outside memory and never import the data layer.
 */
import { AlertTriangle, Check, CheckCircle2, MapPin, Moon, Sun, Sunrise } from "lucide-react";
import i18n from "i18next";
import { LineArtFace } from "@/components/art/LineArtFace";
import { Blob } from "@/components/art/Blob";
import { PictureCard } from "@/components/education/PictureCard";
import { PLAN_VALUES } from "@/components/education/PlanSummary";
import { SeatGauge } from "@/components/education/SeatGauge";
import { RedFlagNote } from "@/components/visit/SafetyNotes";
import { cards, checkin, metrics, plan, screening, seat, warningSigns } from "@/content";
import { DEMO_DASHBOARD_FIGURES, type DemoMetricId } from "@/content/demoData";
import { DEMO_PARTICIPANT, type DemoSceneId } from "@/content/demoScript";
import { CHECKIN_TABLE } from "@/content/tables";
import { OUTCOME_CONTENT, ROUTING_TABLE } from "@/content/routingTable";
import { LANGUAGES, useT, type Language } from "@/i18n";
import { T } from "@/i18n/T";
import { cn } from "@/lib/utils";
import { decideCheckin } from "@/logic/checkin";
import { matchNextStep } from "@/logic/routing";

const LANGUAGE_NAMES: Record<Language, string> = { en: "English", kn: "ಕನ್ನಡ", hi: "हिन्दी" };
const SESSION_ICONS = [Sunrise, Sun, Moon];

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-card border border-hairline bg-card p-4 shadow-soft md:p-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

function StaticCheck({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex min-h-12 items-center gap-3 rounded-card border-2 border-forest bg-leaf/30 px-3 py-2 font-bold">
      <Check className="size-5 shrink-0 text-forest" aria-hidden="true" strokeWidth={3} />
      {children}
    </li>
  );
}

export function DemoScene({ id, within }: { id: DemoSceneId; within: number }) {
  const { t } = useT();
  const p = DEMO_PARTICIPANT;

  switch (id) {
    case "home":
      return (
        <Panel className="relative overflow-hidden">
          <Blob variant={1} className="absolute -right-10 -top-10 size-48 opacity-80" />
          <div className="relative grid items-center gap-4 sm:grid-cols-[1fr_auto]">
            <div>
              <p className="eyebrow text-rose-deep">{t("home.eyebrow")}</p>
              <p className="mt-1 text-h3 text-rose" style={{ fontFamily: "var(--font-heading)" }}>
                {t("home.title")}
              </p>
              <span className="mt-4 inline-flex min-h-12 items-center rounded-button bg-rose-button px-5 font-bold text-white">
                {t("home.startVisit")}
              </span>
            </div>
            <LineArtFace className="mx-auto h-36 w-28" />
          </div>
        </Panel>
      );

    case "language": {
      const active = LANGUAGES[Math.floor(within / 4) % LANGUAGES.length]!;
      return (
        <Panel>
          <div className="flex flex-wrap gap-2" aria-hidden="true">
            {LANGUAGES.map((l) => (
              <span
                key={l}
                lang={l}
                className={cn(
                  "inline-flex min-h-12 items-center gap-1 rounded-full border-2 px-4 font-bold",
                  l === active ? "border-forest bg-forest text-white" : "border-teal bg-card",
                )}
              >
                {l === active && <Check className="size-4" />}
                {LANGUAGE_NAMES[l]}
              </span>
            ))}
          </div>
          <p className="mt-4 text-lead font-bold" lang={active}>
            {i18n.getFixedT(active)("content.screening.q1")}
          </p>
        </Panel>
      );
    }

    case "consent":
      return (
        <Panel>
          <p className="text-small font-bold text-teal">{t("content.demo.participant")}</p>
          <ul className="mt-3 grid gap-2">
            <StaticCheck>{t("visit.start.privacy.private")}</StaticCheck>
            <StaticCheck>{t("visit.start.privacy.gentle")}</StaticCheck>
          </ul>
          <p className="mt-4 font-bold">{t("visit.start.consentQuestion")}</p>
          <span className="mt-2 inline-flex min-h-12 items-center gap-2 rounded-full bg-forest px-5 font-bold text-white">
            <Check className="size-4" aria-hidden="true" />
            {t("common.yes")}
          </span>
        </Panel>
      );

    case "questions":
      return (
        <Panel>
          <ol className="grid gap-3">
            {screening.items.map((q, i) => {
              const value = p.answers[q.id as "q1" | "q2" | "q3"];
              return (
                <li
                  key={q.id}
                  className="flex items-start justify-between gap-3 border-b border-hairline pb-3 last:border-0"
                >
                  <span>
                    <span className="font-bold">{i + 1}. </span>
                    {t(q.textKey)}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-forest px-3 py-1 text-small font-bold text-white">
                    <Check className="size-4" aria-hidden="true" />
                    {value === "yes" ? t("common.yes") : t("common.no")}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 rounded-card bg-blush p-3 text-small text-teal">
            {t(screening.noteKey)}
          </p>
        </Panel>
      );

    case "warning":
      return (
        <Panel>
          <p className="font-bold">{t(warningSigns.instructionKey)}</p>
          <ul className="mt-3 grid gap-2">
            {warningSigns.items.map((s) => (
              <li
                key={s.id}
                className="flex min-h-12 items-center gap-3 rounded-card border-2 border-hairline px-3 py-2"
              >
                <span className="size-5 rounded border-2 border-teal" aria-hidden="true" />
                {t(s.labelKey)}
              </li>
            ))}
            <StaticCheck>{t(warningSigns.noneKey)}</StaticCheck>
          </ul>
        </Panel>
      );

    case "nextStep": {
      const d = matchNextStep(
        p.answers,
        { signs: [...p.warning.signs], none: p.warning.none },
        ROUTING_TABLE,
      );
      return (
        <div
          className="rounded-card bg-leaf p-5 text-leaf-ink"
          data-testid="demo-outcome"
          data-outcome={d.outcome}
        >
          <p className="text-h3" style={{ fontFamily: "var(--font-heading)" }}>
            {t(OUTCOME_CONTENT[d.outcome].titleKey)}
          </p>
          <p className="mt-2 text-lead">{t(OUTCOME_CONTENT[d.outcome].bodyKey)}</p>
        </div>
      );
    }

    case "seat": {
      const cue = within < 9 ? "lift" : "bearDown";
      return (
        <Panel>
          <p className="rounded-card bg-blush px-3 py-2 text-small font-bold text-teal">
            {t(seat.simulationKey)}
          </p>
          <div className="mt-3">
            <SeatGauge cue={cue} />
          </div>
          <p className="mt-3 text-center text-lead font-bold">
            {t(cue === "lift" ? seat.states.lift.captionKey : seat.states.bearDown.captionKey)}
          </p>
        </Panel>
      );
    }

    case "card":
      return <PictureCard card={cards.items[2]!} index={2} total={cards.items.length} />;

    case "plan":
      return (
        <Panel className="text-center">
          <p className="text-lead font-bold">{t(plan.items.summaryKey, PLAN_VALUES)}</p>
          <p className="text-small">{t(plan.items.signOffKey)}</p>
          <p className="mt-3 text-small font-bold text-teal">{t("content.demo.participant")}</p>
          <p
            lang="en"
            className="text-[3.2rem] font-semibold tracking-wider text-rose-deep"
            style={{ fontFamily: '"EB Garamond", Georgia, serif' }}
          >
            {p.code}
          </p>
          <p className="font-bold">{t("plan.codeInstruction")}</p>
        </Panel>
      );

    case "tracker": {
      const ticked = Math.min(21, Math.floor(within * 1.5));
      return (
        <Panel>
          <p className="font-bold">{t("tracker.weekLong", { n: 1 })}</p>
          <div className="mt-3 grid grid-cols-7 gap-1.5" aria-hidden="true">
            {Array.from({ length: 7 }, (_, day) => (
              <div key={day} className="grid gap-1">
                {SESSION_ICONS.map((Icon, s) => {
                  const on = day * 3 + s < ticked;
                  return (
                    <span
                      key={s}
                      className={cn(
                        "grid aspect-square place-items-center rounded-md border-2",
                        on ? "border-forest bg-forest text-white" : "border-teal/40 bg-cream",
                      )}
                    >
                      {on ? (
                        <Check className="size-4 animate-tick-pop" />
                      ) : (
                        <Icon className="size-4" />
                      )}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="mt-3 text-body font-bold">
            {t("tracker.weekProgress", { done: ticked, total: 21 })}
          </p>
        </Panel>
      );
    }

    case "checkin": {
      const d = decideCheckin(
        {
          warning: { signs: [...p.warning.signs], none: p.warning.none },
          symptomChange: p.symptomChange,
          weekNumber: 4,
        },
        CHECKIN_TABLE,
      );
      return (
        <Panel>
          <ul className="grid gap-2">
            <StaticCheck>{t(warningSigns.noneKey)}</StaticCheck>
            <StaticCheck>
              {t(checkin.items.symptomChange.questionKey)} {t("content.checkin.symptoms.better")}
            </StaticCheck>
          </ul>
          <div
            className="mt-4 rounded-card bg-leaf p-4 text-leaf-ink"
            data-testid="demo-checkin"
            data-outcome={d.outcome}
          >
            <p className="flex items-center gap-2 text-h4 font-bold">
              <CheckCircle2 className="size-6" aria-hidden="true" />
              {t(checkin.items.outcomes[d.outcome].titleKey)}
            </p>
            <p className="mt-1">{t(d.reasonKey)}</p>
          </div>
        </Panel>
      );
    }

    case "dashboard":
      return (
        <div className="demo-stripes rounded-card border-2 border-dashed border-rose-button p-4">
          <p className="text-h4 text-rose">{t("content.demo.sectionTitle")}</p>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {metrics.items
              .filter((m) => m.id !== "adherence")
              .map((m) => (
                <li key={m.id} className="rounded-card bg-leaf p-3 text-leaf-ink">
                  <span className="rounded-full bg-rose-button px-2 py-0.5 text-caption font-bold text-white">
                    {t("content.demo.badge")}
                  </span>
                  <p
                    className="mt-1 text-h2"
                    style={{ fontFamily: '"EB Garamond", Georgia, serif' }}
                  >
                    {DEMO_DASHBOARD_FIGURES[m.id as DemoMetricId]}
                  </p>
                  <p className="text-small font-bold">{t(m.labelKey)}</p>
                </li>
              ))}
          </ul>
          <p className="mt-3 text-small font-bold">{t("content.demo.caption")}</p>
        </div>
      );

    case "referral": {
      const d = matchNextStep(
        p.answers,
        { signs: [...p.referralWarning.signs], none: p.referralWarning.none },
        ROUTING_TABLE,
      );
      return (
        <div className="grid gap-3">
          <Panel>
            <ul className="grid gap-2">
              {warningSigns.items.map((s) => {
                const on = (p.referralWarning.signs as readonly string[]).includes(s.id);
                return (
                  <li
                    key={s.id}
                    className={cn(
                      "flex min-h-12 items-center gap-3 rounded-card border-2 px-3 py-2",
                      on ? "border-rust bg-blush/40 font-bold" : "border-hairline",
                    )}
                  >
                    {on ? (
                      <Check className="size-5 text-rust" aria-hidden="true" strokeWidth={3} />
                    ) : (
                      <span className="size-5 rounded border-2 border-teal" aria-hidden="true" />
                    )}
                    {t(s.labelKey)}
                  </li>
                );
              })}
            </ul>
          </Panel>
          <div
            className="rounded-card border-4 border-rust bg-card p-4"
            data-testid="demo-referral"
            data-outcome={d.outcome}
          >
            <p className="flex items-start gap-2 text-lead font-bold">
              <AlertTriangle className="mt-1 size-6 shrink-0 text-rust" aria-hidden="true" />
              <T k={warningSigns.referralKey} />
            </p>
            <p className="mt-3 flex items-start gap-2 rounded-card bg-blush p-3 text-teal">
              <MapPin className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              {t(warningSigns.whereToReferKey)}
            </p>
          </div>
          <RedFlagNote />
        </div>
      );
    }
  }
}
