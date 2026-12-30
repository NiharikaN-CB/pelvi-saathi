/**
 * Device-local data layer (SPEC §9). IndexedDB through Dexie is the only data
 * store. Nothing here makes a network request.
 *
 * Client-only: the database is created lazily on first use, so importing this
 * module during the build-time shell prerender never touches IndexedDB.
 */
import Dexie, { type Table } from "dexie";
import { plan } from "@/content";
import { CONTENT_VERSION } from "@/content";
import { APP_VERSION } from "@/lib/version";
import { uuid } from "@/lib/ids";
import { generateUniqueCode, type CodeFormat } from "@/logic/participantCode";
import {
  DB_NAME,
  DB_VERSION,
  TABLE_NAMES,
  dexieStores,
  type CheckinRecord,
  type DraftRecord,
  type ParticipantRecord,
  type ParticipantStatus,
  type SessionId,
  type SettingKey,
  type TableName,
  type TrackerTickRecord,
  type VisitDraftData,
  type VisitRecord,
  type VisitStep,
} from "./schema";

export * from "./schema";

export class PelviSaathiDB extends Dexie {
  settings!: Table<{ key: SettingKey; value: boolean }, SettingKey>;
  drafts!: Table<DraftRecord, string>;
  participants!: Table<ParticipantRecord, string>;
  visits!: Table<VisitRecord, string>;
  trackerTicks!: Table<TrackerTickRecord, [string, string, SessionId]>;
  checkins!: Table<CheckinRecord, string>;

  constructor(name = DB_NAME) {
    super(name);
    this.version(DB_VERSION).stores(dexieStores());
  }
}

let instance: PelviSaathiDB | null = null;

/** The app database (created on first use). */
export function db(): PelviSaathiDB {
  if (!instance) instance = new PelviSaathiDB();
  return instance;
}

/** Test hook: replace the instance (e.g. with a fresh fake-indexeddb database). */
export function __setDbForTests(next: PelviSaathiDB | null) {
  instance = next;
}

/* ------------------------------------------------------------------ */
/* Version stamping (SPEC §3 auditability)                             */
/* ------------------------------------------------------------------ */

export type Unstamped<T> = Omit<T, "appVersion" | "contentVersion">;

export function stampVersions<T extends object>(
  record: T,
): T & { appVersion: string; contentVersion: string } {
  return { ...record, appVersion: APP_VERSION, contentVersion: CONTENT_VERSION };
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export const SETTING_DEFAULTS: Record<SettingKey, boolean> = {
  demoDashboardEnabled: false,
};

export async function getSetting(key: SettingKey): Promise<boolean> {
  const row = await db().settings.get(key);
  return row?.value ?? SETTING_DEFAULTS[key];
}

export async function setSetting(key: SettingKey, value: boolean): Promise<void> {
  await db().settings.put({ key, value });
}

/* ------------------------------------------------------------------ */
/* Visit drafts (SPEC §6.2, FR-VIS-07)                                 */
/* ------------------------------------------------------------------ */

export function emptyDraftData(startedAt: number = Date.now()): VisitDraftData {
  return {
    consent: true,
    startedAt,
    privacyChecks: [],
    answers: { q1: null, q2: null, q3: null },
    warningSigns: [],
    warningNone: null,
    seatUsed: null,
    coverCleaned: null,
    cardsShown: false,
    participantCode: null,
    planStartDate: null,
  };
}

/** Called only after consent is "Yes"; a declined visit never creates a draft. */
export async function createVisitDraft(
  privacyChecks: string[],
  now: number = Date.now(),
): Promise<DraftRecord> {
  const draft: DraftRecord = {
    id: uuid(),
    step: "questions",
    data: { ...emptyDraftData(now), privacyChecks },
    updatedAt: now,
  };
  await db().drafts.put(draft);
  return draft;
}

export async function getDraft(id: string): Promise<DraftRecord | undefined> {
  return db().drafts.get(id);
}

/** The most recently updated unfinished visit, if any. */
export async function getLatestDraft(): Promise<DraftRecord | undefined> {
  return db().drafts.orderBy("updatedAt").last();
}

export async function updateDraft(
  id: string,
  patch: { step?: VisitStep; data?: Partial<VisitDraftData> },
  now: number = Date.now(),
): Promise<DraftRecord | undefined> {
  return db().transaction("rw", db().drafts, async () => {
    const current = await db().drafts.get(id);
    if (!current) return undefined;
    const next: DraftRecord = {
      ...current,
      step: patch.step ?? current.step,
      data: { ...current.data, ...patch.data },
      updatedAt: now,
    };
    await db().drafts.put(next);
    return next;
  });
}

export async function discardDraft(id: string): Promise<void> {
  await db().drafts.delete(id);
}

/* ------------------------------------------------------------------ */
/* Participants and visits (SPEC §6.9, §6.10, §9.2)                    */
/* ------------------------------------------------------------------ */

export const CODE_FORMAT: CodeFormat = plan.items.participantCode;

export async function isCodeTaken(code: string): Promise<boolean> {
  return (await db().participants.get(code)) !== undefined;
}

/** A participant code not already used on this device. */
export async function issueParticipantCode(): Promise<string> {
  return generateUniqueCode(CODE_FORMAT, isCodeTaken);
}

/**
 * Gives the visit draft its participant code exactly once (SPEC §6.9). Runs in
 * one transaction so a refresh, a re-render or a double effect never issues a
 * second code. The code is checked against saved participants and other
 * drafts. Also sets the plan start date to `today` if none is set.
 */
export async function ensureDraftPlan(
  draftId: string,
  today: string,
): Promise<DraftRecord | undefined> {
  const d = db();
  return d.transaction("rw", d.drafts, d.participants, async () => {
    const draft = await d.drafts.get(draftId);
    if (!draft) return undefined;
    if (draft.data.participantCode && draft.data.planStartDate) return draft;
    const draftCodes = new Set(
      (await d.drafts.toArray()).map((x) => x.data.participantCode).filter(Boolean),
    );
    const code =
      draft.data.participantCode ??
      (await generateUniqueCode(
        CODE_FORMAT,
        async (c) => draftCodes.has(c) || (await d.participants.get(c)) !== undefined,
      ));
    const next: DraftRecord = {
      ...draft,
      data: {
        ...draft.data,
        participantCode: code,
        planStartDate: draft.data.planStartDate ?? today,
      },
      updatedAt: Date.now(),
    };
    await d.drafts.put(next);
    return next;
  });
}

export type SaveVisitInput = {
  visit: Unstamped<VisitRecord>;
  /** Created in the same transaction when a plan is issued (outcome "proceed"). */
  participant?: ParticipantRecord;
};

/**
 * Saves a finished initial visit, its participant (if any) and deletes its
 * draft, in one transaction. Idempotent by visit UUID: a double tap, retry or
 * refresh returns the already-saved record and never creates a duplicate.
 */
export async function saveInitialVisit({
  visit,
  participant,
}: SaveVisitInput): Promise<VisitRecord> {
  const d = db();
  return d.transaction("rw", d.visits, d.participants, d.drafts, async () => {
    const existing = await d.visits.get(visit.id);
    if (existing) {
      await d.drafts.delete(visit.id);
      return existing;
    }
    const stamped = stampVersions(visit) as VisitRecord;
    await d.visits.put(stamped);
    if (participant && !(await d.participants.get(participant.code))) {
      await d.participants.put(participant);
    }
    await d.drafts.delete(visit.id);
    return stamped;
  });
}

export async function getParticipant(code: string): Promise<ParticipantRecord | undefined> {
  return db().participants.get(code);
}

export async function setParticipantStatus(code: string, status: ParticipantStatus): Promise<void> {
  await db().participants.update(code, { status });
}

/* ------------------------------------------------------------------ */
/* Tracker ticks (SPEC §6.11)                                          */
/* ------------------------------------------------------------------ */

export async function setTick(
  participantCode: string,
  date: string,
  session: SessionId,
  ticked: boolean,
  now: number = Date.now(),
): Promise<void> {
  if (ticked) {
    await db().trackerTicks.put({ participantCode, date, session, tickedAt: now });
  } else {
    await db().trackerTicks.delete([participantCode, date, session]);
  }
}

export async function getTicks(participantCode: string): Promise<TrackerTickRecord[]> {
  return db().trackerTicks.where("participantCode").equals(participantCode).toArray();
}

/* ------------------------------------------------------------------ */
/* Check-ins (SPEC §6.12)                                              */
/* ------------------------------------------------------------------ */

/**
 * Saves a check-in and applies any participant status change in one
 * transaction. Idempotent by check-in UUID.
 */
export async function saveCheckin(
  checkin: Unstamped<CheckinRecord>,
  setStatus: ParticipantStatus | null,
): Promise<CheckinRecord> {
  const d = db();
  return d.transaction("rw", d.checkins, d.participants, async () => {
    const existing = await d.checkins.get(checkin.id);
    if (existing) return existing;
    const stamped = stampVersions(checkin) as CheckinRecord;
    await d.checkins.put(stamped);
    if (setStatus) await d.participants.update(checkin.participantCode, { status: setStatus });
    return stamped;
  });
}

/* ------------------------------------------------------------------ */
/* Counts and erase (SPEC §6.15, FR-DATA-03)                           */
/* ------------------------------------------------------------------ */

export async function countRecords(): Promise<Record<TableName, number>> {
  const d = db();
  const counts = await Promise.all(TABLE_NAMES.map((t) => d.table(t).count()));
  return Object.fromEntries(TABLE_NAMES.map((t, i) => [t, counts[i] ?? 0])) as Record<
    TableName,
    number
  >;
}

/** Every localStorage key the app writes starts with this prefix. */
export const LOCAL_STORAGE_PREFIX = "pelvisathi.";

export const ERASED_EVENT = "pelvisaathi:erased";

/**
 * Erases everything this app stores on the device: every Dexie table (visits,
 * participants, tracker ticks, check-ins, drafts, settings), the database
 * itself, and the app's localStorage keys (language). The service worker and
 * cached app shell are not touched; they hold no personal data.
 */
export async function eraseAllData(): Promise<void> {
  const d = db();
  // Clear first so open live queries see the change immediately…
  await d.transaction("rw", TABLE_NAMES, async () => {
    await Promise.all(TABLE_NAMES.map((t) => d.table(t).clear()));
  });
  // …then remove the database itself and reopen an empty one.
  await d.delete();
  await d.open();

  if (typeof window !== "undefined") {
    try {
      const keys: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key?.startsWith(LOCAL_STORAGE_PREFIX)) keys.push(key);
      }
      for (const key of keys) window.localStorage.removeItem(key);
    } catch {
      /* storage unavailable: nothing stored there */
    }
    window.dispatchEvent(new Event(ERASED_EVENT));
  }
}
