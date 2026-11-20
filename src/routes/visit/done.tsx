import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/visit/done")({
  component: () => <StubPage titleKey="pages.visitDone" flow />,
});
