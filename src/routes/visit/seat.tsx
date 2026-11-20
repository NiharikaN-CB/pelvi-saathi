import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { SeatDemo } from "@/components/education/SeatDemo";
import { Button } from "@/components/ui/button";
import { VisitStep, guardVisitStep } from "@/components/visit/VisitStep";
import { updateDraft, type DraftRecord } from "@/db";
import { useT } from "@/i18n";

/**
 * Visit step 5: seat demonstration (SPEC §6.7). Guarded: a visit with any
 * warning sign is redirected to /visit/refer (SPEC §4.4).
 */
export const Route = createFileRoute("/visit/seat")({
  beforeLoad: () => guardVisitStep("seat"),
  component: () => <VisitStep step="seat">{(draft) => <VisitSeat draft={draft} />}</VisitStep>,
});

function VisitSeat({ draft }: { draft: DraftRecord }) {
  const { t } = useT();
  const navigate = useNavigate();
  const unavailable = draft.data.seatUsed === "unavailable";
  const coverCleaned = draft.data.coverCleaned === true;

  const onContinue = async () => {
    await updateDraft(draft.id, {
      data: {
        seatUsed: unavailable ? "unavailable" : "yes",
        coverCleaned: unavailable ? null : coverCleaned,
      },
    });
    await navigate({ to: "/visit/cards" });
  };

  return (
    <Page width="flow">
      <PageHeader eyebrow={t("seatDemo.eyebrow")} title={t("pages.visitSeat")} />
      <SeatDemo
        unavailable={unavailable}
        onUnavailableChange={(value) =>
          void updateDraft(draft.id, {
            // Record the toggle immediately; "yes" is only confirmed on Continue.
            data: {
              seatUsed: value ? "unavailable" : null,
              coverCleaned: value ? null : draft.data.coverCleaned,
            },
          })
        }
        coverCleaned={coverCleaned}
        onCoverCleanedChange={(value) =>
          void updateDraft(draft.id, { data: { coverCleaned: value } })
        }
      />
      <Button size="lg" className="mt-6 w-full md:w-auto" onClick={() => void onContinue()}>
        {t("seatDemo.continue")}
        <ArrowRight aria-hidden="true" />
      </Button>
    </Page>
  );
}
