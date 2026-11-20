import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// SPEC §5.1 route table.
const SPEC_ROUTES = [
  "/",
  "/visit/start",
  "/visit/questions",
  "/visit/warning-signs",
  "/visit/next-step",
  "/visit/refer",
  "/visit/assess",
  "/visit/seat",
  "/visit/cards",
  "/visit/plan",
  "/visit/done",
  "/seat-demo",
  "/cards",
  "/plan",
  "/check-in",
  "/dashboard",
  "/evidence",
  "/data",
  "/demo",
  "/about-content",
];

// Match routes without rendering: jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  const router = createRouter({ routeTree });

  it.each(SPEC_ROUTES)("matches a page for %s", (path) => {
    const matches = router.matchRoutes(path);
    const leaf = matches.at(-1);
    expect(leaf?.routeId).not.toBe(rootRouteId);
    expect(leaf?.pathname.replace(/\/$/, "") || "/").toBe(path);
  });

  it("does not match a page for unknown paths (renders the 404)", () => {
    const matches = router.matchRoutes("/no-such-page");
    expect(matches.at(-1)?.routeId).toBe(rootRouteId);
  });
});
