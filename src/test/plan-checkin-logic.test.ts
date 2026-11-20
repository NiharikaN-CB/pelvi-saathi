import { describe, expect, it } from "vitest";
import { CHECKIN_TABLE, PLAN_CONFIG } from "@/content/tables";
import { addDays } from "@/lib/dates";
import {
  adherence,
  consecutiveMissedDays,
  currentWeek,
  elapsedDays,
  meetsCompletionRule,
  planReachedEnd,
  showMissedDaysBanner,
  totalSessions,
  weekDates,
  weeklyProgress,
  latestPaperReports,
  type Tick,
} from "@/logic/plan";
import {
  applyCompletion,
  decideCheckin,
  resolveConfirmation,
  type CheckinTable,
} from "@/logic/checkin";
import { IncompleteVisitError } from "@/logic/routing";

const START = "2026-01-01";
const day = (n: number) => addDays(START, n); // day(0) = start date
const allTicks = (days: number): Tick[] =>
  Array.from({ length: days }, (_, d) =>
    [1, 2, 3].map((s) => ({ date: day(d), session: s })),
  ).flat();

describe("plan progress (SPEC §6.11, §9.3)", () => {
  it("uses plan.json: 3 sessions a day, 12 weeks, 84 days, 252 sessions, 0.8 threshold", () => {
    expect(PLAN_CONFIG).toMatchObject({
      sessionsPerDay: 3,
      durationWeeks: 12,
      durationDays: 84,
      completionThreshold: 0.8,
    });
    expect(totalSessions(PLAN_CONFIG)).toBe(252);
  });

  it("counts elapsed days and the current week, capped at the plan length", () => {
    expect(elapsedDays(START, day(0), PLAN_CONFIG)).toBe(1);
    expect(elapsedDays(START, day(6), PLAN_CONFIG)).toBe(7);
    expect(elapsedDays(START, day(200), PLAN_CONFIG)).toBe(84);
    expect(elapsedDays(START, day(-1), PLAN_CONFIG)).toBe(0);
    expect(currentWeek(START, day(0), PLAN_CONFIG)).toBe(1);
    expect(currentWeek(START, day(7), PLAN_CONFIG)).toBe(2);
    expect(currentWeek(START, day(83), PLAN_CONFIG)).toBe(12);
    expect(currentWeek(START, day(120), PLAN_CONFIG)).toBe(12);
    expect(weekDates(START, 2)).toEqual([7, 8, 9, 10, 11, 12, 13].map(day));
  });

  it("adherence = ticked ÷ (3 × elapsed days), ignoring future and out-of-plan ticks", () => {
    const ticks: Tick[] = [
      { date: day(0), session: 1 },
      { date: day(0), session: 2 },
      { date: day(1), session: 3 },
      { date: day(5), session: 1 }, // future relative to day(1)
      { date: day(-1), session: 1 }, // before the plan
    ];
    expect(adherence(ticks, START, day(1), PLAN_CONFIG)).toEqual({
      ticked: 3,
      expected: 6,
      ratio: 0.5,
    });
    expect(adherence([], START, day(-1), PLAN_CONFIG)).toEqual({
      ticked: 0,
      expected: 0,
      ratio: 0,
    });
    expect(adherence(allTicks(100), START, day(150), PLAN_CONFIG)).toEqual({
      ticked: 252,
      expected: 252,
      ratio: 1,
    });
  });

  it("counts consecutive missed days back from yesterday, for the encouraging banner", () => {
    const ticks: Tick[] = [{ date: day(2), session: 1 }];
    expect(consecutiveMissedDays(ticks, START, day(3), PLAN_CONFIG)).toBe(0); // yesterday ticked
    expect(consecutiveMissedDays(ticks, START, day(5), PLAN_CONFIG)).toBe(2);
    expect(showMissedDaysBanner(ticks, START, day(4), PLAN_CONFIG)).toBe(false); // 1 missed
    expect(showMissedDaysBanner(ticks, START, day(5), PLAN_CONFIG)).toBe(true); // 2 missed
    expect(consecutiveMissedDays([], START, day(0), PLAN_CONFIG)).toBe(0); // first day: nothing missed yet
  });

  it("completion: reached day 84 AND adherence ≥ threshold", () => {
    expect(planReachedEnd(START, day(82), PLAN_CONFIG)).toBe(false);
    expect(planReachedEnd(START, day(83), PLAN_CONFIG)).toBe(true);
    const ticks80 = allTicks(84).slice(0, Math.ceil(252 * 0.8)); // 202 of 252
    expect(meetsCompletionRule(ticks80, START, day(83), PLAN_CONFIG)).toBe(true);
    expect(meetsCompletionRule(ticks80.slice(1), START, day(83), PLAN_CONFIG)).toBe(false);
    expect(meetsCompletionRule(allTicks(84), START, day(82), PLAN_CONFIG)).toBe(false);
  });
});

const none = { signs: [], none: true };
const pain = { signs: ["pain"], none: false };

describe("check-in escalation (SPEC §6.12, FR-PLAN-03/-05)", () => {
  it("a new warning sign always refers and sets the participant to referred", () => {
    for (const symptomChange of ["better", "same", "worse", "unsure"] as const) {
      const d = decideCheckin({ warning: pain, symptomChange, weekNumber: 3 }, CHECKIN_TABLE);
      expect(d).toMatchObject({
        outcome: "refer",
        setStatus: "referred",
        needsConfirmation: false,
      });
    }
  });

  it("worse always refers, never continue — even if the table had no rule for it", () => {
    expect(
      decideCheckin({ warning: none, symptomChange: "worse", weekNumber: 1 }, CHECKIN_TABLE),
    ).toMatchObject({
      outcome: "refer",
      setStatus: "referred",
      reasonKey: "content.checkin.outcomes.refer.worse",
    });
    const permissive: CheckinTable = {
      rules: [],
      default: { outcome: "continue", setStatus: null, reasonKey: "x" },
      thresholds: {},
    };
    expect(
      decideCheckin({ warning: none, symptomChange: "worse", weekNumber: 1 }, permissive).outcome,
    ).toBe("refer");
    expect(
      decideCheckin({ warning: pain, symptomChange: "better", weekNumber: 1 }, permissive).outcome,
    ).toBe("refer");
  });

  it("'about the same' with noChangeReferralWeek unset is a referral the worker must confirm", () => {
    expect(CHECKIN_TABLE.thresholds["noChangeReferralWeek"]).toBeNull();
    const d = decideCheckin({ warning: none, symptomChange: "same", weekNumber: 2 }, CHECKIN_TABLE);
    expect(d).toMatchObject({
      outcome: "refer_review",
      setStatus: "referred",
      needsConfirmation: true,
    });
    expect(resolveConfirmation(d, true, CHECKIN_TABLE)).toMatchObject({
      outcome: "refer_review",
      setStatus: "referred",
      needsConfirmation: false,
    });
    expect(resolveConfirmation(d, false, CHECKIN_TABLE)).toMatchObject({
      outcome: "continue",
      setStatus: null,
      needsConfirmation: false,
    });
  });

  it("once noChangeReferralWeek is configured, 'about the same' refers for review at or after that week", () => {
    const table: CheckinTable = { ...CHECKIN_TABLE, thresholds: { noChangeReferralWeek: 6 } };
    expect(
      decideCheckin({ warning: none, symptomChange: "same", weekNumber: 5 }, table).outcome,
    ).toBe("continue");
    expect(
      decideCheckin({ warning: none, symptomChange: "same", weekNumber: 6 }, table),
    ).toMatchObject({
      outcome: "refer_review",
      setStatus: "referred",
      needsConfirmation: false,
    });
  });

  it("better / not sure without warning signs → continue", () => {
    for (const symptomChange of ["better", "unsure"] as const) {
      expect(
        decideCheckin({ warning: none, symptomChange, weekNumber: 4 }, CHECKIN_TABLE),
      ).toMatchObject({
        outcome: "continue",
        setStatus: null,
      });
    }
  });

  it("requires the warning re-check and the symptom answer", () => {
    expect(() =>
      decideCheckin(
        { warning: { signs: [], none: null }, symptomChange: "better", weekNumber: 1 },
        CHECKIN_TABLE,
      ),
    ).toThrow(IncompleteVisitError);
    expect(() =>
      decideCheckin({ warning: none, symptomChange: null, weekNumber: 1 }, CHECKIN_TABLE),
    ).toThrow(IncompleteVisitError);
  });

  it("completion only upgrades 'continue'; referrals are never overridden", () => {
    const cont = decideCheckin(
      { warning: none, symptomChange: "better", weekNumber: 12 },
      CHECKIN_TABLE,
    );
    expect(applyCompletion(cont, true).setStatus).toBe("completed");
    expect(applyCompletion(cont, false).setStatus).toBeNull();
    const refer = decideCheckin(
      { warning: pain, symptomChange: "better", weekNumber: 12 },
      CHECKIN_TABLE,
    );
    expect(applyCompletion(refer, true).setStatus).toBe("referred");
  });
});

describe("paper tracker counts toward adherence and completion", () => {
  it("each reported day = 3 sessions; per week the higher of app and paper counts, never the sum", () => {
    const app: Tick[] = [
      { date: day(0), session: 1 },
      { date: day(1), session: 1 },
      { date: day(1), session: 2 },
    ]; // week 1: 3 app sessions
    const paper = new Map([[1, 2]]); // week 1: 2 days × 3 = 6 sessions
    const weeks = weeklyProgress(app, paper, START, day(6), PLAN_CONFIG);
    expect(weeks[0]).toMatchObject({
      week: 1,
      appSessions: 3,
      paperSessions: 6,
      counted: 6,
      source: "both",
      expected: 21,
    });
    expect(adherence(app, START, day(6), PLAN_CONFIG, paper)).toEqual({
      ticked: 6,
      expected: 21,
      ratio: 6 / 21,
    });

    const morePaper = new Map([[1, 0]]);
    expect(weeklyProgress(app, morePaper, START, day(6), PLAN_CONFIG)[0]).toMatchObject({
      counted: 3,
      source: "both",
    });
    expect(weeklyProgress(app, new Map(), START, day(6), PLAN_CONFIG)[0]?.source).toBe("app");
    expect(weeklyProgress([], paper, START, day(6), PLAN_CONFIG)[0]?.source).toBe("paper");
    expect(weeklyProgress([], new Map(), START, day(6), PLAN_CONFIG)[0]?.source).toBe("none");
  });

  it("paper days are capped at the days that have begun in that week", () => {
    const weeks = weeklyProgress([], new Map([[2, 7]]), START, day(9), PLAN_CONFIG); // week 2: 3 days elapsed
    expect(weeks).toHaveLength(2);
    expect(weeks[1]).toMatchObject({ elapsedDays: 3, paperSessions: 9, counted: 9, expected: 9 });
  });

  it("the latest report for a week wins", () => {
    const reports = latestPaperReports([
      {
        createdAt: 1,
        paperDaysByWeek: [
          { week: 1, days: 3 },
          { week: 2, days: 1 },
        ],
      },
      { createdAt: 2, paperDaysByWeek: [{ week: 2, days: 6 }] },
      { createdAt: 3, paperDaysByWeek: null },
    ]);
    expect([...reports]).toEqual([
      [1, 3],
      [2, 6],
    ]);
  });

  it("a paper-only participant can complete the 12 weeks", () => {
    const allWeeks = new Map(Array.from({ length: 12 }, (_, i) => [i + 1, 7] as [number, number]));
    expect(meetsCompletionRule([], START, day(83), PLAN_CONFIG, allWeeks)).toBe(true);
    const tenWeeks = new Map(Array.from({ length: 10 }, (_, i) => [i + 1, 7] as [number, number]));
    expect(meetsCompletionRule([], START, day(83), PLAN_CONFIG, tenWeeks)).toBe(true); // 210/252 ≥ 0.8
    const nineWeeks = new Map(Array.from({ length: 9 }, (_, i) => [i + 1, 7] as [number, number]));
    expect(meetsCompletionRule([], START, day(83), PLAN_CONFIG, nineWeeks)).toBe(false); // 189/252 < 0.8
  });

  it("no missed-days banner while she records on paper", () => {
    expect(showMissedDaysBanner([], START, day(10), PLAN_CONFIG)).toBe(true);
    expect(showMissedDaysBanner([], START, day(10), PLAN_CONFIG, new Map([[2, 3]]))).toBe(false);
    expect(showMissedDaysBanner([], START, day(10), PLAN_CONFIG, new Map([[1, 3]]))).toBe(false);
    expect(showMissedDaysBanner([], START, day(30), PLAN_CONFIG, new Map([[1, 3]]))).toBe(true);
  });
});
