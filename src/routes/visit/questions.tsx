import { createFileRoute } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";

export const Route = createFileRoute("/visit/questions")({
  component: () => <StubPage titleKey="pages.visitQuestions" flow />,
});
