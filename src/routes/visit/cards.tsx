import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";
import { VisitStep, guardVisitStep } from "@/components/visit/VisitStep";

/**
 * Exercise-education step. Guarded: a visit with any warning sign is
 * redirected to /visit/refer (SPEC §4.4). The screen itself is built in Phase 4.
 */
export const Route = createFileRoute("/visit/cards")({
  beforeLoad: () => guardVisitStep("cards"),
  component: () => (
    <VisitStep step="cards">{() => <StubPage titleKey="pages.visitCards" flow />}</VisitStep>
  ),
});
