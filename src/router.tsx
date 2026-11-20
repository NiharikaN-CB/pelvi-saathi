import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { ErrorPage, NotFoundPage } from "@/components/layout/StatusPages";

export const getRouter = () =>
  createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultNotFoundComponent: NotFoundPage,
    defaultErrorComponent: ({ reset }) => <ErrorPage onRetry={reset} />,
  });

declare module "@tanstack/react-router" {
  /** Router state passed between visit steps; never put in the URL (SPEC §10). */
  interface HistoryState {
    visitId?: string;
    visitOutcome?: import("@/db/schema").Outcome;
    participantCode?: string;
  }
}
