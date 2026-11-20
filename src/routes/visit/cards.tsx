import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/visit/cards")({
  component: () => <StubPage titleKey="pages.visitCards" flow />,
});
