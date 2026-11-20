/**
 * Builds the visit record saved when a visit is finished (SPEC §9.2).
 * Version stamps are added by the data layer at save time.
 */
import type { Outcome, VisitDraftData, VisitRecord } from "@/db/schema";
import { IncompleteVisitError, answersComplete, matchNextStep, type RoutingTable } from "./routing";

export type UnstampedVisit = Omit<VisitRecord, "appVersion" | "contentVersion">;

/**
 * The outcome is recomputed from the answers, never taken from the caller, so
 * a record can only ever be saved with the outcome the routing table gives.
 * Throws if the visit is incomplete, or if the caller is on the wrong path
 * (for example trying to finish a flagged visit as "proceed").
 */
export function buildVisitRecord(options: {
  id: string;
  draft: VisitDraftData;
  table: RoutingTable;
  expectedOutcome: Outcome;
  completedAt: number;
}): UnstampedVisit {
  const { id, draft, table, expectedOutcome, completedAt } = options;
  if (!answersComplete(draft.answers)) {
    throw new IncompleteVisitError("All three questions must be answered");
  }
  const outcome = matchNextStep(
    draft.answers,
    { signs: draft.warningSigns, none: draft.warningNone },
    table,
  ).outcome;
  if (outcome !== expectedOutcome) {
    throw new IncompleteVisitError(`Visit outcome is ${outcome}, not ${expectedOutcome}`);
  }

  const education = outcome === "proceed";
  if (education && (draft.seatUsed === null || !draft.cardsShown || !draft.participantCode)) {
    throw new IncompleteVisitError("Seat, cards and plan must be completed before finishing");
  }

  return {
    id,
    type: "initial",
    createdAt: draft.startedAt,
    completedAt,
    consent: true,
    answers: { ...draft.answers },
    warningSigns: [...draft.warningSigns],
    warningNone: draft.warningSigns.length === 0 && draft.warningNone === true,
    outcome,
    seatUsed: education ? draft.seatUsed : null,
    coverCleaned: education ? draft.coverCleaned : null,
    cardsShown: education ? draft.cardsShown : false,
    educationCompleted: education,
    participantCode: education ? draft.participantCode : null,
  };
}
