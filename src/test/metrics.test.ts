import { describe, expect, it } from "vitest";
import { PLAN_CONFIG } from "@/content/tables";
import type { CheckinRecord, ParticipantRecord, TrackerTickRecord, VisitRecord } from "@/db/schema";
import { addDays, parseLocalDate } from "@/lib/dates";
import { computeRealMetrics, rangeStartDate, type MetricInput } from "@/logic/metrics";

const TODAY = "2026-11-20";
const at = (date: string) => parseLocalDate(date).getTime() + 12 * 3600_000; // midday local

function visit(
  id: string,
  outcome: VisitRecord["outcome"],
  date = TODAY,
  patch: Partial<VisitRecord> = {},
): VisitRecord {
  return {
    id,
    type: "initial",
    createdAt: at(date),
    completedAt: at(date),
    consent: true,
    answers: { q1: "yes", q2: "no", q3: "no" },
    warningSigns: outcome === "refer" ? ["pain"] : [],
    warningNone: outcome !== "refer",
    outcome,
    seatUsed: outcome === "proceed" ? "yes" : null,
    coverCleaned: null,
    cardsShown: outcome === "proceed",
    educationCompleted: outcome === "proceed",
    participantCode: outcome === "proceed" ? `PS-${id}` : null,
    appVersion: "a",
    contentVersion: "c",
    ...patch,
  };
}

function participant(
  code: string,
  startDaysAgo: number,
  status: ParticipantRecord["status"] = "active",
): ParticipantRecord {
  return {
    code,
    createdAt: 0,
    planStartDate: addDays(TODAY, -startDaysAgo),
    status,
    firstVisitId: "v",
  };
}

function checkin(
  code: string,
  outcome: CheckinRecord["outcome"],
  date = TODAY,
  patch: Partial<CheckinRecord> = {},
): CheckinRecord {
  return {
    id: `${code}-${outcome}-${date}`,
    participantCode: code,
    createdAt: at(date),
    weekNumber: 1,
    daysPractisedReported: null,
    trackerSource: "app",
    paperDaysByWeek: null,
    symptomChange: "better",
    warningSigns: [],
    warningNone: true,
    notes: [],
    outcome,
    appVersion: "a",
    contentVersion: "c",
    ...patch,
  };
}

const empty: MetricInput = { visits: [], participants: [], checkins: [], ticks: [] };
const run = (input: Partial<MetricInput>, range: "7d" | "30d" | "all" = "all") =>
  computeRealMetrics({ ...empty, ...input }, { today: TODAY, range }, PLAN_CONFIG);

describe("real metrics (metrics.json, SPEC §9.3)", () => {
  it("no records → all zeros and no real entries", () => {
    expect(run({})).toMatchObject({
      screened: 0,
      referred: 0,
      started: 0,
      completed: 0,
      adherence: { ticked: 0, expected: 0, ratio: 0 },
      hasRealEntries: false,
    });
  });

  it("journeys 1 and 2: a proceed visit adds screened + started; a refer visit adds screened + referred only", () => {
    const m = run({ visits: [visit("A", "proceed"), visit("B", "refer"), visit("C", "assess")] });
    expect(m).toMatchObject({ screened: 3, started: 1, referred: 1, hasRealEntries: true });
  });

  it("started requires education completed; referred visits never count as started", () => {
    const m = run({
      visits: [visit("A", "proceed", TODAY, { educationCompleted: false }), visit("B", "refer")],
    });
    expect(m.started).toBe(0);
  });

  it("referred counts refer visits plus distinct participants referred at check-in", () => {
    const m = run({
      visits: [visit("B", "refer")],
      checkins: [
        checkin("PS-1", "refer"),
        checkin("PS-1", "refer_review", addDays(TODAY, -1)),
        checkin("PS-2", "refer_review"),
        checkin("PS-3", "continue"),
      ],
    });
    expect(m.referred).toBe(3); // 1 visit + PS-1 + PS-2
    expect(m.screened).toBe(1); // check-ins are not screenings
  });

  it("completed: plan reached day 84 and adherence ≥ 80%, app or paper; referred never completes", () => {
    const paperAll = Array.from({ length: 12 }, (_, i) => ({ week: i + 1, days: 7 }));
    const m = run({
      participants: [
        participant("PS-P", 90), // paper only, complete
        participant("PS-L", 90), // nothing recorded
        participant("PS-R", 90, "referred"),
        participant("PS-N", 40), // not at day 84 yet
      ],
      checkins: [
        checkin("PS-P", "continue", TODAY, { trackerSource: "paper", paperDaysByWeek: paperAll }),
        checkin("PS-R", "continue", TODAY, { trackerSource: "paper", paperDaysByWeek: paperAll }),
        checkin("PS-N", "continue", TODAY, { trackerSource: "paper", paperDaysByWeek: paperAll }),
      ],
    });
    expect(m.completed).toBe(1);
  });

  it("adherence pools active and completed participants, per-week max of app and paper", () => {
    const start = addDays(TODAY, -6); // one full week elapsed
    const ticks: TrackerTickRecord[] = [1, 2, 3].map((s) => ({
      participantCode: "PS-A",
      date: start,
      session: s as 1 | 2 | 3,
      tickedAt: 0,
    }));
    const m = run({
      participants: [
        participant("PS-A", 6),
        participant("PS-B", 6),
        participant("PS-X", 6, "referred"),
      ],
      ticks,
      checkins: [
        checkin("PS-B", "continue", TODAY, {
          trackerSource: "paper",
          paperDaysByWeek: [{ week: 1, days: 7 }],
        }),
      ],
    });
    // PS-A: 3 of 21 (app); PS-B: 21 of 21 (paper); PS-X excluded.
    expect(m.adherence).toEqual({ ticked: 24, expected: 42, ratio: 24 / 42 });
    expect(m.weeksBySource).toEqual({ app: 1, paper: 1, both: 0, none: 0 });
  });

  it("the date range filters visits, check-ins and plan weeks", () => {
    expect(rangeStartDate("7d", TODAY)).toBe(addDays(TODAY, -6));
    expect(rangeStartDate("30d", TODAY)).toBe(addDays(TODAY, -29));
    expect(rangeStartDate("all", TODAY)).toBeNull();
    const input = {
      visits: [
        visit("A", "proceed"),
        visit("B", "refer", addDays(TODAY, -10)),
        visit("C", "assess", addDays(TODAY, -40)),
      ],
      checkins: [checkin("PS-1", "refer", addDays(TODAY, -20))],
    };
    expect(run(input, "7d")).toMatchObject({ screened: 1, referred: 0, started: 1 });
    expect(run(input, "30d")).toMatchObject({ screened: 2, referred: 2, started: 1 });
    expect(run(input, "all")).toMatchObject({ screened: 3, referred: 2, started: 1 });
  });
});
