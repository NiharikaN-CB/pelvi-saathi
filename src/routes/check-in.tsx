import { useMemo, useState } from "react";
import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Home,
  MapPin,
  Minus,
  Plus,
  Sparkles,
} from "lucide-react";
import { ContentDraftBanner } from "@/components/layout/Banners";
import { Page, PageHeader } from "@/components/layout/Page";
import { ParticipantPicker, StatusChip } from "@/components/plan/ParticipantPicker";
import { Button } from "@/components/ui/button";
import { CheckRow, ChoicePills } from "@/components/visit/Choices";
import { FieldError, RedFlagNote } from "@/components/visit/SafetyNotes";
import { WarningSignChecklist } from "@/components/visit/WarningSignChecklist";
import { checkin, warningSigns } from "@/content";
import { CHECKIN_TABLE, PLAN_CONFIG } from "@/content/tables";
import {
  saveCheckin,
  type CheckinRecord,
  type ParticipantRecord,
  type SymptomChange,
  type TrackerSource,
} from "@/db";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";
import { uuid } from "@/lib/ids";
import { todayLocal } from "@/lib/dates";
import { formatLocalDate } from "@/lib/formatDate";
import { cn } from "@/lib/utils";
import {
  applyCompletion,
  decideCheckin,
  resolveConfirmation,
  type CheckinDecision,
} from "@/logic/checkin";
import { adherence, currentWeek, elapsedDaysInWeek, meetsCompletionRule } from "@/logic/plan";
import { useParticipantProgress } from "@/hooks/useParticipantProgress";
import { warningStepAnswered, type WarningState } from "@/logic/routing";

export const Route = createFileRoute("/check-in")({
  component: CheckInPage,
});

const STEPS = ["choose", "review", "safety", "outcome"] as const;
type Step = (typeof STEPS)[number] | "saved";

/**
 * Follow-up check-in (SPEC §6.12, FR-PLAN-03/-05): choose participant →
 * review practice → required safety re-check → outcome from checkin.json →
 * save (version-stamped). New warning signs or worsening always refer.
 */
function CheckInPage() {
  const { t } = useT();
  const preselected = useRouterState({ select: (s) => s.location.state.participantCode ?? null });
  const [code, setCode] = useState<string | null>(preselected);
  const participant = useLiveQuery(
    async () => (code ? ((await db().participants.get(code)) ?? null) : null),
    [code],
  );
  const [runKey, setRunKey] = useState(0);

  return (
    <Page width="flow">
      <ContentDraftBanner className="mb-4" />
      <PageHeader title={t("pages.checkIn")} lead={t("checkinPage.lead")} />
      {participant ? (
        <CheckInFlow
          key={`${participant.code}-${runKey}`}
          participant={participant}
          onChangeParticipant={() => setCode(null)}
          onRestart={() => {
            setCode(null);
            setRunKey((k) => k + 1);
          }}
        />
      ) : participant === null || code === null ? (
        <>
          <StepLabel step="choose" />
          <ParticipantPicker onSelect={(p) => setCode(p.code)} />
        </>
      ) : null}
    </Page>
  );
}

function StepLabel({ step }: { step: (typeof STEPS)[number] }) {
  const { t } = useT();
  const n = STEPS.indexOf(step) + 1;
  return (
    <p className="mb-3 text-body font-bold text-teal" aria-live="polite">
      {t("checkinPage.stepOf", { n, total: STEPS.length, label: t(`checkinPage.steps.${step}`) })}
    </p>
  );
}

function CheckInFlow({
  participant,
  onChangeParticipant,
  onRestart,
}: {
  participant: ParticipantRecord;
  onChangeParticipant: () => void;
  onRestart: () => void;
}) {
  const { t, lng } = useT();
  const today = todayLocal();
  const [checkinId] = useState(() => uuid());
  const [step, setStep] = useState<Step>("choose");
  const [source, setSource] = useState<TrackerSource | null>(null);
  const [warning, setWarning] = useState<WarningState>({ signs: [], none: null });
  const [symptom, setSymptom] = useState<SymptomChange | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const [decision, setDecision] = useState<CheckinDecision | null>(null);
  const [saved, setSaved] = useState<CheckinRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const progress = useParticipantProgress(participant.code);
  const lastWeek = progress?.checkins.reduce((max, c) => Math.max(max, c.weekNumber), 0);

  const week = currentWeek(participant.planStartDate, today, PLAN_CONFIG);
  // Weeks to report on paper: from the week of the last check-in (it may have
  // had more days since) up to the current week. The newest report wins.
  const weeksToReport = useMemo(() => {
    const from = Math.max(1, Math.min(week, lastWeek || 1));
    return Array.from({ length: week - from + 1 }, (_, i) => from + i);
  }, [week, lastWeek]);
  const [paperDays, setPaperDays] = useState<Record<number, number>>({});
  const range = checkin.items.daysPractised;
  const usesPaper = source === "paper" || source === "both";

  if (progress === undefined || lastWeek === undefined) return null;
  const { ticks } = progress;
  const start = participant.planStartDate;
  // Paper reports as they will be after this check-in is saved.
  const paperAfter = new Map(progress.paper);
  if (usesPaper)
    for (const w of weeksToReport) paperAfter.set(w, paperDays[w] ?? progress.paper.get(w) ?? 0);
  const adh = adherence(ticks, start, today, PLAN_CONFIG, progress.paper);
  const maxDays = (w: number) =>
    Math.min(range.max, elapsedDaysInWeek(start, today, w, PLAN_CONFIG));

  const next = (to: Step, valid: boolean) => {
    if (!valid) {
      setTried(true);
      return;
    }
    setTried(false);
    setStep(to);
    window.scrollTo({ top: 0 });
  };

  const seeOutcome = () => {
    const valid = warningStepAnswered(warning) && symptom !== null;
    if (!valid) return next("safety", false);
    const raw = decideCheckin({ warning, symptomChange: symptom, weekNumber: week }, CHECKIN_TABLE);
    const completed = meetsCompletionRule(ticks, start, today, PLAN_CONFIG, paperAfter);
    setDecision(applyCompletion(raw, completed));
    next("outcome", true);
  };

  const save = async () => {
    if (!decision || decision.needsConfirmation || symptom === null) return;
    setBusy(true);
    try {
      const record = await saveCheckin(
        {
          id: checkinId,
          participantCode: participant.code,
          createdAt: Date.now(),
          weekNumber: week,
          daysPractisedReported: usesPaper
            ? weeksToReport.reduce((sum, w) => sum + (paperAfter.get(w) ?? 0), 0)
            : null,
          trackerSource: source ?? "app",
          paperDaysByWeek: usesPaper
            ? weeksToReport.map((w) => ({ week: w, days: paperAfter.get(w) ?? 0 }))
            : null,
          symptomChange: symptom,
          warningSigns: [...warning.signs],
          warningNone: warning.signs.length === 0 && warning.none === true,
          notes: [...notes],
          outcome: decision.outcome,
        },
        decision.setStatus,
      );
      setSaved(record);
      setStep("saved");
      toast.success(t("checkinPage.saved"));
    } catch {
      toast.error(t("visit.saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  const summary = (
    <dl className="grid grid-cols-1 gap-2 rounded-card border border-hairline bg-card p-4 shadow-soft sm:grid-cols-3">
      <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-2">
        <dd
          lang="en"
          className="text-h3 font-semibold tracking-wider text-rose-deep"
          style={{ fontFamily: '"EB Garamond", Georgia, serif' }}
        >
          {participant.code}
        </dd>
        <StatusChip status={participant.status} />
      </div>
      <div>
        <dt className="text-small text-muted-foreground">{t("checkinPage.summary.start")}</dt>
        <dd className="font-bold">{formatLocalDate(participant.planStartDate, lng)}</dd>
      </div>
      <div>
        <dt className="text-small text-muted-foreground">{t("checkinPage.summary.week")}</dt>
        <dd className="font-bold">
          {t("participants.weekOf", { week, total: PLAN_CONFIG.durationWeeks })}
        </dd>
      </div>
      <div>
        <dt className="text-small text-muted-foreground">{t("checkinPage.summary.adherence")}</dt>
        <dd className="font-bold">{Math.round(adh.ratio * 100)}%</dd>
      </div>
    </dl>
  );

  if (step === "saved" && saved) {
    return (
      <SavedSummary
        record={saved}
        status={decision?.setStatus ?? participant.status}
        completed={decision?.setStatus === "completed"}
        onRestart={onRestart}
      />
    );
  }

  return (
    <div>
      {step !== "saved" && <StepLabel step={step} />}
      {summary}

      {step === "choose" && (
        <div className="mt-6 flex flex-col gap-3 md:flex-row">
          <Button variant="outline" size="lg" onClick={onChangeParticipant}>
            <ArrowLeft aria-hidden="true" />
            {t("participants.change")}
          </Button>
          <Button size="lg" onClick={() => next("review", true)}>
            {t("common.continue")}
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      )}

      {step === "review" && (
        <section className="mt-6 grid gap-4" aria-labelledby="source-q">
          <h2 id="source-q" className="text-h4 text-ink">
            {t("checkinPage.sourceQuestion")}
          </h2>
          <ChoicePills
            value={source}
            onChange={setSource}
            labelledBy="source-q"
            invalid={tried && source === null}
            options={checkin.items.trackerSource.options.map((o) => ({
              value: o.id as TrackerSource,
              label: t(o.labelKey),
            }))}
          />
          {tried && source === null && <FieldError>{t("checkinPage.sourceRequired")}</FieldError>}
          {(source === "app" || source === "both") && (
            <p className="rounded-card bg-leaf p-4 text-body font-bold text-leaf-ink">
              {t("checkinPage.appSummary", { done: adh.ticked, expected: adh.expected })}
            </p>
          )}
          {usesPaper && (
            <div className="grid gap-2">
              <p className="text-body">{t("checkinPage.paperHelp")}</p>
              {weeksToReport.map((w) => {
                const max = maxDays(w);
                const value = paperAfter.get(w) ?? 0;
                const set = (v: number) =>
                  setPaperDays((cur) => ({ ...cur, [w]: Math.max(range.min, Math.min(max, v)) }));
                return (
                  <div
                    key={w}
                    className="flex items-center justify-between gap-3 rounded-card border border-hairline bg-card p-3"
                  >
                    <span className="text-body font-bold" id={`days-${w}`}>
                      {t("checkinPage.daysForWeek", { n: w })}
                    </span>
                    <div
                      className="flex items-center gap-2"
                      role="group"
                      aria-labelledby={`days-${w}`}
                    >
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label={t("checkinPage.decrease", { n: w })}
                        disabled={value <= range.min}
                        onClick={() => set(value - 1)}
                      >
                        <Minus aria-hidden="true" />
                      </Button>
                      <output
                        className="w-8 text-center text-h4 font-bold"
                        aria-live="polite"
                        data-testid={`days-${w}-value`}
                      >
                        {value}
                      </output>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label={t("checkinPage.increase", { n: w })}
                        disabled={value >= max}
                        onClick={() => set(value + 1)}
                      >
                        <Plus aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <p className="flex items-center gap-2 rounded-card bg-blush p-3 text-body text-teal">
            <Sparkles className="size-5 shrink-0" aria-hidden="true" />
            {t("checkinPage.encourage")}
          </p>
          <div className="flex flex-col gap-3 md:flex-row">
            <Button variant="outline" size="lg" onClick={() => setStep("choose")}>
              <ArrowLeft aria-hidden="true" />
              {t("common.back")}
            </Button>
            <Button
              size="lg"
              aria-disabled={source === null}
              className={cn(source === null && "opacity-60")}
              onClick={() => next("safety", source !== null)}
            >
              {t("common.continue")}
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        </section>
      )}

      {step === "safety" && (
        <section className="mt-6 grid gap-4">
          <p className="text-lead font-bold">{t("checkinPage.safetyIntro")}</p>
          <p className="text-body">
            <T k={warningSigns.instructionKey} />
          </p>
          <div
            className={cn(
              "rounded-card",
              tried && !warningStepAnswered(warning) && "outline-2 outline-offset-4 outline-rust",
            )}
          >
            <WarningSignChecklist value={warning} onChange={setWarning} idPrefix="ci" />
          </div>
          {tried && !warningStepAnswered(warning) && (
            <FieldError>{t("visit.warning.choose")}</FieldError>
          )}

          <div
            className={cn(
              "rounded-card border-2 bg-card p-4",
              tried && symptom === null ? "border-rust" : "border-hairline",
            )}
          >
            <h2 id="symptom-q" className="mb-3 text-h4 text-ink">
              {t(checkin.items.symptomChange.questionKey)}
            </h2>
            <ChoicePills
              value={symptom}
              onChange={setSymptom}
              labelledBy="symptom-q"
              invalid={tried && symptom === null}
              className="[&>button]:min-w-36"
              options={checkin.items.symptomChange.options.map((o) => ({
                value: o.id as SymptomChange,
                label: t(o.labelKey),
              }))}
            />
            {tried && symptom === null && (
              <FieldError>{t("checkinPage.symptomsRequired")}</FieldError>
            )}
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-h4 text-ink">{t(checkin.items.notes.questionKey)}</legend>
            {checkin.items.notes.options.map((o) => (
              <CheckRow
                key={o.id}
                id={`note-${o.id}`}
                checked={notes.includes(o.id)}
                onChange={(on) =>
                  setNotes((cur) => (on ? [...cur, o.id] : cur.filter((n) => n !== o.id)))
                }
              >
                {t(o.labelKey)}
              </CheckRow>
            ))}
          </fieldset>

          <RedFlagNote />
          <div className="flex flex-col gap-3 md:flex-row">
            <Button variant="outline" size="lg" onClick={() => setStep("review")}>
              <ArrowLeft aria-hidden="true" />
              {t("common.back")}
            </Button>
            <Button
              size="lg"
              aria-disabled={!warningStepAnswered(warning) || symptom === null}
              className={cn((!warningStepAnswered(warning) || symptom === null) && "opacity-60")}
              onClick={seeOutcome}
            >
              {t("checkinPage.seeOutcome")}
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        </section>
      )}

      {step === "outcome" && decision && (
        <section className="mt-6 grid gap-4">
          <OutcomeCard decision={decision} />
          {decision.needsConfirmation && (
            <div className="grid gap-3 rounded-card border-2 border-teal bg-blush p-4 text-teal">
              <p className="text-body font-bold">
                {t(checkin.items.outcomes.refer_review.recommendKey)}
              </p>
              <div className="flex flex-col gap-2 md:flex-row">
                <Button
                  onClick={() => setDecision(resolveConfirmation(decision, true, CHECKIN_TABLE))}
                >
                  {t(checkin.items.outcomes.refer_review.confirmKey)}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const declined = resolveConfirmation(decision, false, CHECKIN_TABLE);
                    const completed = meetsCompletionRule(
                      ticks,
                      start,
                      today,
                      PLAN_CONFIG,
                      paperAfter,
                    );
                    setDecision(applyCompletion(declined, completed));
                  }}
                >
                  {t(checkin.items.outcomes.refer_review.declineKey)}
                </Button>
              </div>
            </div>
          )}
          <div className="flex flex-col gap-3 md:flex-row">
            <Button variant="outline" size="lg" onClick={() => setStep("safety")}>
              <ArrowLeft aria-hidden="true" />
              {t("common.back")}
            </Button>
            <Button
              size="lg"
              disabled={busy || decision.needsConfirmation}
              onClick={() => void save()}
            >
              <CheckCircle2 aria-hidden="true" />
              {t("checkinPage.save")}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}

function OutcomeCard({ decision }: { decision: CheckinDecision }) {
  const { t } = useT();
  const titleKey = checkin.items.outcomes[decision.outcome].titleKey;
  const referral = decision.outcome !== "continue";
  return (
    <article
      className={cn(
        "rounded-card p-4 md:p-6",
        referral ? "border-4 border-rust bg-card" : "bg-leaf text-leaf-ink",
      )}
      data-testid="checkin-outcome"
      data-outcome={decision.outcome}
    >
      <h2
        className={cn("flex items-center gap-3 text-h3", referral ? "text-ink" : "text-leaf-ink")}
      >
        {referral ? (
          <AlertTriangle className="size-8 shrink-0 text-rust" aria-hidden="true" />
        ) : (
          <CalendarCheck className="size-8 shrink-0" aria-hidden="true" />
        )}
        {t(titleKey)}
      </h2>
      <p className="mt-3 text-lead">
        <T k={decision.reasonKey} />
      </p>
      {referral && (
        <p className="mt-4 flex items-start gap-2 rounded-card bg-blush p-3 text-body text-teal">
          <MapPin className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <T k={warningSigns.whereToReferKey} />
        </p>
      )}
    </article>
  );
}

function SavedSummary({
  record,
  status,
  completed,
  onRestart,
}: {
  record: CheckinRecord;
  status: ParticipantRecord["status"];
  completed: boolean;
  onRestart: () => void;
}) {
  const { t } = useT();
  return (
    <section className="grid gap-4" aria-labelledby="saved-title">
      <h2 id="saved-title" className="flex items-center gap-2 text-h3 text-forest">
        <CheckCircle2 className="size-7" aria-hidden="true" />
        {t("checkinPage.saved")}
      </h2>
      <div className="rounded-card border border-hairline bg-card p-4 shadow-soft">
        <p className="text-lead font-bold">{t(checkin.items.outcomes[record.outcome].titleKey)}</p>
        <p className="mt-2 flex items-center gap-2 text-body">
          {t("checkinPage.statusNow", { status: "" })}
          <StatusChip status={status} />
        </p>
        {completed && <p className="mt-2 text-body">{t("checkinPage.completedNote")}</p>}
      </div>
      <div className="flex flex-col gap-3 md:flex-row">
        <Button asChild size="lg">
          <Link to="/plan" state={{ participantCode: record.participantCode }}>
            <CalendarCheck aria-hidden="true" />
            {t("checkinPage.openTracker")}
          </Link>
        </Button>
        <Button variant="outline" size="lg" onClick={onRestart}>
          {t("checkinPage.another")}
        </Button>
        <Button asChild variant="ghost" size="lg">
          <Link to="/">
            <Home aria-hidden="true" />
            {t("common.home")}
          </Link>
        </Button>
      </div>
    </section>
  );
}
