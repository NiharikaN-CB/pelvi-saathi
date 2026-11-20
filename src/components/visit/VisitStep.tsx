import { useEffect, type ReactNode } from "react";
import { Navigate, redirect } from "@tanstack/react-router";
import { ROUTING_TABLE } from "@/content/routingTable";
import { getLatestDraft, updateDraft, type DraftRecord, type VisitStep as StepName } from "@/db";
import { useActiveDraft } from "@/hooks/useActiveDraft";
import { visitRedirect, type GuardedStep } from "@/logic/visitGuard";
import { isFinishingVisit } from "./finishVisit";

/**
 * Route `beforeLoad` guard: blocks direct navigation (typed URL, bookmark,
 * back button) to a step the active visit may not reach (SPEC §4.4).
 */
export async function guardVisitStep(step: GuardedStep): Promise<void> {
  const draft = await getLatestDraft();
  const target = visitRedirect(step, draft?.data ?? null, ROUTING_TABLE);
  if (target) throw redirect({ to: target, replace: true });
}

/**
 * Renders a visit step for the active draft. Re-checks the guard whenever the
 * draft changes (for example "End visit" in another tab) and records the step
 * so "Resume" returns here.
 */
export function VisitStep({
  step,
  children,
}: {
  step: GuardedStep;
  children: (draft: DraftRecord) => ReactNode;
}) {
  const active = useActiveDraft();
  const draft = active.draft;
  const target =
    active.status === "loading" ? null : visitRedirect(step, draft?.data ?? null, ROUTING_TABLE);

  useEffect(() => {
    if (draft && !target && draft.step !== step)
      void updateDraft(draft.id, { step: step as StepName });
  }, [draft, target, step]);

  if (active.status === "loading") return null;
  // While "Finish visit" is saving (which deletes the draft), stay put: the
  // page itself navigates to /visit/done.
  if (target && isFinishingVisit()) return null;
  if (target) return <Navigate to={target} replace />;
  return <>{children(draft!)}</>;
}
