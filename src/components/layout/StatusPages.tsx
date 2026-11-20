import { Link } from "@tanstack/react-router";
import { Home, RotateCcw } from "lucide-react";
import { LineArtFace } from "@/components/art/LineArtFace";
import { Blob } from "@/components/art/Blob";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { Page, PageHeader } from "./Page";

/** Friendly 404 with a link back to Home (SPEC §5.1 `*`). */
export function NotFoundPage() {
  const { t } = useT();
  return (
    <Page width="flow" className="text-center">
      <div className="relative mx-auto mb-4 size-40">
        <Blob variant={2} className="absolute inset-0 size-40" />
        <LineArtFace className="relative mx-auto h-40 w-32" />
      </div>
      <PageHeader title={t("notFound.title")} />
      <p className="text-lead">{t("notFound.body")}</p>
      <Button asChild size="lg" className="mt-6">
        <Link to="/">
          <Home aria-hidden="true" />
          {t("notFound.home")}
        </Link>
      </Button>
    </Page>
  );
}

/** Translated error screen used by the router's error boundary. */
export function ErrorPage({ onRetry }: { onRetry?: () => void }) {
  const { t } = useT();
  return (
    <Page width="flow" className="text-center">
      <PageHeader title={t("error.title")} />
      <p className="text-lead">{t("error.body")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {onRetry && (
          <Button size="lg" onClick={onRetry}>
            <RotateCcw aria-hidden="true" />
            {t("error.retry")}
          </Button>
        )}
        <Button asChild size="lg" variant="outline">
          <a href="/">
            <Home aria-hidden="true" />
            {t("error.home")}
          </a>
        </Button>
      </div>
    </Page>
  );
}
