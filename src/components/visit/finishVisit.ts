import { ROUTING_TABLE } from "@/content/routingTable";
import { saveInitialVisit, type DraftRecord, type Outcome, type ParticipantRecord } from "@/db";
import { buildVisitRecord } from "@/logic/visitRecord";

/**
 * Saves the finished visit (and its participant, if a plan was issued) in one
 * transaction. Idempotent by visit UUID, so double taps are harmless.
 */
export async function finishVisit(
  draft: DraftRecord,
  expectedOutcome: Outcome,
  participant?: ParticipantRecord,
) {
  const visit = buildVisitRecord({
    id: draft.id,
    draft: draft.data,
    table: ROUTING_TABLE,
    expectedOutcome,
    completedAt: Date.now(),
  });
  return saveInitialVisit(participant ? { visit, participant } : { visit });
}
