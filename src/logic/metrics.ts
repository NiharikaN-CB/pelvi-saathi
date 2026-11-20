/**
 * Real-entry dashboard metrics (SPEC §6.13, §9.3; definitions in metrics.json,
 * provisional). Pure: computed only from records on this device. Fictional
 * demo figures never pass through here.
 */
import type { CheckinRecord, ParticipantRecord, TrackerTickRecord, VisitRecord } from "@/db/schema";
import { addDays, toLocalDateString } from "@/lib/dates";
import {
  latestPaperReports,
  meetsCompletionRule,
  weekDates,
  weeklyProgress,
  type PlanConfig,
  type WeekSource,
} from "./plan";

export type MetricRange = "7d" | "30d" | "all";

export type MetricInput = {
  visits: readonly VisitRecord[];
  participants: readonly ParticipantRecord[];
  checkins: readonly CheckinRecord[];
  ticks: readonly TrackerTickRecord[];
};

export type RealMetrics = {
  screened: number;
  referred: number;
  started: number;
  completed: number;
  adherence: { ticked: number; expected: number; ratio: number };
  /** Plan weeks in the range by tracker used (app, paper, both, none). */
  weeksBySource: Record<WeekSource, number>;
  /** Any saved visit or check-in on the device, regardless of the range. */
  hasRealEntries: boolean;
};

/** First local date included in the range, or null for all time. */
export function rangeStartDate(range: MetricRange, today: string): string | null {
  if (range === "7d") return addDays(today, -6);
  if (range === "30d") return addDays(today, -29);
  return null;
}

export function computeRealMetrics(
  input: MetricInput,
  options: { today: string; range: MetricRange },
  cfg: PlanConfig,
): RealMetrics {
  const { today, range } = options;
  const from = rangeStartDate(range, today);
  const inRangeDate = (date: string) => (from === null || date >= from) && date <= today;
  const inRange = (ms: number) => inRangeDate(toLocalDateString(new Date(ms)));

  const initial = input.visits.filter((v) => v.type === "initial" && inRange(v.completedAt));

  // Women screened: saved initial visits (only consented, fully answered,
  // warning-step-completed visits can be saved). Check-ins are not counted.
  const screened = initial.length;

  // Referred to PHC: initial visits with outcome refer, plus distinct
  // participants whose check-in outcome was refer or refer_review.
  const referredVisits = initial.filter((v) => v.outcome === "refer").length;
  const referredParticipants = new Set(
    input.checkins
      .filter(
        (c) => (c.outcome === "refer" || c.outcome === "refer_review") && inRange(c.createdAt),
      )
      .map((c) => c.participantCode),
  );
  const referred = referredVisits + referredParticipants.size;

  // Started exercises: proceed + education completed. Referred visits never count.
  const started = initial.filter((v) => v.outcome === "proceed" && v.educationCompleted).length;

  const ticksBy = groupBy(input.ticks, (t) => t.participantCode);
  const checkinsBy = groupBy(input.checkins, (c) => c.participantCode);

  // Completed 12 weeks: plan reached day 84 (within the range) and adherence
  // (app + paper, per-week max) ≥ threshold. Referred/stopped never complete.
  let completed = 0;
  let ticked = 0;
  let expected = 0;
  const weeksBySource: Record<WeekSource, number> = { app: 0, paper: 0, both: 0, none: 0 };

  for (const p of input.participants) {
    const ticks = ticksBy.get(p.code) ?? [];
    const paper = latestPaperReports(checkinsBy.get(p.code) ?? []);
    const endDate = addDays(p.planStartDate, cfg.durationDays - 1);
    if (
      p.status !== "referred" &&
      p.status !== "stopped" &&
      inRangeDate(endDate) &&
      meetsCompletionRule(ticks, p.planStartDate, today, cfg, paper)
    ) {
      completed++;
    }

    // Tracker adherence: across active and completed participants, pooled
    // over the plan weeks that overlap the range.
    if (p.status === "active" || p.status === "completed") {
      for (const w of weeklyProgress(ticks, paper, p.planStartDate, today, cfg)) {
        const dates = weekDates(p.planStartDate, w.week);
        const lastDate = dates[dates.length - 1]!;
        if (from !== null && lastDate < from) continue;
        ticked += w.counted;
        expected += w.expected;
        weeksBySource[w.source]++;
      }
    }
  }

  return {
    screened,
    referred,
    started,
    completed,
    adherence: { ticked, expected, ratio: expected === 0 ? 0 : ticked / expected },
    weeksBySource,
    hasRealEntries: input.visits.length > 0 || input.checkins.length > 0,
  };
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const list = map.get(k);
    if (list) list.push(item);
    else map.set(k, [item]);
  }
  return map;
}
