export const LANGUAGES = ["en", "kn", "hi"] as const;
export type Language = (typeof LANGUAGES)[number];

export const SOURCE_LANGUAGE: Language = "en";

/**
 * Languages offered in this build. `npm run i18n:check` fails if any
 * safety-critical key is missing in one of these (SPEC §8).
 */
export const RELEASED_LANGUAGES: readonly Language[] = ["en", "kn", "hi"];

/** localStorage key for the UI language (SPEC §3: the only localStorage use besides the demo flag). */
export const LANGUAGE_STORAGE_KEY = "pelvisathi.language";

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);
}

/**
 * Safety-critical keys (SPEC §8): consent, privacy, screening questions, warning
 * signs, referral, the seat disclaimer, the "not a diagnosis" text, erase-data
 * text and the demo-data label. A key is safety-critical if it equals or starts
 * with one of these prefixes. Used to initialise *.meta.json; the meta files are
 * the source of truth afterwards.
 */
export const SAFETY_CRITICAL_PREFIXES: readonly string[] = [
  "visit.start.",
  "content.screening.",
  "content.warningSigns.",
  "content.routing.",
  "content.seat.description",
  "content.seat.trainingOnly",
  "content.seat.simulation",
  "content.seat.fallback.cue",
  "content.checkin.outcomes.refer.",
  "content.checkin.outcomes.referReview.",
  "content.metrics.referred.caveat",
  "content.evidence.statement",
  "content.evidence.limitations.",
  "content.demo.",
  "data.erase.",
  "banner.contentDraft",
];

export function isSafetyCriticalKey(key: string): boolean {
  return SAFETY_CRITICAL_PREFIXES.some((p) => key === p || key.startsWith(p));
}
