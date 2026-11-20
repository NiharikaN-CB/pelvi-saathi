import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Eye, Printer } from "lucide-react";
import { ContentDraftBanner } from "@/components/layout/Banners";
import { Page, PageHeader } from "@/components/layout/Page";
import { CardCarousel } from "@/components/education/CardCarousel";
import { PrintableCards } from "@/components/education/PrintableCards";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";

type CardsSearch = { print?: 1 };

export const Route = createFileRoute("/cards")({
  // `?print=1` opens the print view (SPEC §6.8). It carries no personal data.
  validateSearch: (search: Record<string, unknown>): CardsSearch =>
    search["print"] === 1 || search["print"] === "1" ? { print: 1 } : {},
  component: CardsPage,
});

/** Picture card library and print view (SPEC §6.8). */
function CardsPage() {
  const { t } = useT();
  const { print } = Route.useSearch();

  if (print) {
    return (
      <Page width="flow">
        <div className="no-print">
          <PageHeader title={t("cards.printPreview")} lead={t("cards.printHint")} />
          <div className="mb-6 flex flex-col gap-3 md:flex-row">
            <Button size="lg" onClick={() => window.print()}>
              <Printer aria-hidden="true" />
              {t("cards.print")}
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/cards" search={{}}>
                <ArrowLeft aria-hidden="true" />
                {t("cards.backToCards")}
              </Link>
            </Button>
          </div>
        </div>
        <PrintableCards preview />
      </Page>
    );
  }

  return (
    <Page width="flow">
      <div className="no-print">
        <ContentDraftBanner className="mb-4" />
        <PageHeader
          eyebrow={t("cards.eyebrow")}
          title={t("pages.cards")}
          lead={t("cards.libraryLead")}
          accent
        />
        <CardCarousel />
        <div className="mt-6 flex flex-col gap-3 md:flex-row">
          <Button size="lg" onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            {t("cards.print")}
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/cards" search={{ print: 1 }}>
              <Eye aria-hidden="true" />
              {t("cards.printPreview")}
            </Link>
          </Button>
        </div>
      </div>
      <PrintableCards />
    </Page>
  );
}
