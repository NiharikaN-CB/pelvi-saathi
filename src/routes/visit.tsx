import { Outlet, createFileRoute } from "@tanstack/react-router";

/** Layout for the in-visit flow (/visit/*). The visit header is added in Phase 3. */
export const Route = createFileRoute("/visit")({
  component: () => <Outlet />,
});
