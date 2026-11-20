import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/data")({
  component: () => <StubPage titleKey="pages.data" />,
});
