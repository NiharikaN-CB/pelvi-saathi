import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/visit/seat")({
  component: () => <StubPage titleKey="pages.visitSeat" flow />,
});
