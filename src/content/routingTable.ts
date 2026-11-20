import { routing } from "./index";
import type { RoutingTable } from "@/logic/routing";

/** routing.json's decision table, typed for the pure routing functions. */
export const ROUTING_TABLE: RoutingTable = routing.items as unknown as RoutingTable;

export type OutcomeContent = { titleKey: string; bodyKey: string; actionKey: string; to: string };
export const OUTCOME_CONTENT = routing.items.outcomes as Record<
  "refer" | "proceed" | "assess",
  OutcomeContent
>;
