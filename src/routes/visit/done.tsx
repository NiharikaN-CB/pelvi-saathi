import { createFileRoute, Link, Navigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { clearFinishingVisit } from "@/components/visit/finishVisit";
import { CalendarClock, CheckCircle2, Home, Plus, Smartphone } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { Button } from "@/components/ui/button";
import { OUTCOME_CONTENT } from "@/content/routingTable";
import { db } from "@/db";
import { useT } from "@/i18n";

export const Route = createFileRoute("/visit/done")({
  component: DonePage,
});

/**
 * Visit complete (SPEC §6.10). The visit id arrives in router state (never in
 * the URL); without it — e.g. a bookmarked URL — the page returns Home.
 */
function DonePage() {
  useEffect(() => clearFinishingVisit(), []);
  const visitId = useRouterState({ select: (s) => s.location.state.visitId });
  if (!visitId) return <Navigate to="/" replace />;
  return <DoneSummary visitId={visitId} />;
}

function DoneSummary({ visitId }: { visitId: string }) {
  const { t } = useT();
  const visit = useLiveQuery(() => db().visits.get(visitId), [visitId]);
  if (visit === undefined) return null;

  return (
    <Page width="flow">
      <PageHeader eyebrow={t("visit.done.eyebrow")} title={t("pages.visitDone")} accent />
      <dl className="grid gap-4 rounded-card border border-hairline bg-card p-4 shadow-soft md:p-6">
        <div>
          <dt className="eyebrow text-rose-deep">{t("visit.done.outcome")}</dt>
          <dd className="mt-1 text-h4 font-bold text-ink">
            {t(OUTCOME_CONTENT[visit.outcome].titleKey)}
          </dd>
        </div>
        {visit.participantCode && (
          <div>
            <dt className="eyebrow text-rose-deep">{t("visit.done.code")}</dt>
            <dd
              lang="en"
              className="mt-1 font-display text-h1 tracking-wider text-rose-deep"
              style={{ fontFamily: '"EB Garamond", Georgia, serif' }}
            >
              {visit.participantCode}
            </dd>
          </div>
        )}
        <div className="flex items-center gap-2 text-body font-bold text-forest">
          <Smartphone className="size-5" aria-hidden="true" />
          <CheckCircle2 className="size-5" aria-hidden="true" />
          {t("visit.done.saved")}
        </div>
        <p className="flex items-center gap-2 text-body">
          <CalendarClock className="size-5 text-teal" aria-hidden="true" />
          {t("visit.done.next")}
        </p>
      </dl>
      <div className="mt-6 flex flex-col gap-3 md:flex-row">
        <Button asChild size="lg">
          <Link to="/visit/start">
            <Plus aria-hidden="true" />
            {t("visit.done.startAnother")}
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link to="/">
            <Home aria-hidden="true" />
            {t("common.home")}
          </Link>
        </Button>
      </div>
    </Page>
  );
}
