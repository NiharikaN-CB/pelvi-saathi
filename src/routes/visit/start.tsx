import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/visit/start")({
  component: () => <StubPage titleKey="pages.visitStart" flow />,
});
