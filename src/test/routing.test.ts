import { describe, expect, it } from "vitest";
import { ROUTING_TABLE } from "@/content/routingTable";
import { emptyDraftData } from "@/db";
import type { VisitDraftData, YesNo } from "@/db/schema";
import {
  IncompleteVisitError,
  decideNextStep,
  matchNextStep,
  unansweredQuestions,
  warningStepAnswered,
  type Answers,
  type RoutingTable,
} from "@/logic/routing";
import { visitRedirect, EXERCISE_STEPS } from "@/logic/visitGuard";
import { toggleNone, toggleSign } from "@/logic/warningToggle";
import { stepperModel } from "@/logic/visitStepper";
import { buildVisitRecord } from "@/logic/visitRecord";

const a = (q1: YesNo | null, q2: YesNo | null, q3: YesNo | null): Answers => ({ q1, q2, q3 });
const NONE = { signs: [], none: true };
const PAIN = { signs: ["pain"], none: false };

describe("decideNextStep (routing.json, SPEC §6.5)", () => {
  it.each([
    // q1, q2, q3, expected
    ["yes", "yes", "yes", "proceed"],
    ["yes", "no", "no", "proceed"],
    ["yes", "yes", "no", "proceed"],
    ["no", "yes", "yes", "assess"],
    ["no", "yes", "no", "assess"],
    ["no", "no", "yes", "assess"],
    ["no", "no", "no", "assess"],
  ] as const)("Q1=%s Q2=%s Q3=%s, no warning sign → %s", (q1, q2, q3, expected) => {
    expect(decideNextStep(a(q1, q2, q3), NONE, ROUTING_TABLE)).toBe(expected);
  });

  it.each([
    ["yes", "yes", "yes"],
    ["yes", "no", "no"],
    ["no", "no", "no"],
  ] as const)("any warning sign → refer, whatever the answers (%s/%s/%s)", (q1, q2, q3) => {
    expect(decideNextStep(a(q1, q2, q3), PAIN, ROUTING_TABLE)).toBe("refer");
    expect(
      decideNextStep(a(q1, q2, q3), { signs: ["bulge", "blood"], none: false }, ROUTING_TABLE),
    ).toBe("refer");
  });

  it("the warning-sign rule is a hard-coded invariant, even if the table says otherwise", () => {
    const badTable: RoutingTable = {
      rules: [{ id: "bad", when: {}, outcome: "proceed" }],
      default: { outcome: "proceed" },
    };
    expect(decideNextStep(a("yes", "no", "no"), PAIN, badTable)).toBe("refer");
    expect(matchNextStep(a("yes", "no", "no"), PAIN, badTable).ruleId).toBe("safety-invariant");
  });

  it("Q3 is recorded but does not change the route", () => {
    for (const q1 of ["yes", "no"] as const)
      for (const q2 of ["yes", "no"] as const)
        expect(decideNextStep(a(q1, q2, "yes"), NONE, ROUTING_TABLE)).toBe(
          decideNextStep(a(q1, q2, "no"), NONE, ROUTING_TABLE),
        );
  });

  it("gives the assessment guidance from the table", () => {
    expect(matchNextStep(a("no", "no", "no"), NONE, ROUTING_TABLE).guidanceKey).toBe(
      "content.routing.guidance.noLeakage",
    );
    expect(matchNextStep(a("no", "yes", "no"), NONE, ROUTING_TABLE).guidanceKey).toBe(
      "content.routing.guidance.urge",
    );
  });
});

describe('unanswered is never "No" (SPEC §4.3, FR-VIS-02)', () => {
  it.each([
    [a(null, null, null)],
    [a("no", null, null)],
    [a("no", "no", null)],
    [a(null, "no", "no")],
  ])("incomplete answers throw instead of routing: %o", (answers) => {
    expect(() => decideNextStep(answers, NONE, ROUTING_TABLE)).toThrow(IncompleteVisitError);
  });

  it("an unanswered warning-sign step throws instead of meaning 'none'", () => {
    expect(() =>
      decideNextStep(a("yes", "no", "no"), { signs: [], none: null }, ROUTING_TABLE),
    ).toThrow(IncompleteVisitError);
    expect(() =>
      decideNextStep(a("yes", "no", "no"), { signs: [], none: false }, ROUTING_TABLE),
    ).toThrow(IncompleteVisitError);
  });

  it("lists unanswered questions and recognises an explicit 'None'", () => {
    expect(unansweredQuestions(a("yes", null, null))).toEqual(["q2", "q3"]);
    expect(warningStepAnswered({ signs: [], none: null })).toBe(false);
    expect(warningStepAnswered({ signs: [], none: true })).toBe(true);
    expect(warningStepAnswered(PAIN)).toBe(true);
  });
});

describe("warning-sign checklist toggles (SPEC §6.4)", () => {
  const blank = { signs: [], none: null };
  it("ticking a sign clears None, ticking None clears signs", () => {
    const none = toggleNone(blank, true);
    expect(none).toEqual({ signs: [], none: true });
    const pain = toggleSign(none, "pain", true);
    expect(pain).toEqual({ signs: ["pain"], none: false });
    expect(toggleNone(pain, true)).toEqual({ signs: [], none: true });
  });

  it("unticking the last sign returns to 'not answered', not 'none'", () => {
    const pain = toggleSign(blank, "pain", true);
    expect(toggleSign(pain, "pain", false)).toEqual({ signs: [], none: null });
    expect(toggleNone({ signs: [], none: true }, false)).toEqual({ signs: [], none: null });
  });
});

function draftWith(patch: Partial<VisitDraftData>): VisitDraftData {
  return { ...emptyDraftData(1), ...patch };
}

describe("visit route guard (SPEC §4.4, FR-VIS-04, FR-PLAN-05)", () => {
  const flagged = draftWith({
    answers: a("yes", "no", "no"),
    warningSigns: ["pain"],
    warningNone: false,
  });
  const proceed = draftWith({ answers: a("yes", "no", "no"), warningNone: true });
  const assess = draftWith({ answers: a("no", "no", "no"), warningNone: true });

  it.each(EXERCISE_STEPS)(
    "a flagged visit can never reach %s — it goes to /visit/refer",
    (step) => {
      expect(visitRedirect(step, flagged, ROUTING_TABLE)).toBe("/visit/refer");
      // Even if the seat/cards were somehow recorded, the plan stays blocked.
      expect(
        visitRedirect(
          step,
          { ...flagged, seatUsed: "yes", cardsShown: true, participantCode: "PS-2222" },
          ROUTING_TABLE,
        ),
      ).toBe("/visit/refer");
    },
  );

  it("a flagged visit reaches the referral screen but not the assessment screen", () => {
    expect(visitRedirect("refer", flagged, ROUTING_TABLE)).toBeNull();
    expect(visitRedirect("assess", flagged, ROUTING_TABLE)).toBe("/visit/next-step");
  });

  it("an assess visit cannot reach the exercise path or the referral screen", () => {
    for (const step of EXERCISE_STEPS)
      expect(visitRedirect(step, assess, ROUTING_TABLE)).toBe("/visit/assess");
    expect(visitRedirect("refer", assess, ROUTING_TABLE)).toBe("/visit/next-step");
    expect(visitRedirect("assess", assess, ROUTING_TABLE)).toBeNull();
  });

  it("the exercise path runs in order: seat → cards → plan", () => {
    expect(visitRedirect("seat", proceed, ROUTING_TABLE)).toBeNull();
    expect(visitRedirect("cards", proceed, ROUTING_TABLE)).toBe("/visit/seat");
    expect(visitRedirect("plan", proceed, ROUTING_TABLE)).toBe("/visit/seat");
    const seatDone = { ...proceed, seatUsed: "unavailable" as const };
    expect(visitRedirect("cards", seatDone, ROUTING_TABLE)).toBeNull();
    expect(visitRedirect("plan", seatDone, ROUTING_TABLE)).toBe("/visit/cards");
    expect(visitRedirect("plan", { ...seatDone, cardsShown: true }, ROUTING_TABLE)).toBeNull();
    expect(visitRedirect("refer", proceed, ROUTING_TABLE)).toBe("/visit/next-step");
  });

  it("incomplete visits are sent back to the first unfinished step", () => {
    expect(visitRedirect("questions", null, ROUTING_TABLE)).toBe("/visit/start");
    expect(visitRedirect("seat", null, ROUTING_TABLE)).toBe("/visit/start");
    const blank = draftWith({});
    expect(visitRedirect("questions", blank, ROUTING_TABLE)).toBeNull();
    expect(visitRedirect("warning-signs", blank, ROUTING_TABLE)).toBe("/visit/questions");
    expect(visitRedirect("seat", blank, ROUTING_TABLE)).toBe("/visit/questions");
    const answered = draftWith({ answers: a("yes", "no", "no") });
    expect(visitRedirect("warning-signs", answered, ROUTING_TABLE)).toBeNull();
    expect(visitRedirect("next-step", answered, ROUTING_TABLE)).toBe("/visit/warning-signs");
    expect(visitRedirect("seat", answered, ROUTING_TABLE)).toBe("/visit/warning-signs");
  });
});

describe("visit stepper", () => {
  it("shows Screen → Show → Practise, or Screen → Refer / Assess", () => {
    expect(stepperModel("/visit/questions", null)).toEqual({
      stages: ["screen", "show", "practise"],
      currentIndex: 0,
    });
    expect(stepperModel("/visit/cards", "proceed").currentIndex).toBe(1);
    expect(stepperModel("/visit/plan", "proceed").currentIndex).toBe(2);
    expect(stepperModel("/visit/refer", "refer")).toEqual({
      stages: ["screen", "refer"],
      currentIndex: 1,
    });
    expect(stepperModel("/visit/assess", "assess").stages).toEqual(["screen", "assess"]);
    expect(stepperModel("/visit/done", "refer").currentIndex).toBe(2);
  });
});

describe("visit record", () => {
  const flagged = draftWith({
    answers: a("yes", "yes", "no"),
    warningSigns: ["pain"],
    warningNone: false,
  });

  it("records the outcome from the table, with no education fields on the referral path", () => {
    const record = buildVisitRecord({
      id: "v",
      draft: flagged,
      table: ROUTING_TABLE,
      expectedOutcome: "refer",
      completedAt: 9,
    });
    expect(record).toMatchObject({
      id: "v",
      type: "initial",
      createdAt: 1,
      completedAt: 9,
      consent: true,
      answers: { q1: "yes", q2: "yes", q3: "no" },
      warningSigns: ["pain"],
      warningNone: false,
      outcome: "refer",
      seatUsed: null,
      coverCleaned: null,
      cardsShown: false,
      educationCompleted: false,
      participantCode: null,
    });
  });

  it("refuses to save a flagged visit as proceed", () => {
    expect(() =>
      buildVisitRecord({
        id: "v",
        draft: flagged,
        table: ROUTING_TABLE,
        expectedOutcome: "proceed",
        completedAt: 9,
      }),
    ).toThrow(IncompleteVisitError);
  });

  it("refuses incomplete visits and proceed visits without education", () => {
    expect(() =>
      buildVisitRecord({
        id: "v",
        draft: draftWith({}),
        table: ROUTING_TABLE,
        expectedOutcome: "assess",
        completedAt: 9,
      }),
    ).toThrow(IncompleteVisitError);
    const proceed = draftWith({ answers: a("yes", "no", "no"), warningNone: true });
    expect(() =>
      buildVisitRecord({
        id: "v",
        draft: proceed,
        table: ROUTING_TABLE,
        expectedOutcome: "proceed",
        completedAt: 9,
      }),
    ).toThrow(IncompleteVisitError);
  });
});
