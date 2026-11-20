/**
 * Pure translation-completeness logic (SPEC §8, §6.17). Shared by the
 * `i18n:check` script, the /about-content page and the unit tests.
 */

export type Resource = { [key: string]: string | Resource };
export type KeyMeta = { reviewed: boolean; safetyCritical: boolean };
export type MetaFile = Record<string, KeyMeta>;

/** Flattens nested resources to dotted keys: { a: { b: "x" } } → { "a.b": "x" }. */
export function flattenResource(resource: Resource, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(resource)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out[key] = v;
    else Object.assign(out, flattenResource(v, key));
  }
  return out;
}

export type LanguageReport = {
  language: string;
  totalKeys: number;
  translatedKeys: number;
  reviewedKeys: number;
  /** translated ÷ total, 0–100, one decimal. */
  completenessPercent: number;
  missing: string[];
  missingSafetyCritical: string[];
  unreviewed: string[];
  unreviewedSafetyCritical: string[];
};

/**
 * Compares one target language with the source language.
 * - A key is "missing" if it is absent or an empty string in the target.
 * - A key is "unreviewed" if it is present but its meta entry is not reviewed
 *   (a missing meta entry counts as unreviewed).
 * - A key is safety-critical if its meta entry says so, or if `isSafetyCritical`
 *   returns true (covers keys that have no meta entry yet).
 */
export function compareLanguage(options: {
  language: string;
  source: Resource;
  target: Resource;
  meta: MetaFile;
  isSafetyCritical: (key: string) => boolean;
  isSourceLanguage?: boolean;
}): LanguageReport {
  const { language, source, target, meta, isSafetyCritical, isSourceLanguage = false } = options;
  const sourceKeys = Object.keys(flattenResource(source)).sort();
  const targetFlat = flattenResource(target);

  const missing: string[] = [];
  const unreviewed: string[] = [];
  for (const key of sourceKeys) {
    const value = targetFlat[key];
    if (value === undefined || value.trim() === "") {
      missing.push(key);
    } else if (!isSourceLanguage && meta[key]?.reviewed !== true) {
      unreviewed.push(key);
    }
  }
  const critical = (key: string) => meta[key]?.safetyCritical === true || isSafetyCritical(key);
  const total = sourceKeys.length;
  const translated = total - missing.length;
  return {
    language,
    totalKeys: total,
    translatedKeys: translated,
    reviewedKeys: isSourceLanguage ? translated : translated - unreviewed.length,
    completenessPercent: total === 0 ? 100 : Math.round((translated / total) * 1000) / 10,
    missing,
    missingSafetyCritical: missing.filter(critical),
    unreviewed,
    unreviewedSafetyCritical: unreviewed.filter(critical),
  };
}

/**
 * The release gate: fails if any released language is missing a safety-critical key.
 */
export function releaseGate(reports: LanguageReport[], released: readonly string[]) {
  const failures = reports.filter(
    (r) => released.includes(r.language) && r.missingSafetyCritical.length > 0,
  );
  return { ok: failures.length === 0, failures };
}

/**
 * Returns an updated meta file for `target`: every source key gets an entry
 * (new ones default to reviewed:false), safety-critical flags are OR-ed with the
 * prefix rule, and entries for keys no longer in the source are dropped.
 */
export function syncMeta(
  source: Resource,
  meta: MetaFile,
  isSafetyCritical: (key: string) => boolean,
): MetaFile {
  const out: MetaFile = {};
  for (const key of Object.keys(flattenResource(source)).sort()) {
    const existing = meta[key];
    out[key] = {
      reviewed: existing?.reviewed ?? false,
      safetyCritical: (existing?.safetyCritical ?? false) || isSafetyCritical(key),
    };
  }
  return out;
}
