import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, GalleryHorizontal } from "lucide-react";
import { ContentDraftBanner } from "@/components/layout/Banners";
import { Page, PageHeader } from "@/components/layout/Page";
import { SeatDemo } from "@/components/education/SeatDemo";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";

export const Route = createFileRoute("/seat-demo")({
  component: SeatDemoPage,
});

/** Stand-alone seat demo and training, outside a visit (SPEC §6.7). Nothing is recorded. */
function SeatDemoPage() {
  const { t } = useT();
  const router = useRouter();
  const [unavailable, setUnavailable] = useState(false);
  return (
    <Page width="flow">
      <ContentDraftBanner className="mb-4" />
      <PageHeader
        eyebrow={t("seatDemo.eyebrow")}
        title={t("pages.seatDemo")}
        lead={t("seatDemo.standaloneLead")}
        accent
      />
      <SeatDemo unavailable={unavailable} onUnavailableChange={setUnavailable} />
      <div className="mt-6 flex flex-col gap-3 md:flex-row">
        <Button variant="outline" size="lg" onClick={() => router.history.back()}>
          <ArrowLeft aria-hidden="true" />
          {t("common.back")}
        </Button>
        <Button asChild size="lg">
          <Link to="/cards">
            <GalleryHorizontal aria-hidden="true" />
            {t("seatDemo.openCards")}
          </Link>
        </Button>
      </div>
    </Page>
  );
}
