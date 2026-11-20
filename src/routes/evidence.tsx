import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/evidence")({
  component: () => <StubPage titleKey="pages.evidence" />,
});
