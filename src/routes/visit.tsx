import { useEffect, useState } from "react";
import { Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";
import { ContentDraftBanner } from "@/components/layout/Banners";
import { VisitHeader } from "@/components/visit/VisitHeader";

export const Route = createFileRoute("/visit")({
  component: VisitLayout,
});

/**
 * In-visit layout (SPEC §5.2): the visit header replaces the bottom nav; the
 * content-draft banner shows on every workflow screen; step changes are
 * announced through a polite live region.
 */
function VisitLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const id = window.setTimeout(() => {
      const heading = document.querySelector("#main h1");
      setAnnouncement(heading?.textContent ?? "");
    }, 50);
    return () => window.clearTimeout(id);
  }, [pathname]);

  return (
    <>
      <VisitHeader />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
      <div className="no-print mx-auto w-full max-w-[720px] px-4 pt-4">
        <ContentDraftBanner />
      </div>
      <Outlet />
    </>
  );
}
