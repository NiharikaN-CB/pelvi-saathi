import { describe, expect, it } from "vitest";
import {
  generateCode,
  generateUniqueCode,
  isValidCode,
  normaliseCode,
  type CodeFormat,
} from "@/logic/participantCode";
import { addDays, daysBetween, isLocalDateString, todayLocal } from "@/lib/dates";
import { uuid } from "@/lib/ids";
import { plan } from "@/content";

const format: CodeFormat = plan.items.participantCode;

describe("participant codes", () => {
  it("uses the configured prefix, length and unambiguous alphabet", () => {
    expect(format.prefix).toBe("PS-");
    expect(format.length).toBe(4);
    for (const ch of ["0", "O", "1", "I"]) expect(format.alphabet).not.toContain(ch);
    for (let i = 0; i < 200; i++) expect(isValidCode(generateCode(format), format)).toBe(true);
  });

  it("is deterministic for a given random source", () => {
    expect(generateCode(format, () => 0)).toBe("PS-2222");
  });

  it("skips codes that are already taken", async () => {
    let n = 0;
    const seq = () => (n++ < 4 ? 0 : 1); // first code PS-2222, then PS-3333
    const code = await generateUniqueCode(format, async (c) => c === "PS-2222", seq);
    expect(code).toBe("PS-3333");
  });

  it("gives up after repeated collisions", async () => {
    await expect(
      generateUniqueCode(
        format,
        async () => true,
        () => 0,
        3,
      ),
    ).rejects.toThrow();
  });

  it("normalises typed codes", () => {
    expect(normaliseCode("ps 7kxq", format)).toBe("PS-7KXQ");
    expect(normaliseCode("7kxq", format)).toBe("PS-7KXQ");
    expect(normaliseCode("PS-7KX0", format)).toBeNull();
    expect(normaliseCode("PS-7KX", format)).toBeNull();
  });
});

describe("local dates", () => {
  it("formats and validates YYYY-MM-DD", () => {
    expect(todayLocal(new Date(2026, 10, 20, 23, 59))).toBe("2026-11-20");
    expect(isLocalDateString("2026-02-29")).toBe(false);
    expect(isLocalDateString("2028-02-29")).toBe(true);
  });

  it("counts calendar days across month ends", () => {
    expect(daysBetween("2026-11-20", "2026-12-01")).toBe(11);
    expect(addDays("2026-11-20", 83)).toBe("2027-02-11");
  });
});

describe("uuid", () => {
  it("produces RFC 4122 v4 ids", () => {
    expect(uuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
