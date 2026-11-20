import { checkin, plan } from "./index";
import type { CheckinTable } from "@/logic/checkin";
import type { PlanConfig } from "@/logic/plan";

/** checkin.json's rule table, typed for the pure check-in functions. */
export const CHECKIN_TABLE: CheckinTable = {
  rules: checkin.items.rules as unknown as CheckinTable["rules"],
  default: checkin.items.default as unknown as CheckinTable["default"],
  thresholds: { noChangeReferralWeek: checkin.items.noChangeReferralWeek },
};

/** plan.json values used by the plan and metric calculations. */
export const PLAN_CONFIG: PlanConfig = {
  sessionsPerDay: plan.items.sessionsPerDay,
  durationWeeks: plan.items.durationWeeks,
  durationDays: plan.items.durationDays,
  completionThreshold: plan.items.completionThreshold,
  missedDaysBannerAfter: plan.items.missedDaysBannerAfter,
};
