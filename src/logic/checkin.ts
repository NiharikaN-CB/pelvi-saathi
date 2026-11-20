/**
 * Check-in escalation (SPEC §6.12, FR-PLAN-03/-05). Decided by a pure function
 * from the rule table in checkin.json (provisional, pending protocol approval).
 *
 * Hard-coded safety invariants on top of the table:
 *  1. any new warning sign → refer, participant set to "referred";
 *  2. symptoms "worse" → refer, never "continue";
 *  3. incomplete input (warning step or symptom question unanswered) throws.
 */
import type { CheckinOutcome, ParticipantStatus, SymptomChange } from "@/db/schema";
import { IncompleteVisitError, warningStepAnswered, type WarningState } from "./routing";

export type CheckinCondition = {
  anyWarningSign?: boolean;
  symptomChange?: SymptomChange;
  /** Name of a numeric config value (e.g. "noChangeReferralWeek"). */
  weekAtLeast?: string;
};

export type CheckinRule = {
  id: string;
  when: CheckinCondition;
  outcome: CheckinOutcome;
  setStatus: ParticipantStatus | null;
  reasonKey: string;
  /** What to do when `weekAtLeast` points at an unset (null) value. */
  whenThresholdUnset?: "recommend-with-worker-confirmation" | "skip";
};

export type CheckinTable = {
  rules: readonly CheckinRule[];
  default: { outcome: CheckinOutcome; setStatus: ParticipantStatus | null; reasonKey: string };
  /** Numeric config referenced by `weekAtLeast`; null = not yet set by the protocol. */
  thresholds: Record<string, number | null>;
};

export type CheckinInput = {
  warning: WarningState;
  symptomChange: SymptomChange | null;
  weekNumber: number;
};

export type CheckinDecision = {
  outcome: CheckinOutcome;
  setStatus: ParticipantStatus | null;
  ruleId: string;
  reasonKey: string;
  /**
   * True when the rule's timing is unset: the referral is shown as a
   * recommendation the worker must confirm (SPEC §6.12).
   */
  needsConfirmation: boolean;
};

const WARNING_REASON = "content.warningSigns.referral";
const WORSE_REASON = "content.checkin.outcomes.refer.worse";

export function decideCheckin(input: CheckinInput, table: CheckinTable): CheckinDecision {
  if (!warningStepAnswered(input.warning)) {
    throw new IncompleteVisitError("The warning-sign re-check must be answered");
  }
  if (input.symptomChange === null) {
    throw new IncompleteVisitError("The symptom question must be answered");
  }
  const anyWarningSign = input.warning.signs.length > 0;

  // Invariants: never let the table route these to "continue".
  if (anyWarningSign) {
    return {
      outcome: "refer",
      setStatus: "referred",
      ruleId: "safety-invariant",
      reasonKey: WARNING_REASON,
      needsConfirmation: false,
    };
  }
  if (input.symptomChange === "worse") {
    const rule = table.rules.find((r) => r.when.symptomChange === "worse");
    return {
      outcome: "refer",
      setStatus: "referred",
      ruleId: rule?.id ?? "safety-invariant",
      reasonKey: rule?.reasonKey ?? WORSE_REASON,
      needsConfirmation: false,
    };
  }

  for (const rule of table.rules) {
    const w = rule.when;
    if (w.anyWarningSign !== undefined && w.anyWarningSign !== anyWarningSign) continue;
    if (w.symptomChange !== undefined && w.symptomChange !== input.symptomChange) continue;
    let needsConfirmation = false;
    if (w.weekAtLeast !== undefined) {
      const threshold = table.thresholds[w.weekAtLeast] ?? null;
      if (threshold === null) {
        if (rule.whenThresholdUnset !== "recommend-with-worker-confirmation") continue;
        needsConfirmation = true;
      } else if (input.weekNumber < threshold) {
        continue;
      }
    }
    return {
      outcome: rule.outcome,
      setStatus: rule.setStatus,
      ruleId: rule.id,
      reasonKey: rule.reasonKey,
      needsConfirmation,
    };
  }
  return { ...table.default, ruleId: "default", needsConfirmation: false };
}

/**
 * Applies the worker's answer to a recommended referral: confirming keeps the
 * referral; declining falls back to the default outcome. Decisions that need
 * no confirmation are returned unchanged.
 */
export function resolveConfirmation(
  decision: CheckinDecision,
  confirmed: boolean,
  table: CheckinTable,
): CheckinDecision {
  if (!decision.needsConfirmation) return decision;
  return confirmed
    ? { ...decision, needsConfirmation: false }
    : { ...table.default, ruleId: "default-worker-declined", needsConfirmation: false };
}

/**
 * At or after the end of the plan, a "continue" check-in marks the
 * participant completed when the completion rule is met (SPEC §6.12, §9.3).
 * Referrals are never overridden.
 */
export function applyCompletion(
  decision: CheckinDecision,
  completionRuleMet: boolean,
): CheckinDecision {
  if (decision.outcome === "continue" && completionRuleMet) {
    return { ...decision, setStatus: "completed" };
  }
  return decision;
}
