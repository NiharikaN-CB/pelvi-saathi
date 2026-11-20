import i18n, { type TOptions } from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";
import { useCallback, useEffect, useState } from "react";

import en from "@/locales/en.json";
import kn from "@/locales/kn.json";
import hi from "@/locales/hi.json";
import { LANGUAGE_STORAGE_KEY, SOURCE_LANGUAGE, isLanguage, type Language } from "./config";
import type { MetaFile } from "@/logic/i18nCheck";

export * from "./config";

export const resources = {
  en: { translation: en },
  kn: { translation: kn },
  hi: { translation: hi },
} as const;

/**
 * Review metadata (*.meta.json) is loaded lazily: it is only needed for the
 * unreviewed-translation banner and the content-status page.
 */
const metaLoaders: Partial<Record<Language, () => Promise<{ default: unknown }>>> = {
  kn: () => import("@/locales/kn.meta.json"),
  hi: () => import("@/locales/hi.meta.json"),
};

export async function loadMeta(lng: Language): Promise<MetaFile | undefined> {
  const loader = metaLoaders[lng];
  if (!loader) return undefined;
  return (await loader()).default as MetaFile;
}

/** Reads the saved UI language. Client-only: returns the source language on the server. */
export function readStoredLanguage(): Language {
  if (typeof window === "undefined") return SOURCE_LANGUAGE;
  try {
    const value = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(value) ? value : SOURCE_LANGUAGE;
  } catch {
    return SOURCE_LANGUAGE;
  }
}

function applyDocumentLanguage(lng: Language) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lng;
}

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: readStoredLanguage(),
    fallbackLng: SOURCE_LANGUAGE,
    supportedLngs: ["en", "kn", "hi"],
    interpolation: { escapeValue: false },
    returnEmptyString: false,
    initAsync: false,
    react: { useSuspense: false },
  });
  applyDocumentLanguage(currentLanguage());
  i18n.on("languageChanged", (lng) => {
    if (isLanguage(lng)) applyDocumentLanguage(lng);
  });
}

export function currentLanguage(): Language {
  return isLanguage(i18n.language) ? i18n.language : SOURCE_LANGUAGE;
}

/** Switches language and remembers it. Never touches visit answers (SPEC §5.2). */
export async function setLanguage(lng: Language) {
  await i18n.changeLanguage(lng);
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
  } catch {
    /* storage unavailable: the choice still applies for this session */
  }
}

/** Returns to the source language without saving a preference (used after "Erase all data"). */
export async function resetLanguage() {
  await i18n.changeLanguage(SOURCE_LANGUAGE);
}

/** True if `key` has no translation in `lng` (so i18next would fall back to English). */
export function isMissingTranslation(key: string, lng: Language): boolean {
  if (lng === SOURCE_LANGUAGE) return false;
  const value: unknown = i18n.getResource(lng, "translation", key);
  return typeof value !== "string" || value.trim() === "";
}

/** True if the meta file has any string not yet reviewed by a clinical translator. */
export function metaHasUnreviewed(meta: MetaFile | undefined): boolean {
  if (!meta) return true;
  return Object.values(meta).some((entry) => !entry.reviewed);
}

/** Resolves whether `lng` contains unreviewed strings; false for the source language. */
export async function hasUnreviewedStrings(lng: Language): Promise<boolean> {
  if (lng === SOURCE_LANGUAGE) return false;
  return metaHasUnreviewed(await loadMeta(lng));
}

/** Hook form of hasUnreviewedStrings; false until known. */
export function useHasUnreviewedStrings(lng: Language): boolean {
  const [value, setValue] = useState(false);
  useEffect(() => {
    let live = true;
    setValue(false);
    void hasUnreviewedStrings(lng).then((v) => live && setValue(v));
    return () => {
      live = false;
    };
  }, [lng]);
  return value;
}

/** Text prefix used where a styled marker can't be shown (attributes, toasts, print titles). */
export const MISSING_PREFIX = "EN · ";

/**
 * App translation hook. `t` returns a plain string; when the active language has
 * no translation for the key, the English fallback is prefixed with "EN · " so it
 * is never silent (SPEC §8). Use the <T> component for body text, which shows the
 * dotted-underline marker with a tooltip instead.
 */
export function useT() {
  const { t: rawT, i18n: instance } = useTranslation();
  const lng: Language = isLanguage(instance.language) ? instance.language : SOURCE_LANGUAGE;
  const t = useCallback(
    (key: string, options?: TOptions): string => {
      const text = String(rawT(key, options ?? {}));
      return isMissingTranslation(key, lng) ? MISSING_PREFIX + text : text;
    },
    [rawT, lng],
  );
  const raw = useCallback(
    (key: string, options?: TOptions) => String(rawT(key, options ?? {})),
    [rawT],
  );
  const missing = useCallback((key: string) => isMissingTranslation(key, lng), [lng]);
  return { t, raw, missing, lng };
}

export default i18n;
