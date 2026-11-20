import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/visit/warning-signs")({
  component: () => <StubPage titleKey="pages.visitWarningSigns" flow />,
});
