import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/dashboard")({
  component: () => <StubPage titleKey="pages.dashboard" />,
});
