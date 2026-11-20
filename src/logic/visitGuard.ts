/**
 * Visit step guard (SPEC §4.4, FR-VIS-04, FR-PLAN-05).
 *
 * Decides whether a visit step may be shown for the current draft, or where to
 * send the worker instead. Any warning sign makes the seat, cards and plan
 * steps unreachable — by button, link or typed URL — and redirects to the
 * referral screen.
 */
import type { VisitDraftData } from "@/db/schema";
import { answersComplete, matchNextStep, warningStepAnswered, type RoutingTable } from "./routing";

export type GuardedStep =
  "questions" | "warning-signs" | "next-step" | "refer" | "assess" | "seat" | "cards" | "plan";

export type VisitPath =
  | "/visit/start"
  | "/visit/questions"
  | "/visit/warning-signs"
  | "/visit/next-step"
  | "/visit/refer"
  | "/visit/assess"
  | "/visit/seat"
  | "/visit/cards"
  | "/visit/plan";

/** Steps that make up exercise education; never reachable when flagged. */
export const EXERCISE_STEPS: readonly GuardedStep[] = ["seat", "cards", "plan"];

/**
 * Returns null if `step` may be shown, otherwise the path to redirect to.
 * `draft` is the active visit draft's data, or null if there is none.
 */
export function visitRedirect(
  step: GuardedStep,
  draft: VisitDraftData | null,
  table: RoutingTable,
): VisitPath | null {
  if (!draft) return "/visit/start";
  if (step === "questions") return null;

  if (!answersComplete(draft.answers)) return "/visit/questions";
  if (step === "warning-signs") return null;

  const warning = { signs: draft.warningSigns, none: draft.warningNone };
  if (!warningStepAnswered(warning)) return "/visit/warning-signs";
  if (step === "next-step") return null;

  const { outcome } = matchNextStep(draft.answers, warning, table);

  if (step === "refer") return outcome === "refer" ? null : "/visit/next-step";
  if (step === "assess") return outcome === "assess" ? null : "/visit/next-step";

  // Exercise path: seat → cards → plan.
  if (outcome === "refer") return "/visit/refer";
  if (outcome === "assess") return "/visit/assess";
  if (step === "seat") return null;
  if (draft.seatUsed === null) return "/visit/seat";
  if (step === "cards") return null;
  if (!draft.cardsShown) return "/visit/cards";
  return null; // plan
}
