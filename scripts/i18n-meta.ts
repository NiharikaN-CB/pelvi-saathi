/**
 * Creates/updates src/locales/<lang>.meta.json for every non-source language.
 * New keys are added as { reviewed: false, safetyCritical: <prefix rule> };
 * existing "reviewed" values set by a clinical translator are preserved.
 *
 * Usage: bun run i18n:meta
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { LANGUAGES, SOURCE_LANGUAGE, isSafetyCriticalKey } from "../src/i18n/config";
import { syncMeta, type MetaFile, type Resource } from "../src/logic/i18nCheck";

const dir = resolve(import.meta.dirname, "../src/locales");
const read = <T>(file: string): T => JSON.parse(readFileSync(resolve(dir, file), "utf8")) as T;

const source = read<Resource>(`${SOURCE_LANGUAGE}.json`);
for (const lang of LANGUAGES) {
  if (lang === SOURCE_LANGUAGE) continue;
  const metaFile = `${lang}.meta.json`;
  const existing: MetaFile = existsSync(resolve(dir, metaFile)) ? read<MetaFile>(metaFile) : {};
  const next = syncMeta(source, existing, isSafetyCriticalKey);
  writeFileSync(resolve(dir, metaFile), JSON.stringify(next, null, 2) + "\n");
  const critical = Object.values(next).filter((m) => m.safetyCritical).length;
  console.log(`${metaFile}: ${Object.keys(next).length} keys (${critical} safety-critical)`);
}
