/**
 * Versioned clinical content (SPEC §3). Every file has
 * { contentVersion, reviewStatus, ... }. Text lives in src/locales under the
 * `content.*` namespace; these files hold structure, ids, rules and i18n keys only.
 */
import screening from "./screening.json";
import warningSigns from "./warningSigns.json";
import routing from "./routing.json";
import seat from "./seat.json";
import cards from "./cards.json";
import plan from "./plan.json";
import checkin from "./checkin.json";
import evidence from "./evidence.json";
import metrics from "./metrics.json";

export type ReviewStatus = "draft" | "approved";

export type ContentFileMeta = {
  contentVersion: string;
  reviewStatus: ReviewStatus;
};

export const contentFiles = {
  screening,
  warningSigns,
  routing,
  seat,
  cards,
  plan,
  checkin,
  evidence,
  metrics,
} as const;

export type ContentFileName = keyof typeof contentFiles;

export const contentFileNames = Object.keys(contentFiles) as ContentFileName[];

export function contentMeta(name: ContentFileName): ContentFileMeta {
  const file = contentFiles[name] as { contentVersion: string; reviewStatus: string };
  return {
    contentVersion: file.contentVersion,
    reviewStatus: file.reviewStatus === "approved" ? "approved" : "draft",
  };
}

/**
 * Combined content version stamped on every saved record (SPEC §3 auditability).
 * Format: "name@version;name@version;..." in a fixed order, so any change to any
 * file's version changes the stamp.
 */
export const CONTENT_VERSION = contentFileNames
  .map((name) => `${name}@${contentMeta(name).contentVersion}`)
  .join(";");

/** True if any loaded content file is still a draft (SPEC §4.11). */
export const ANY_CONTENT_DRAFT = contentFileNames.some(
  (name) => contentMeta(name).reviewStatus === "draft",
);

export { screening, warningSigns, routing, seat, cards, plan, checkin, evidence, metrics };
