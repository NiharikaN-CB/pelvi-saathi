import { describe, expect, it } from "vitest";
import { flattenResource, type Resource } from "@/logic/i18nCheck";
import en from "@/locales/en.json";

const strings = Object.entries(flattenResource(en as Resource));

describe("safety wording (SPEC §4)", () => {
  it("no string shows a score, severity or accuracy (FR-VIS-06, FR-SEAT-04)", () => {
    for (const [key, text] of strings) {
      expect(text, key).not.toMatch(/\bscor(e|es|ing)\b|severity|severe|accura(te|cy)/i);
    }
  });

  it("seat copy never claims to measure strength or diagnose (FR-SEAT-04)", () => {
    for (const [key, text] of strings.filter(([k]) => k.startsWith("content.seat."))) {
      expect(text, key).not.toMatch(/measur|strength|reading of muscle/i);
      // "diagnos…" may appear only in the approved negation.
      if (/diagnos/i.test(text)) expect(text, key).toMatch(/not a diagnostic device/i);
    }
  });

  it("no string says a woman has a condition", () => {
    for (const [key, text] of strings) {
      expect(text, key).not.toMatch(/\b(you|she) (have|has) (incontinence|prolapse|weakness)/i);
    }
  });

  it("uses the approved wording verbatim", () => {
    expect(en.content.warningSigns.referral).toBe(
      "A warning sign is present. Do not start the exercise programme; refer to the PHC doctor or locally approved care pathway.",
    );
    expect(en.content.screening.note).toBe(
      "These questions help decide the next step. They do not diagnose any condition.",
    );
    expect(en.content.seat.description).toBe(
      "An external training aid that provides a pressure cue intended to help identify bearing down/straining. It is not a diagnostic device.",
    );
    expect(en.content.warningSigns.redFlag).toBe(
      "If you notice a bulge or lump, pelvic pain or blood in urine — stop and see the PHC doctor.",
    );
    expect(en.banner.contentDraft).toBe(
      "Clinical content is a draft pending review — for demonstration and training only.",
    );
  });
});
