import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/check-in")({
  component: () => <StubPage titleKey="pages.checkIn" flow />,
});
