import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/visit/plan")({
  component: () => <StubPage titleKey="pages.visitPlan" flow />,
});
