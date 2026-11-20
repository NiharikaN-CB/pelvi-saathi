/**
 * Dexie schema, version 1 (SPEC §9.2).
 *
 * `SCHEMA` is the single source of truth: the Dexie store definitions are
 * derived from it, and the /data page renders its "What is stored" table from
 * it, so the privacy description cannot drift from what is actually stored.
 *
 * No table has a name, phone, photo, address, age, date of birth or free-text
 * field (FR-DATA-02).
 */

export type YesNo = "yes" | "no";
export type Outcome = "proceed" | "assess" | "refer";
export type ParticipantStatus = "active" | "completed" | "referred" | "stopped";
export type SeatUsed = "yes" | "unavailable";
export type SymptomChange = "better" | "same" | "worse" | "unsure";
export type CheckinOutcome = "continue" | "refer" | "refer_review";
export type SessionId = 1 | 2 | 3;
export type TrackerSource = "app" | "paper" | "both";

export type SettingKey = "demoDashboardEnabled";
export interface SettingRecord {
  key: SettingKey;
  value: boolean;
}

/** In-progress visit answers. Answers are null until explicitly chosen (unanswered ≠ No). */
export interface VisitDraftData {
  consent: true;
  /** When consent was given (becomes the visit record's createdAt). */
  startedAt: number;
  privacyChecks: string[];
  answers: { q1: YesNo | null; q2: YesNo | null; q3: YesNo | null };
  warningSigns: string[];
  /** null = the warning-sign step has not been answered yet. */
  warningNone: boolean | null;
  seatUsed: SeatUsed | null;
  coverCleaned: boolean | null;
  cardsShown: boolean;
  participantCode: string | null;
  planStartDate: string | null;
}

export type VisitStep =
  | "start"
  | "questions"
  | "warning-signs"
  | "next-step"
  | "refer"
  | "assess"
  | "seat"
  | "cards"
  | "plan";

export interface DraftRecord {
  id: string;
  step: VisitStep;
  data: VisitDraftData;
  updatedAt: number;
}

export interface ParticipantRecord {
  code: string;
  createdAt: number;
  /** YYYY-MM-DD, local date. */
  planStartDate: string;
  status: ParticipantStatus;
  firstVisitId: string;
}

export interface VisitRecord {
  id: string;
  type: "initial";
  createdAt: number;
  completedAt: number;
  consent: true;
  answers: { q1: YesNo; q2: YesNo; q3: YesNo };
  warningSigns: string[];
  warningNone: boolean;
  outcome: Outcome;
  seatUsed: SeatUsed | null;
  coverCleaned: boolean | null;
  cardsShown: boolean;
  educationCompleted: boolean;
  participantCode: string | null;
  appVersion: string;
  contentVersion: string;
}

export interface TrackerTickRecord {
  participantCode: string;
  /** YYYY-MM-DD, local date. */
  date: string;
  session: SessionId;
  tickedAt: number;
}

export interface CheckinRecord {
  id: string;
  participantCode: string;
  createdAt: number;
  weekNumber: number;
  /** Total paper-tracker days reported at this check-in (null if the paper tracker was not used). */
  daysPractisedReported: number | null;
  /** Which tracker she used for this check-in. */
  trackerSource: TrackerSource;
  /** Paper tracker, per plan week: days she ticked all 3 sessions (0–7). Null if not used. */
  paperDaysByWeek: { week: number; days: number }[] | null;
  symptomChange: SymptomChange;
  warningSigns: string[];
  warningNone: boolean;
  /** Fixed enum ids from checkin.json only; never free text. */
  notes: string[];
  outcome: CheckinOutcome;
  appVersion: string;
  contentVersion: string;
}

export interface TableTypes {
  settings: SettingRecord;
  drafts: DraftRecord;
  participants: ParticipantRecord;
  visits: VisitRecord;
  trackerTicks: TrackerTickRecord;
  checkins: CheckinRecord;
}

export type TableName = keyof TableTypes;

type TableSpec<K extends TableName> = {
  /** Dexie index string: primary key first. */
  stores: string;
  /** Every stored field, in display order. */
  fields: readonly (keyof TableTypes[K] & string)[];
};

export const DB_NAME = "pelvisathi";
export const DB_VERSION = 1;

export const SCHEMA: { [K in TableName]: TableSpec<K> } = {
  settings: {
    stores: "key",
    fields: ["key", "value"],
  },
  drafts: {
    stores: "id, updatedAt",
    fields: ["id", "step", "data", "updatedAt"],
  },
  participants: {
    stores: "code, status, createdAt",
    fields: ["code", "createdAt", "planStartDate", "status", "firstVisitId"],
  },
  visits: {
    stores: "id, createdAt, outcome, participantCode",
    fields: [
      "id",
      "type",
      "createdAt",
      "completedAt",
      "consent",
      "answers",
      "warningSigns",
      "warningNone",
      "outcome",
      "seatUsed",
      "coverCleaned",
      "cardsShown",
      "educationCompleted",
      "participantCode",
      "appVersion",
      "contentVersion",
    ],
  },
  trackerTicks: {
    stores: "[participantCode+date+session], participantCode, date",
    fields: ["participantCode", "date", "session", "tickedAt"],
  },
  checkins: {
    stores: "id, participantCode, createdAt",
    fields: [
      "id",
      "participantCode",
      "createdAt",
      "weekNumber",
      "daysPractisedReported",
      "trackerSource",
      "paperDaysByWeek",
      "symptomChange",
      "warningSigns",
      "warningNone",
      "notes",
      "outcome",
      "appVersion",
      "contentVersion",
    ],
  },
};

export const TABLE_NAMES = Object.keys(SCHEMA) as TableName[];

/** Dexie `stores()` argument derived from SCHEMA. */
export function dexieStores(): Record<TableName, string> {
  return Object.fromEntries(TABLE_NAMES.map((t) => [t, SCHEMA[t].stores])) as Record<
    TableName,
    string
  >;
}
