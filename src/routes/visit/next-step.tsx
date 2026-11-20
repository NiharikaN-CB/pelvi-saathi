import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/visit/next-step")({
  component: () => <StubPage titleKey="pages.visitNextStep" flow />,
});
