import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/visit/refer")({
  component: () => <StubPage titleKey="pages.visitRefer" flow />,
});
