import { useState } from "react";
import { Check, Heart, Lock, Moon, Sun, Sunrise, type LucideIcon } from "lucide-react";
import { plan } from "@/content";
import { PLAN_CONFIG } from "@/content/tables";
import { setTick, type ParticipantRecord, type SessionId } from "@/db";
import { useParticipantProgress } from "@/hooks/useParticipantProgress";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";
import { todayLocal } from "@/lib/dates";
import { formatLocalDate } from "@/lib/formatDate";
import { cn } from "@/lib/utils";
import {
  adherence,
  currentWeek,
  showMissedDaysBanner,
  totalSessions,
  weekDates,
  weeklyProgress,
} from "@/logic/plan";
import { StatusChip } from "./ParticipantPicker";

const ICONS: Record<string, LucideIcon> = { sunrise: Sunrise, sun: Sun, moon: Moon };

/** Read-only when exercises are paused (referred) or the plan was stopped. */
export function trackerReadOnly(status: ParticipantRecord["status"]): boolean {
  return status === "referred" || status === "stopped";
}

/**
 * 12-week tracker (SPEC §6.11, FR-PLAN-02/-04): week selector (current week
 * first), 3 large tick targets per day saved immediately, week and overall
 * progress, future days disabled, missed days neutral, and an encouraging
 * banner after 2+ missed days in a row.
 */
export function TrackerView({ participant }: { participant: ParticipantRecord }) {
  const { t, lng } = useT();
  const today = todayLocal();
  const start = participant.planStartDate;
  const [week, setWeek] = useState(() => currentWeek(start, today, PLAN_CONFIG));
  const [popped, setPopped] = useState<string | null>(null);
  const progress = useParticipantProgress(participant.code);
  const readOnly = trackerReadOnly(participant.status);

  if (progress === undefined) return null;
  const { ticks, paper } = progress;
  const ticked = new Set(ticks.map((x) => `${x.date}|${x.session}`));
  const dates = weekDates(start, week);
  const weekDone = ticks.filter((x) => dates.includes(x.date)).length;
  const weekTotal = 7 * PLAN_CONFIG.sessionsPerDay;
  const overall = adherence(ticks, start, today, PLAN_CONFIG, paper);
  const weekInfo = weeklyProgress(ticks, paper, start, today, PLAN_CONFIG).find(
    (w) => w.week === week,
  );
  const paperDays = paper.get(week);
  const total = totalSessions(PLAN_CONFIG);
  const maxWeek = currentWeek(start, today, PLAN_CONFIG);

  const toggle = async (date: string, session: SessionId) => {
    const key = `${date}|${session}`;
    const next = !ticked.has(key);
    await setTick(participant.code, date, session, next);
    if (next) {
      setPopped(key);
      try {
        navigator.vibrate?.(10);
      } catch {
        /* haptics unsupported */
      }
    }
  };

  return (
    <section aria-labelledby="tracker-title" className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="tracker-title" className="text-h3 text-rose">
          {t("tracker.title", { code: participant.code })}
        </h2>
        <StatusChip status={participant.status} />
      </div>

      {readOnly && (
        <p
          className="flex items-center gap-2 rounded-card border-2 border-rust bg-card p-3 text-body font-bold"
          role="status"
        >
          <Lock className="size-5 text-rust" aria-hidden="true" />
          {participant.status === "referred"
            ? t(plan.items.referredReadOnlyKey)
            : t("tracker.readOnly")}
        </p>
      )}

      {!readOnly && showMissedDaysBanner(ticks, start, today, PLAN_CONFIG, paper) && (
        <p
          className="flex items-center gap-2 rounded-card bg-blush p-3 text-body font-bold text-teal"
          role="status"
        >
          <Heart className="size-5 shrink-0" aria-hidden="true" />
          <T k={plan.items.missedBannerKey} />
        </p>
      )}

      {/* Overall progress */}
      <div>
        <p className="text-body font-bold" data-testid="overall-progress">
          {t("tracker.overall", { done: overall.ticked, total })}
        </p>
        <p className="text-small text-muted-foreground">
          {t("tracker.adherence", { percent: Math.round(overall.ratio * 100) })}
        </p>
      </div>

      {/* Week selector */}
      <div role="group" aria-label={t("tracker.weekSelector")} className="grid grid-cols-6 gap-1.5">
        {Array.from({ length: PLAN_CONFIG.durationWeeks }, (_, i) => i + 1).map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={w === week}
            aria-label={t("tracker.weekLong", { n: w })}
            disabled={w > maxWeek}
            onClick={() => setWeek(w)}
            className={cn(
              "press min-h-12 cursor-pointer rounded-full border-2 text-small font-bold disabled:cursor-not-allowed disabled:opacity-40",
              w === week ? "border-forest bg-forest text-white" : "border-teal bg-card text-ink",
            )}
          >
            {t("tracker.weekShort", { n: w })}
          </button>
        ))}
      </div>

      <div>
        <h3 className="text-h4 text-ink">{t("tracker.weekLong", { n: week })}</h3>
        <p className="text-small font-bold" data-testid="week-progress">
          {t("tracker.weekProgress", { done: weekDone, total: weekTotal })}
        </p>
        <div
          className="mt-1 h-3 overflow-hidden rounded-full bg-blush"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={weekTotal}
          aria-valuenow={weekDone}
          aria-label={t("tracker.weekProgress", { done: weekDone, total: weekTotal })}
        >
          <span
            className="block h-full rounded-full bg-forest transition-[width] duration-300"
            style={{ width: `${(weekDone / weekTotal) * 100}%` }}
          />
        </div>
        {paperDays !== undefined && weekInfo && (
          <div
            className="mt-2 rounded-card bg-blush p-3 text-small text-teal"
            data-testid="week-paper"
          >
            <p className="font-bold">{t("tracker.paperReported", { days: paperDays })}</p>
            <p>{t("tracker.counted", { done: weekInfo.counted, total: weekInfo.expected })}</p>
          </div>
        )}
      </div>

      <ol className="grid gap-2">
        {dates.map((date) => {
          const future = date > today;
          const isToday = date === today;
          const label = formatLocalDate(date, lng, {
            weekday: "short",
            day: "numeric",
            month: "short",
          });
          return (
            <li
              key={date}
              className={cn(
                "grid grid-cols-1 items-center gap-2 rounded-card border bg-card p-3 sm:grid-cols-[9rem_1fr]",
                isToday ? "border-2 border-teal" : "border-hairline",
              )}
              data-testid={`day-${date}`}
            >
              <p className="text-body font-bold">
                {label}
                {isToday && (
                  <span className="ms-2 rounded-full bg-teal px-2 py-0.5 text-caption text-white">
                    {t("tracker.today")}
                  </span>
                )}
                {future && (
                  <span className="ms-2 text-small font-normal text-muted-foreground">
                    {t("tracker.notYet")}
                  </span>
                )}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {plan.items.sessions.map((s) => {
                  const key = `${date}|${s.id}`;
                  const on = ticked.has(key);
                  const Icon = ICONS[s.icon] ?? Sun;
                  const sessionLabel = t(s.labelKey);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={on}
                      aria-label={t("tracker.sessionAria", { session: sessionLabel, date: label })}
                      disabled={future || readOnly}
                      onClick={() => void toggle(date, s.id as SessionId)}
                      className={cn(
                        "press flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-button border-2 px-1 text-caption font-bold disabled:cursor-not-allowed disabled:opacity-40",
                        on
                          ? "border-forest bg-forest text-white"
                          : "border-teal/40 bg-cream text-ink",
                      )}
                    >
                      {on ? (
                        <Check
                          className={cn("size-5", popped === key && "animate-tick-pop")}
                          aria-hidden="true"
                          strokeWidth={3}
                        />
                      ) : (
                        <Icon className="size-5" aria-hidden="true" strokeWidth={1.75} />
                      )}
                      <span>{sessionLabel}</span>
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
