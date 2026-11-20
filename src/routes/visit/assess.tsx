import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/visit/assess")({
  component: () => <StubPage titleKey="pages.visitAssess" flow />,
});
