import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/cards")({
  component: () => <StubPage titleKey="pages.cards" />,
});
