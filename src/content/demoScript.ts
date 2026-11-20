/**
 * Demo mode script (SPEC §6.16). The exact sequence is the product team's call
 * (SPEC §12/§13.7): reorder, drop or retime steps here. Durations add up to
 * about 3 minutes.
 *
 * Everything in the demo is fictional and runs in memory. Nothing here, or in
 * the demo page, is ever written to Dexie or to localStorage.
 */
export type DemoSceneId =
  | "home"
  | "language"
  | "consent"
  | "questions"
  | "warning"
  | "nextStep"
  | "seat"
  | "card"
  | "plan"
  | "tracker"
  | "checkin"
  | "dashboard"
  | "referral";

export type DemoStep = { id: DemoSceneId; captionKey: string; seconds: number };

export const DEMO_SCRIPT: readonly DemoStep[] = [
  { id: "home", captionKey: "demoMode.steps.home", seconds: 10 },
  { id: "language", captionKey: "demoMode.steps.language", seconds: 14 },
  { id: "consent", captionKey: "demoMode.steps.consent", seconds: 14 },
  { id: "questions", captionKey: "demoMode.steps.questions", seconds: 16 },
  { id: "warning", captionKey: "demoMode.steps.warning", seconds: 12 },
  { id: "nextStep", captionKey: "demoMode.steps.nextStep", seconds: 12 },
  { id: "seat", captionKey: "demoMode.steps.seat", seconds: 20 },
  { id: "card", captionKey: "demoMode.steps.card", seconds: 14 },
  { id: "plan", captionKey: "demoMode.steps.plan", seconds: 14 },
  { id: "tracker", captionKey: "demoMode.steps.tracker", seconds: 14 },
  { id: "checkin", captionKey: "demoMode.steps.checkin", seconds: 14 },
  { id: "dashboard", captionKey: "demoMode.steps.dashboard", seconds: 12 },
  { id: "referral", captionKey: "demoMode.steps.referral", seconds: 14 },
];

export const DEMO_TOTAL_SECONDS = DEMO_SCRIPT.reduce((s, step) => s + step.seconds, 0);

/** The fictional "Demo participant" (shown only inside the sandbox). */
export const DEMO_PARTICIPANT = {
  code: "PS-DEMQ",
  answers: { q1: "yes", q2: "no", q3: "yes" },
  warning: { signs: [] as string[], none: true },
  referralWarning: { signs: ["pain"], none: false },
  symptomChange: "better",
} as const;

/** Step index and time within it for `elapsed` seconds (clamped). */
export function demoPosition(elapsed: number): {
  index: number;
  within: number;
  finished: boolean;
} {
  let start = 0;
  for (let i = 0; i < DEMO_SCRIPT.length; i++) {
    const end = start + DEMO_SCRIPT[i]!.seconds;
    if (elapsed < end) return { index: i, within: elapsed - start, finished: false };
    start = end;
  }
  return { index: DEMO_SCRIPT.length - 1, within: DEMO_SCRIPT.at(-1)!.seconds, finished: true };
}

/** Elapsed seconds at the start of step `index`. */
export function demoStepStart(index: number): number {
  return DEMO_SCRIPT.slice(0, Math.max(0, index)).reduce((s, step) => s + step.seconds, 0);
}
