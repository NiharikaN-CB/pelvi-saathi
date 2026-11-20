/**
 * Translation completeness check (SPEC §8).
 * Prints missing and unreviewed keys per language and exits with code 1 if any
 * safety-critical key is missing in a language listed in RELEASED_LANGUAGES.
 *
 * Usage: bun run i18n:check   (or: npm run i18n:check)
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  LANGUAGES,
  RELEASED_LANGUAGES,
  SOURCE_LANGUAGE,
  isSafetyCriticalKey,
} from "../src/i18n/config";
import { compareLanguage, releaseGate, type MetaFile, type Resource } from "../src/logic/i18nCheck";

const dir = resolve(import.meta.dirname, "../src/locales");
const read = <T>(file: string, fallback: T): T =>
  existsSync(resolve(dir, file))
    ? (JSON.parse(readFileSync(resolve(dir, file), "utf8")) as T)
    : fallback;

const source = read<Resource>(`${SOURCE_LANGUAGE}.json`, {});
const reports = LANGUAGES.map((language) =>
  compareLanguage({
    language,
    source,
    target: read<Resource>(`${language}.json`, {}),
    meta: read<MetaFile>(`${language}.meta.json`, {}),
    isSafetyCritical: isSafetyCriticalKey,
    isSourceLanguage: language === SOURCE_LANGUAGE,
  }),
);

const list = (title: string, keys: string[]) => {
  if (keys.length === 0) return;
  console.log(`    ${title} (${keys.length}):`);
  for (const key of keys.slice(0, 50)) console.log(`      - ${key}`);
  if (keys.length > 50) console.log(`      … and ${keys.length - 50} more`);
};

console.log(
  `Translation report (source: ${SOURCE_LANGUAGE}, released: ${RELEASED_LANGUAGES.join(", ")})\n`,
);
for (const r of reports) {
  console.log(
    `  ${r.language}: ${r.completenessPercent}% translated (${r.translatedKeys}/${r.totalKeys}), ` +
      `${r.reviewedKeys} reviewed, ${r.unreviewed.length} unreviewed ` +
      `(${r.unreviewedSafetyCritical.length} safety-critical)`,
  );
  list("MISSING safety-critical", r.missingSafetyCritical);
  list(
    "Missing",
    r.missing.filter((k) => !r.missingSafetyCritical.includes(k)),
  );
  list("Unreviewed safety-critical", r.unreviewedSafetyCritical);
}

const gate = releaseGate(reports, RELEASED_LANGUAGES);
if (!gate.ok) {
  console.error(
    `\nFAIL: safety-critical keys missing in released language(s): ${gate.failures.map((f) => f.language).join(", ")}`,
  );
  process.exit(1);
}
console.log("\nOK: no safety-critical keys missing in released languages.");
