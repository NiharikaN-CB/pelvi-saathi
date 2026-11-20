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

export type Adherence = { ticked: number; expected: number; ratio: number };

/**
 * Tracker adherence (metrics.json): ticked sessions ÷ expected sessions, where
 * expected = sessionsPerDay × elapsed days (max 84). Self-reported.
 */
export function adherence(
  ticks: readonly Tick[],
  startDate: string,
  today: string,
  cfg: PlanConfig,
): Adherence {
  const expected = elapsedDays(startDate, today, cfg) * cfg.sessionsPerDay;
  const ticked = countedTicks(ticks, startDate, today, cfg).length;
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

export function showMissedDaysBanner(
  ticks: readonly Tick[],
  startDate: string,
  today: string,
  cfg: PlanConfig,
): boolean {
  return consecutiveMissedDays(ticks, startDate, today, cfg) >= cfg.missedDaysBannerAfter;
}

/** The plan has reached its last day (day 84). */
export function planReachedEnd(startDate: string, today: string, cfg: PlanConfig): boolean {
  return dayIndex(startDate, today) >= cfg.durationDays - 1;
}

/**
 * Completion rule (§9.3, provisional): plan reached day 84 AND adherence ≥
 * completionThreshold (0.8 by default, from plan.json).
 */
export function meetsCompletionRule(
  ticks: readonly Tick[],
  startDate: string,
  today: string,
  cfg: PlanConfig,
): boolean {
  return (
    planReachedEnd(startDate, today, cfg) &&
    adherence(ticks, startDate, today, cfg).ratio >= cfg.completionThreshold
  );
}
