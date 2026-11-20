import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Printer } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { CardCarousel } from "@/components/education/CardCarousel";
import { PrintableCards } from "@/components/education/PrintableCards";
import { Button } from "@/components/ui/button";
import { VisitStep, guardVisitStep } from "@/components/visit/VisitStep";
import { updateDraft, type DraftRecord } from "@/db";
import { useT } from "@/i18n";

/**
 * Visit step 6: picture cards (SPEC §6.8). Guarded: a visit with any warning
 * sign is redirected to /visit/refer (SPEC §4.4).
 */
export const Route = createFileRoute("/visit/cards")({
  beforeLoad: () => guardVisitStep("cards"),
  component: () => <VisitStep step="cards">{(draft) => <VisitCards draft={draft} />}</VisitStep>,
});

function VisitCards({ draft }: { draft: DraftRecord }) {
  const { t } = useT();
  const navigate = useNavigate();
  const onContinue = async () => {
    await updateDraft(draft.id, { data: { cardsShown: true } });
    await navigate({ to: "/visit/plan" });
  };
  return (
    <Page width="flow">
      <div className="no-print">
        <PageHeader eyebrow={t("cards.eyebrow")} title={t("pages.visitCards")} />
        <CardCarousel />
        <div className="mt-6 flex flex-col gap-3 md:flex-row">
          <Button size="lg" onClick={() => void onContinue()}>
            {t("cards.continue")}
            <ArrowRight aria-hidden="true" />
          </Button>
          <Button variant="outline" size="lg" onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            {t("cards.print")}
          </Button>
        </div>
      </div>
      <PrintableCards />
    </Page>
  );
}
