import { useLiveQuery } from "dexie-react-hooks";
import { db, getTicks, type CheckinRecord, type TrackerTickRecord } from "@/db";
import { latestPaperReports, type PaperReports } from "@/logic/plan";

export type ParticipantProgress = {
  ticks: TrackerTickRecord[];
  checkins: CheckinRecord[];
  /** Latest paper-tracker report per plan week. */
  paper: PaperReports;
};

/** App-tracker ticks plus paper-tracker reports from check-ins, live. undefined while loading. */
export function useParticipantProgress(code: string): ParticipantProgress | undefined {
  return useLiveQuery(async () => {
    const [ticks, checkins] = await Promise.all([
      getTicks(code),
      db().checkins.where("participantCode").equals(code).toArray(),
    ]);
    return { ticks, checkins, paper: latestPaperReports(checkins) };
  }, [code]);
}
