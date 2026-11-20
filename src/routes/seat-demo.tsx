import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/seat-demo")({
  component: () => <StubPage titleKey="pages.seatDemo" />,
});
