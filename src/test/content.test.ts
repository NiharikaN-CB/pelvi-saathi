import { describe, expect, it } from "vitest";
import { ANY_CONTENT_DRAFT, CONTENT_VERSION, contentFileNames, contentMeta } from "@/content";
import { DEMO_DASHBOARD_FIGURES } from "@/content/demoData";
import { APP_VERSION } from "@/lib/version";
import pkg from "../../package.json";

describe("version stamping", () => {
  it("APP_VERSION comes from package.json", () => {
    expect(APP_VERSION).toBe(pkg.version);
  });

  it("CONTENT_VERSION combines every content file's version", () => {
    for (const name of contentFileNames) {
      expect(CONTENT_VERSION).toContain(`${name}@${contentMeta(name).contentVersion}`);
    }
    expect(CONTENT_VERSION.split(";")).toHaveLength(contentFileNames.length);
  });

  it("flags draft content while any file is a draft", () => {
    const anyDraft = contentFileNames.some((n) => contentMeta(n).reviewStatus === "draft");
    expect(ANY_CONTENT_DRAFT).toBe(anyDraft);
  });
});

describe("demo data", () => {
  it("holds the fixed fictional figures 48 / 6 / 39 / 17 and cannot be changed", () => {
    expect(DEMO_DASHBOARD_FIGURES).toEqual({
      screened: 48,
      referred: 6,
      started: 39,
      completed: 17,
    });
    expect(Object.isFrozen(DEMO_DASHBOARD_FIGURES)).toBe(true);
  });
});
