/**
 * Next-step decision (SPEC §6.5, FR-VIS-05).
 *
 * The outcome comes from the data-driven table in routing.json. Two rules are
 * hard-coded as safety invariants on top of the table:
 *  1. any warning sign returns "refer", whatever the table says (§4.4);
 *  2. unanswered is never "No" (§4.3): incomplete input throws instead of
 *     being routed.
 */
import type { Outcome, YesNo } from "@/db/schema";

export type Answers = { q1: YesNo | null; q2: YesNo | null; q3: YesNo | null };
export type CompleteAnswers = { q1: YesNo; q2: YesNo; q3: YesNo };

export type WarningState = {
  /** Ids of ticked warning signs. */
  signs: readonly string[];
  /** true = "None of these signs are present" ticked; null = step not answered. */
  none: boolean | null;
};

export type RouteCondition = {
  anyWarningSign?: boolean;
  q1?: YesNo;
  q2?: YesNo;
  q3?: YesNo;
};

export type RouteRule = {
  id: string;
  when: RouteCondition;
  outcome: Outcome;
  guidanceKey?: string;
};

export type RoutingTable = {
  rules: readonly RouteRule[];
  default: { outcome: Outcome; guidanceKey?: string };
};

export type RouteDecision = {
  outcome: Outcome;
  /** Id of the matching rule, "safety-invariant" or "default". */
  ruleId: string;
  guidanceKey: string | null;
};

export class IncompleteVisitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IncompleteVisitError";
  }
}

export function answersComplete(answers: Answers): answers is CompleteAnswers {
  return answers.q1 !== null && answers.q2 !== null && answers.q3 !== null;
}

/** Unanswered questions, in order. */
export function unansweredQuestions(answers: Answers): ("q1" | "q2" | "q3")[] {
  return (["q1", "q2", "q3"] as const).filter((q) => answers[q] === null);
}

/** The warning-sign step is answered only by ticked signs or an explicit "None". */
export function warningStepAnswered(state: WarningState): boolean {
  return state.signs.length > 0 || state.none === true;
}

function matches(when: RouteCondition, answers: CompleteAnswers, anyWarningSign: boolean): boolean {
  if (when.anyWarningSign !== undefined && when.anyWarningSign !== anyWarningSign) return false;
  for (const q of ["q1", "q2", "q3"] as const) {
    const expected = when[q];
    if (expected !== undefined && expected !== answers[q]) return false;
  }
  return true;
}

/** Full decision with the matching rule (used for the assessment guidance text). */
export function matchNextStep(
  answers: Answers,
  warning: WarningState,
  table: RoutingTable,
): RouteDecision {
  if (!answersComplete(answers)) {
    throw new IncompleteVisitError("All three questions must be answered");
  }
  if (!warningStepAnswered(warning)) {
    throw new IncompleteVisitError("The warning-sign step must be answered");
  }
  const anyWarningSign = warning.signs.length > 0;
  // Safety invariant: never let the table route a warning sign anywhere but refer.
  if (anyWarningSign) return { outcome: "refer", ruleId: "safety-invariant", guidanceKey: null };

  for (const rule of table.rules) {
    if (matches(rule.when, answers, anyWarningSign)) {
      return { outcome: rule.outcome, ruleId: rule.id, guidanceKey: rule.guidanceKey ?? null };
    }
  }
  return {
    outcome: table.default.outcome,
    ruleId: "default",
    guidanceKey: table.default.guidanceKey ?? null,
  };
}

/** decideNextStep(answers, warningSigns, routingTable) → "refer" | "proceed" | "assess". */
export function decideNextStep(
  answers: Answers,
  warning: WarningState,
  table: RoutingTable,
): Outcome {
  return matchNextStep(answers, warning, table).outcome;
}
