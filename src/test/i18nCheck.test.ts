import { describe, expect, it } from "vitest";
import { compareLanguage, flattenResource, releaseGate, syncMeta } from "@/logic/i18nCheck";

const source = {
  nav: { home: "Home" },
  content: { screening: { q1: "Question 1" }, other: "Other" },
};
const safety = (key: string) => key.startsWith("content.screening.");

describe("i18n completeness checker", () => {
  it("flattens nested resources to dotted keys", () => {
    expect(flattenResource(source)).toEqual({
      "nav.home": "Home",
      "content.screening.q1": "Question 1",
      "content.other": "Other",
    });
  });

  it("reports missing, empty and unreviewed keys, flagging safety-critical ones", () => {
    const report = compareLanguage({
      language: "kn",
      source,
      target: { nav: { home: "ಮುಖಪುಟ" }, content: { other: " " } },
      meta: { "nav.home": { reviewed: true, safetyCritical: false } },
      isSafetyCritical: safety,
    });
    expect(report.missing).toEqual(["content.other", "content.screening.q1"]);
    expect(report.missingSafetyCritical).toEqual(["content.screening.q1"]);
    expect(report.unreviewed).toEqual([]);
    expect(report.translatedKeys).toBe(1);
    expect(report.completenessPercent).toBe(33.3);
  });

  it("treats keys without a meta entry as unreviewed", () => {
    const report = compareLanguage({
      language: "hi",
      source,
      target: source,
      meta: {},
      isSafetyCritical: safety,
    });
    expect(report.missing).toEqual([]);
    expect(report.unreviewed).toHaveLength(3);
    expect(report.unreviewedSafetyCritical).toEqual(["content.screening.q1"]);
  });

  it("the release gate fails only for released languages missing safety-critical keys", () => {
    const missingCritical = compareLanguage({
      language: "kn",
      source,
      target: { nav: { home: "x" }, content: { other: "y" } },
      meta: {},
      isSafetyCritical: safety,
    });
    expect(releaseGate([missingCritical], ["en", "kn"]).ok).toBe(false);
    expect(releaseGate([missingCritical], ["en"]).ok).toBe(true);

    const missingNonCritical = compareLanguage({
      language: "kn",
      source,
      target: { content: { screening: { q1: "x" } } },
      meta: {},
      isSafetyCritical: safety,
    });
    expect(releaseGate([missingNonCritical], ["kn"]).ok).toBe(true);
  });

  it("meta sync adds new keys unreviewed, keeps reviews, drops stale keys", () => {
    const next = syncMeta(
      source,
      {
        "nav.home": { reviewed: true, safetyCritical: false },
        "gone.key": { reviewed: true, safetyCritical: true },
      },
      safety,
    );
    expect(next).toEqual({
      "content.other": { reviewed: false, safetyCritical: false },
      "content.screening.q1": { reviewed: false, safetyCritical: true },
      "nav.home": { reviewed: true, safetyCritical: false },
    });
  });
});
