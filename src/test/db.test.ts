import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  PelviSaathiDB,
  SCHEMA,
  TABLE_NAMES,
  __setDbForTests,
  countRecords,
  createVisitDraft,
  db,
  discardDraft,
  eraseAllData,
  getDraft,
  getLatestDraft,
  getSetting,
  getTicks,
  issueParticipantCode,
  saveCheckin,
  saveInitialVisit,
  setSetting,
  setTick,
  updateDraft,
  type CheckinRecord,
  type DraftRecord,
  type ParticipantRecord,
  type SettingRecord,
  type TableName,
  type TrackerTickRecord,
  type VisitRecord,
} from "@/db";
import { CONTENT_VERSION } from "@/content";
import { APP_VERSION } from "@/lib/version";
import { uuid } from "@/lib/ids";
import { flattenResource, type Resource } from "@/logic/i18nCheck";
import en from "@/locales/en.json";
import kn from "@/locales/kn.json";
import hi from "@/locales/hi.json";

let testDb: PelviSaathiDB;

beforeEach(async () => {
  testDb = new PelviSaathiDB(`test-${uuid()}`);
  await testDb.open();
  __setDbForTests(testDb);
  window.localStorage.clear();
});

afterEach(async () => {
  await testDb.delete();
  __setDbForTests(null);
});

const VISIT_ID = "7f1f3a7e-3d2b-4c6e-9f00-0a1b2c3d4e5f";

function visitInput(overrides: Partial<VisitRecord> = {}) {
  return {
    id: VISIT_ID,
    type: "initial" as const,
    createdAt: 1_000,
    completedAt: 2_000,
    consent: true as const,
    answers: { q1: "yes" as const, q2: "no" as const, q3: "no" as const },
    warningSigns: [],
    warningNone: true,
    outcome: "proceed" as const,
    seatUsed: "yes" as const,
    coverCleaned: true,
    cardsShown: true,
    educationCompleted: true,
    participantCode: "PS-7KXQ",
    ...overrides,
  };
}

const participant: ParticipantRecord = {
  code: "PS-7KXQ",
  createdAt: 2_000,
  planStartDate: "2026-11-20",
  status: "active",
  firstVisitId: VISIT_ID,
};

describe("schema", () => {
  // One fully-populated example of each record type. If a field is added to a
  // record type without adding it to SCHEMA (and so to /data), this fails.
  const samples: { [K in TableName]: object } = {
    settings: { key: "demoDashboardEnabled", value: false } satisfies SettingRecord,
    drafts: { id: "x", step: "questions", data: {}, updatedAt: 0 } satisfies Omit<
      DraftRecord,
      "data"
    > & { data: object },
    participants: participant satisfies ParticipantRecord,
    visits: {
      ...visitInput(),
      appVersion: "a",
      contentVersion: "c",
    } satisfies VisitRecord,
    trackerTicks: {
      participantCode: "PS-7KXQ",
      date: "2026-11-20",
      session: 1,
      tickedAt: 0,
    } satisfies TrackerTickRecord,
    checkins: {
      id: "c",
      participantCode: "PS-7KXQ",
      createdAt: 0,
      weekNumber: 1,
      daysPractisedReported: null,
      trackerSource: "app" as const,
      paperDaysByWeek: null,
      symptomChange: "better",
      warningSigns: [],
      warningNone: true,
      notes: [],
      outcome: "continue",
      appVersion: "a",
      contentVersion: "c",
    } satisfies CheckinRecord,
  };

  it.each(TABLE_NAMES)("SCHEMA lists every field of %s", (table) => {
    expect([...SCHEMA[table].fields].sort()).toEqual(Object.keys(samples[table]).sort());
  });

  it("has no identifying or free-text fields (FR-DATA-02)", () => {
    const forbidden = /name|phone|photo|address|age|birth|dob|note(?!s$)|comment|text|free/i;
    for (const table of TABLE_NAMES) {
      for (const field of SCHEMA[table].fields)
        expect(field, `${table}.${field}`).not.toMatch(forbidden);
    }
  });

  it.each([
    ["en", en],
    ["kn", kn],
    ["hi", hi],
  ] as const)("/data has a %s description for every table and field", (_lng, resource) => {
    const flat = flattenResource(resource as Resource);
    for (const table of TABLE_NAMES) {
      expect(flat[`data.tables.${table}.title`], table).toBeTruthy();
      expect(flat[`data.tables.${table}.purpose`], table).toBeTruthy();
      for (const field of SCHEMA[table].fields) {
        expect(flat[`data.fields.${table}.${field}`], `${table}.${field}`).toBeTruthy();
      }
    }
  });
});

describe("settings", () => {
  it("defaults the demo dashboard toggle to off and persists changes", async () => {
    expect(await getSetting("demoDashboardEnabled")).toBe(false);
    await setSetting("demoDashboardEnabled", true);
    expect(await getSetting("demoDashboardEnabled")).toBe(true);
  });
});

describe("drafts", () => {
  it("creates a draft with every answer unanswered (null, never 'no')", async () => {
    const draft = await createVisitDraft(["private", "gentle"], 10);
    expect(draft.data.answers).toEqual({ q1: null, q2: null, q3: null });
    expect(draft.data.warningNone).toBeNull();
    expect(draft.data.privacyChecks).toEqual(["private", "gentle"]);
    expect(await getDraft(draft.id)).toEqual(draft);
  });

  it("merges updates, keeps earlier answers and returns the latest draft", async () => {
    const a = await createVisitDraft([], 10);
    const b = await createVisitDraft([], 20);
    await updateDraft(a.id, { data: { answers: { q1: "yes", q2: null, q3: null } } }, 30);
    await updateDraft(a.id, { step: "warning-signs" }, 40);
    const latest = await getLatestDraft();
    expect(latest?.id).toBe(a.id);
    expect(latest?.step).toBe("warning-signs");
    expect(latest?.data.answers.q1).toBe("yes");
    await discardDraft(a.id);
    expect((await getLatestDraft())?.id).toBe(b.id);
  });

  it("updating a missing draft does nothing", async () => {
    expect(await updateDraft("missing", { step: "seat" })).toBeUndefined();
    expect(await db().drafts.count()).toBe(0);
  });
});

describe("saving a visit", () => {
  it("saves visit and participant together, stamps versions and deletes the draft", async () => {
    await db().drafts.put({ id: VISIT_ID, step: "plan", data: {} as never, updatedAt: 1 });
    const saved = await saveInitialVisit({ visit: visitInput(), participant });
    expect(saved.appVersion).toBe(APP_VERSION);
    expect(saved.contentVersion).toBe(CONTENT_VERSION);
    expect(await db().visits.get(VISIT_ID)).toEqual(saved);
    expect(await db().participants.get("PS-7KXQ")).toEqual(participant);
    expect(await db().drafts.count()).toBe(0);
  });

  it("is idempotent by visit UUID: repeats and double taps never duplicate", async () => {
    const first = await saveInitialVisit({ visit: visitInput(), participant });
    await Promise.all([
      saveInitialVisit({ visit: visitInput({ completedAt: 9_999 }), participant }),
      saveInitialVisit({ visit: visitInput({ completedAt: 9_999 }), participant }),
    ]);
    expect(await db().visits.count()).toBe(1);
    expect(await db().participants.count()).toBe(1);
    expect((await db().visits.get(VISIT_ID))?.completedAt).toBe(first.completedAt);
  });

  it("a retry never overwrites a participant whose status has since changed", async () => {
    await saveInitialVisit({ visit: visitInput(), participant });
    await db().participants.update("PS-7KXQ", { status: "referred" });
    await saveInitialVisit({ visit: visitInput(), participant });
    expect((await db().participants.get("PS-7KXQ"))?.status).toBe("referred");
  });

  it("a referred visit saves without a participant", async () => {
    await saveInitialVisit({
      visit: visitInput({
        outcome: "refer",
        warningSigns: ["pain"],
        warningNone: false,
        participantCode: null,
        educationCompleted: false,
      }),
    });
    expect(await db().visits.count()).toBe(1);
    expect(await db().participants.count()).toBe(0);
  });
});

describe("participant codes", () => {
  it("issues PS- codes from the unambiguous alphabet that are not already used", async () => {
    const code = await issueParticipantCode();
    expect(code).toMatch(/^PS-[2-9A-HJ-NP-Z]{4}$/);
    expect(code).not.toMatch(/[01IO]/);
  });
});

describe("tracker ticks", () => {
  it("ticks and unticks a session", async () => {
    await setTick("PS-7KXQ", "2026-11-20", 2, true, 5);
    await setTick("PS-7KXQ", "2026-11-20", 2, true, 6); // repeat tick: still one row
    expect(await getTicks("PS-7KXQ")).toHaveLength(1);
    await setTick("PS-7KXQ", "2026-11-20", 2, false);
    expect(await getTicks("PS-7KXQ")).toHaveLength(0);
  });
});

describe("check-ins", () => {
  const checkin = {
    id: "c1",
    participantCode: "PS-7KXQ",
    createdAt: 3_000,
    weekNumber: 2,
    daysPractisedReported: 5,
    trackerSource: "paper" as const,
    paperDaysByWeek: [{ week: 2, days: 5 }],
    symptomChange: "worse" as const,
    warningSigns: [],
    warningNone: true,
    notes: ["discomfort"],
    outcome: "refer" as const,
  };

  it("saves with version stamps, applies the status change, and is idempotent", async () => {
    await db().participants.put(participant);
    const saved = await saveCheckin(checkin, "referred");
    await saveCheckin(checkin, "referred");
    expect(saved.appVersion).toBe(APP_VERSION);
    expect(saved.contentVersion).toBe(CONTENT_VERSION);
    expect(await db().checkins.count()).toBe(1);
    expect((await db().participants.get("PS-7KXQ"))?.status).toBe("referred");
  });
});

describe("erase all data (FR-DATA-03)", () => {
  it("empties every store and the app's localStorage keys, leaving the db usable", async () => {
    await setSetting("demoDashboardEnabled", true);
    await createVisitDraft([]);
    await saveInitialVisit({ visit: visitInput(), participant });
    await setTick("PS-7KXQ", "2026-11-20", 1, true);
    await saveCheckin(
      {
        id: "c1",
        participantCode: "PS-7KXQ",
        createdAt: 1,
        weekNumber: 1,
        daysPractisedReported: null,
        trackerSource: "app" as const,
        paperDaysByWeek: null,
        symptomChange: "better",
        warningSigns: [],
        warningNone: true,
        notes: [],
        outcome: "continue",
      },
      null,
    );
    window.localStorage.setItem("pelvisathi.language", "kn");
    window.localStorage.setItem("someone-else", "keep");

    const before = await countRecords();
    for (const table of TABLE_NAMES) expect(before[table], table).toBeGreaterThan(0);

    let erasedEvent = false;
    window.addEventListener("pelvisaathi:erased", () => (erasedEvent = true), { once: true });
    await eraseAllData();

    const after = await countRecords();
    for (const table of TABLE_NAMES) expect(after[table], table).toBe(0);
    expect(window.localStorage.getItem("pelvisathi.language")).toBeNull();
    expect(window.localStorage.getItem("someone-else")).toBe("keep");
    expect(await getSetting("demoDashboardEnabled")).toBe(false);
    expect(erasedEvent).toBe(true);

    // Still works afterwards.
    await createVisitDraft([]);
    expect(await db().drafts.count()).toBe(1);
  });
});
