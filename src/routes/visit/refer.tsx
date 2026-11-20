import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, MapPin } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { Button } from "@/components/ui/button";
import { RedFlagNote } from "@/components/visit/SafetyNotes";
import { VisitStep, guardVisitStep } from "@/components/visit/VisitStep";
import { finishVisit } from "@/components/visit/finishVisit";
import { warningSigns } from "@/content";
import type { DraftRecord } from "@/db";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";

export const Route = createFileRoute("/visit/refer")({
  beforeLoad: () => guardVisitStep("refer"),
  component: () => <VisitStep step="refer">{(draft) => <Refer draft={draft} />}</VisitStep>,
});

const URGENCY = warningSigns.urgencyLevels as Record<string, string>;

/**
 * Referral guidance — end of the flagged path (SPEC §6.6). There is no button
 * to the seat, cards or plan from here.
 */
function Refer({ draft }: { draft: DraftRecord }) {
  const { t } = useT();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const reported = warningSigns.items.filter((s) => draft.data.warningSigns.includes(s.id));
  // Urgency mechanism (SPEC §6.4): shown only when a sign's urgency is set in content.
  const urgencyKeys = [
    ...new Set(reported.map((s) => (s.urgency ? URGENCY[s.urgency] : undefined)).filter(Boolean)),
  ] as string[];

  const finish = async () => {
    setBusy(true);
    try {
      const saved = await finishVisit(draft, "refer");
      await navigate({ to: "/visit/done", state: { visitId: saved.id, visitOutcome: "refer" } });
    } catch {
      toast.error(t("visit.saveFailed"));
      setBusy(false);
    }
  };

  return (
    <Page width="flow">
      <PageHeader eyebrow={t("visit.refer.eyebrow")} title={t("pages.visitRefer")} />

      <article
        className="rounded-card border-4 border-rust bg-card p-4 md:p-6"
        data-testid="referral-card"
      >
        <p className="flex items-start gap-3 text-lead font-bold text-ink">
          <AlertTriangle
            className="mt-1 size-7 shrink-0 text-rust"
            aria-hidden="true"
            strokeWidth={1.75}
          />
          <span>
            <T k={warningSigns.referralKey} />
          </span>
        </p>

        <h2 className="mt-5 text-body font-bold">{t("visit.refer.reportedTitle")}</h2>
        <ul className="mt-1 grid gap-1">
          {reported.map((s) => (
            <li key={s.id} className="text-body">
              {t("content.warningSigns.reported", { sign: t(s.reportedKey) })}
            </li>
          ))}
        </ul>

        {urgencyKeys.map((key) => (
          <p key={key} className="mt-3 text-body font-bold">
            <T k={key} />
          </p>
        ))}

        <p className="mt-5 flex items-start gap-2 rounded-card bg-blush p-3 text-body text-teal">
          <MapPin className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <T k={warningSigns.whereToReferKey} />
        </p>
      </article>

      <RedFlagNote className="mt-6" />

      <Button
        size="lg"
        className="mt-6 w-full md:w-auto"
        disabled={busy}
        onClick={() => void finish()}
      >
        <CheckCircle2 aria-hidden="true" />
        {t("visit.finish")}
      </Button>
    </Page>
  );
}
