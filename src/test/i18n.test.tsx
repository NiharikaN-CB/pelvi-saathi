import { describe, expect, it, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";

import i18n, {
  LANGUAGES,
  MISSING_PREFIX,
  hasUnreviewedStrings,
  isMissingTranslation,
  isSafetyCriticalKey,
  setLanguage,
} from "@/i18n";
import { T } from "@/i18n/T";
import { contentFiles } from "@/content";
import { compareLanguage, flattenResource, type MetaFile, type Resource } from "@/logic/i18nCheck";
import en from "@/locales/en.json";
import kn from "@/locales/kn.json";
import hi from "@/locales/hi.json";
import knMeta from "@/locales/kn.meta.json";
import hiMeta from "@/locales/hi.meta.json";

/** Every string value under a property ending in "Key" or every item of a "...Keys" array. */
function collectContentKeys(node: unknown, out: string[] = [], prop = ""): string[] {
  if (typeof node === "string") {
    if (/Key$/.test(prop) || /Keys$/.test(prop)) out.push(node);
  } else if (Array.isArray(node)) {
    for (const child of node) collectContentKeys(child, out, prop);
  } else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) collectContentKeys(v, out, k);
  }
  return out;
}

const enFlat = flattenResource(en as Resource);

afterEach(async () => {
  await act(() => setLanguage("en"));
});

describe("content files", () => {
  it.each(Object.entries(contentFiles))(
    "%s references only keys that exist in en",
    (_name, file) => {
      const keys = collectContentKeys(file);
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) expect(enFlat[key], key).toBeTypeOf("string");
    },
  );

  it.each(Object.entries(contentFiles))("%s has contentVersion and reviewStatus", (_name, file) => {
    expect(file.contentVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(["draft", "approved"]).toContain(file.reviewStatus);
  });

  it("content files hold no English clinical text (only keys and ids)", () => {
    // Text-bearing languages must not be embedded in content files any more.
    for (const file of Object.values(contentFiles)) {
      const json = JSON.stringify(file);
      expect(json).not.toMatch(/"(en|kn|hi)":/);
    }
  });
});

describe("translations", () => {
  it.each([
    ["kn", kn, knMeta],
    ["hi", hi, hiMeta],
  ] as const)("%s has every key that en has", (language, target, meta) => {
    const report = compareLanguage({
      language,
      source: en as Resource,
      target: target as Resource,
      meta: meta as MetaFile,
      isSafetyCritical: isSafetyCriticalKey,
    });
    expect(report.missing).toEqual([]);
    expect(report.completenessPercent).toBe(100);
  });

  it.each([
    ["kn", knMeta],
    ["hi", hiMeta],
  ] as const)("%s meta covers every key and is marked unreviewed", (_language, meta) => {
    const entries = meta as MetaFile;
    expect(Object.keys(entries).sort()).toEqual(Object.keys(enFlat).sort());
    expect(Object.values(entries).every((m) => m.reviewed === false)).toBe(true);
  });

  it("tags safety-critical keys", () => {
    for (const key of [
      "content.screening.q1",
      "content.screening.note",
      "content.warningSigns.referral",
      "content.seat.description",
      "content.demo.caption",
      "banner.contentDraft",
    ]) {
      expect(isSafetyCriticalKey(key), key).toBe(true);
      expect((knMeta as MetaFile)[key]?.safetyCritical, key).toBe(true);
    }
    expect(isSafetyCriticalKey("nav.home")).toBe(false);
  });

  it("kn and hi are flagged as containing unreviewed strings; en is not", async () => {
    expect(await hasUnreviewedStrings("en")).toBe(false);
    expect(await hasUnreviewedStrings("kn")).toBe(true);
    expect(await hasUnreviewedStrings("hi")).toBe(true);
  });

  it("supports exactly en, kn and hi", () => {
    expect([...LANGUAGES]).toEqual(["en", "kn", "hi"]);
  });
});

describe("missing-translation marker", () => {
  const KEY = "test.onlyInEnglish";

  it("detects a key missing in kn", () => {
    i18n.addResource("en", "translation", KEY, "Only English");
    expect(isMissingTranslation(KEY, "kn")).toBe(true);
    expect(isMissingTranslation(KEY, "en")).toBe(false);
    expect(isMissingTranslation("nav.home", "kn")).toBe(false);
  });

  it("<T> shows English inside a marked span with an EN badge when missing", async () => {
    i18n.addResource("en", "translation", KEY, "Only English");
    await act(() => setLanguage("kn"));
    render(<T k={KEY} />);
    const marked = screen
      .getByText("Only English", { exact: false })
      .closest("[data-i18n-missing]");
    expect(marked).not.toBeNull();
    expect(marked).toHaveAttribute("title", "ಅನುವಾದ ಬಾಕಿ ಇದೆ");
    expect(marked?.textContent).toContain("EN");
  });

  it("<T> renders translated text plainly when present", async () => {
    await act(() => setLanguage("hi"));
    const { container } = render(<T k="nav.home" />);
    expect(container.textContent).toBe("होम");
    expect(container.querySelector("[data-i18n-missing]")).toBeNull();
  });

  it("sets <html lang> when the language changes", async () => {
    await act(() => setLanguage("kn"));
    expect(document.documentElement.lang).toBe("kn");
    await act(() => setLanguage("en"));
    expect(document.documentElement.lang).toBe("en");
  });

  it("exposes a text prefix for attribute contexts", () => {
    expect(MISSING_PREFIX).toBe("EN · ");
  });
});
