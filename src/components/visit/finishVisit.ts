import { ROUTING_TABLE } from "@/content/routingTable";
import { saveInitialVisit, type DraftRecord, type Outcome, type ParticipantRecord } from "@/db";
import { buildVisitRecord } from "@/logic/visitRecord";

/**
 * True between "Finish visit" and the visit-complete screen. Saving deletes
 * the draft, and without this flag the step guard would see "no visit in
 * progress" and redirect to /visit/start before the app reaches /visit/done.
 */
let finishing = false;

export function isFinishingVisit(): boolean {
  return finishing;
}

/** Called by the visit-complete screen once it is shown. */
export function clearFinishingVisit(): void {
  finishing = false;
}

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
  finishing = true;
  try {
    return await saveInitialVisit(participant ? { visit, participant } : { visit });
  } catch (error) {
    finishing = false;
    throw error;
  }
}
