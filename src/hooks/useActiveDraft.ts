import { useLiveQuery } from "dexie-react-hooks";
import { getLatestDraft, type DraftRecord } from "@/db";

export type ActiveDraft =
  | { status: "loading"; draft: undefined }
  | { status: "none"; draft: undefined }
  | { status: "ready"; draft: DraftRecord };

/**
 * The visit in progress: the most recently updated draft. Live — updates when
 * answers are saved, including from another tab.
 */
export function useActiveDraft(): ActiveDraft {
  // useLiveQuery returns undefined while loading; map "no draft" to null.
  const result = useLiveQuery(async () => (await getLatestDraft()) ?? null, []);
  if (result === undefined) return { status: "loading", draft: undefined };
  if (result === null) return { status: "none", draft: undefined };
  return { status: "ready", draft: result };
}
