import { createFileRoute, notFound } from "@tanstack/react-router";
import { StubPage } from "@/components/layout/Page";
import { NotFoundPage } from "@/components/layout/StatusPages";
import { DEMO_MODE_ENABLED } from "@/lib/version";

export const Route = createFileRoute("/demo")({
  // VITE_ENABLE_DEMO_MODE=false removes Demo mode entirely (SPEC §3).
  beforeLoad: () => {
    if (!DEMO_MODE_ENABLED) throw notFound();
  },
  notFoundComponent: NotFoundPage,
  component: () => <StubPage titleKey="pages.demo" />,
});
