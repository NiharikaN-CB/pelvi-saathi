import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/plan")({
  component: () => <StubPage titleKey="pages.plan" />,
});
