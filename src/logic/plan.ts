/**
 * 12-week plan progress (SPEC §6.11, §9.3). Pure functions over local dates.
 * "Elapsed days" counts the start date and today, capped at the plan length.
 */
import { addDays, daysBetween } from "@/lib/dates";

export type PlanConfig = {
  sessionsPerDay: number;
  durationWeeks: number;
  durationDays: number;
  completionThreshold: number;
  missedDaysBannerAfter: number;
};

export type Tick = { date: string; session: number };

/** 0-based day of the plan for `today` (negative before the start date). */
export function dayIndex(startDate: string, today: string): number {
  return daysBetween(startDate, today);
}

/** Days of the plan that have begun (start date … today), 0 … durationDays. */
export function elapsedDays(startDate: string, today: string, cfg: PlanConfig): number {
  return Math.max(0, Math.min(cfg.durationDays, dayIndex(startDate, today) + 1));
}

/** Current plan week, 1 … durationWeeks (week 1 before the start date). */
export function currentWeek(startDate: string, today: string, cfg: PlanConfig): number {
  const idx = dayIndex(startDate, today);
  if (idx < 0) return 1;
  return Math.min(cfg.durationWeeks, Math.floor(idx / 7) + 1);
}

/** The 7 dates of plan week `week` (1-based). */
export function weekDates(startDate: string, week: number): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(startDate, (week - 1) * 7 + i));
}

/** Ticks that count: inside the plan window and not in the future. */
export function countedTicks(
  ticks: readonly Tick[],
  startDate: string,
  today: string,
  cfg: PlanConfig,
): Tick[] {
  const lastPlanDay = addDays(startDate, cfg.durationDays - 1);
  return ticks.filter(
    (t) =>
      t.date >= startDate &&
      t.date <= today &&
      t.date <= lastPlanDay &&
      t.session >= 1 &&
      t.session <= cfg.sessionsPerDay,
  );
}

/**
 * Paper-tracker reports from check-ins: for each plan week, the number of days
 * she ticked all 3 sessions. When a week was reported more than once, the
 * latest report wins.
 */
export type PaperReports = ReadonlyMap<number, number>;

export function latestPaperReports(
  checkins: readonly {
    createdAt: number;
    paperDaysByWeek: readonly { week: number; days: number }[] | null;
  }[],
): Map<number, number> {
  const latest = new Map<number, { at: number; days: number }>();
  for (const c of checkins) {
    for (const r of c.paperDaysByWeek ?? []) {
      const prev = latest.get(r.week);
      if (!prev || c.createdAt >= prev.at) latest.set(r.week, { at: c.createdAt, days: r.days });
    }
  }
  return new Map([...latest].map(([week, v]) => [week, v.days]));
}

export type WeekSource = "app" | "paper" | "both" | "none";

export type WeekProgress = {
  week: number;
  /** Days of this week that have begun (0–7). */
  elapsedDays: number;
  expected: number;
  appSessions: number;
  paperSessions: number;
  /** max(app, paper): the two trackers are never added together. */
  counted: number;
  source: WeekSource;
};

/** Days of plan week `week` that have begun by `today` (0–7). */
export function elapsedDaysInWeek(
  startDate: string,
  today: string,
  week: number,
  cfg: PlanConfig,
): number {
  const before = (week - 1) * 7;
  return Math.max(0, Math.min(7, elapsedDays(startDate, today, cfg) - before));
}

/**
 * Per-week progress for weeks that have begun. Each paper-reported day counts
 * as `sessionsPerDay` sessions, capped at the days elapsed in that week.
 */
export function weeklyProgress(
  ticks: readonly Tick[],
  paper: PaperReports,
  startDate: string,
  today: string,
  cfg: PlanConfig,
): WeekProgress[] {
  const counted = countedTicks(ticks, startDate, today, cfg);
  const weeks = elapsedDays(startDate, today, cfg) === 0 ? 0 : currentWeek(startDate, today, cfg);
  return Array.from({ length: weeks }, (_, i) => {
    const week = i + 1;
    const days = elapsedDaysInWeek(startDate, today, week, cfg);
    const dates = new Set(weekDates(startDate, week));
    const appSessions = counted.filter((t) => dates.has(t.date)).length;
    const reported = paper.get(week);
    const paperSessions = Math.min(days, Math.max(0, reported ?? 0)) * cfg.sessionsPerDay;
    const hasApp = appSessions > 0;
    const hasPaper = reported !== undefined;
    return {
      week,
      elapsedDays: days,
      expected: days * cfg.sessionsPerDay,
      appSessions,
      paperSessions,
      counted: Math.max(appSessions, paperSessions),
      source: hasApp && hasPaper ? "both" : hasApp ? "app" : hasPaper ? "paper" : "none",
    };
  });
}

export type Adherence = { ticked: number; expected: number; ratio: number };

/**
 * Tracker adherence (metrics.json): counted sessions ÷ expected sessions,
 * where expected = sessionsPerDay × elapsed days (max 84) and, for each week,
 * counted = max(app-tracker ticks, paper-reported days × sessionsPerDay).
 * Self-reported.
 */
export function adherence(
  ticks: readonly Tick[],
  startDate: string,
  today: string,
  cfg: PlanConfig,
  paper: PaperReports = new Map(),
): Adherence {
  const weeks = weeklyProgress(ticks, paper, startDate, today, cfg);
  const expected = weeks.reduce((s, w) => s + w.expected, 0);
  const ticked = weeks.reduce((s, w) => s + w.counted, 0);
  return { ticked, expected, ratio: expected === 0 ? 0 : ticked / expected };
}

/** Total sessions in the plan (3 × 84 = 252). */
export function totalSessions(cfg: PlanConfig): number {
  return cfg.sessionsPerDay * cfg.durationDays;
}

/**
 * Consecutive days with no ticks, counting back from yesterday (today is not
 * over yet) to the plan start. Used only for the encouraging banner.
 */
export function consecutiveMissedDays(
  ticks: readonly Tick[],
  startDate: string,
  today: string,
  cfg: PlanConfig,
): number {
  const tickedDates = new Set(countedTicks(ticks, startDate, today, cfg).map((t) => t.date));
  const lastPlanDay = addDays(startDate, cfg.durationDays - 1);
  let day = addDays(today, -1);
  if (day > lastPlanDay) day = lastPlanDay;
  let missed = 0;
  while (day >= startDate && !tickedDates.has(day)) {
    missed++;
    day = addDays(day, -1);
  }
  return missed;
}

/**
 * The "It's okay to miss a day" banner: 2+ consecutive days without app ticks.
 * Not shown while she is recording on paper (a paper report exists for this
 * week or last week), because missed app ticks then say nothing.
 */
export function showMissedDaysBanner(
  ticks: readonly Tick[],
  startDate: string,
  today: string,
  cfg: PlanConfig,
  paper: PaperReports = new Map(),
): boolean {
  const week = currentWeek(startDate, today, cfg);
  if (paper.has(week) || paper.has(week - 1)) return false;
  return consecutiveMissedDays(ticks, startDate, today, cfg) >= cfg.missedDaysBannerAfter;
}

/** The plan has reached its last day (day 84). */
export function planReachedEnd(startDate: string, today: string, cfg: PlanConfig): boolean {
  return dayIndex(startDate, today) >= cfg.durationDays - 1;
}

/**
 * Completion rule (§9.3, provisional): plan reached day 84 AND adherence
 * (app and paper, per-week max) ≥ completionThreshold (0.8, from plan.json).
 */
export function meetsCompletionRule(
  ticks: readonly Tick[],
  startDate: string,
  today: string,
  cfg: PlanConfig,
  paper: PaperReports = new Map(),
): boolean {
  return (
    planReachedEnd(startDate, today, cfg) &&
    adherence(ticks, startDate, today, cfg, paper).ratio >= cfg.completionThreshold
  );
}
