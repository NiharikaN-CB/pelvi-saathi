import type { Outcome } from "@/db/schema";

export type StageKey = "screen" | "show" | "practise" | "refer" | "assess";

/**
 * Stepper stages for the visit header (SPEC §5.2, §2.3): Screen → Show →
 * Practise on the exercise path, Screen → Refer or Screen → Assess otherwise.
 * `currentIndex === stages.length` means every stage is complete.
 */
export function stepperModel(
  pathname: string,
  outcome: Outcome | null,
): { stages: StageKey[]; currentIndex: number } {
  const step = pathname.replace(/^\/visit\/?/, "").replace(/\/$/, "");
  const stages: StageKey[] =
    outcome === "refer"
      ? ["screen", "refer"]
      : outcome === "assess"
        ? ["screen", "assess"]
        : ["screen", "show", "practise"];

  const indexOf: Record<string, number> = {
    "": 0,
    start: 0,
    questions: 0,
    "warning-signs": 0,
    "next-step": 0,
    seat: 1,
    cards: 1,
    plan: 2,
    refer: 1,
    assess: 1,
    done: stages.length,
  };
  return { stages, currentIndex: Math.min(indexOf[step] ?? 0, stages.length) };
}
