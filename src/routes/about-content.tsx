import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/about-content")({
  component: () => <StubPage titleKey="pages.aboutContent" />,
});
