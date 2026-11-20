import { useNavigate } from "@tanstack/react-router";
import { History, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { discardDraft, updateDraft, type VisitStep } from "@/db";
import { useActiveDraft } from "@/hooks/useActiveDraft";
import { useT } from "@/i18n";
import { formatRelativeTime } from "@/lib/relativeTime";
import { cn } from "@/lib/utils";
import type { VisitPath } from "@/logic/visitGuard";

const STEP_PATH: Record<VisitStep, VisitPath> = {
  start: "/visit/questions",
  questions: "/visit/questions",
  "warning-signs": "/visit/warning-signs",
  "next-step": "/visit/next-step",
  refer: "/visit/refer",
  assess: "/visit/assess",
  seat: "/visit/seat",
  cards: "/visit/cards",
  plan: "/visit/plan",
};

/**
 * "An unfinished visit was found from [relative time]. Resume or Discard"
 * (SPEC §6.1, journey 4). Discard asks for confirmation.
 */
export function DraftBanner({ className }: { className?: string }) {
  const { t, lng } = useT();
  const navigate = useNavigate();
  const active = useActiveDraft();
  if (active.status !== "ready") return null;
  const draft = active.draft;

  const resume = async () => {
    // Touch the draft so it is the active (latest) one, then go to its step.
    await updateDraft(draft.id, {});
    await navigate({ to: STEP_PATH[draft.step] });
  };

  return (
    <section
      aria-label={t("visit.draft.found", { time: formatRelativeTime(draft.updatedAt, lng) })}
      className={cn("rounded-card bg-blush p-4 text-teal", className)}
    >
      <p className="flex items-start gap-2 text-body font-bold">
        <History className="mt-0.5 size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
        {t("visit.draft.found", { time: formatRelativeTime(draft.updatedAt, lng) })}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => void resume()}>
          <Play aria-hidden="true" />
          {t("visit.draft.resume")}
        </Button>
        <ConfirmDialog
          trigger={
            <Button variant="outline">
              <Trash2 aria-hidden="true" />
              {t("visit.draft.discard")}
            </Button>
          }
          title={t("visit.draft.discardTitle")}
          body={t("visit.draft.discardBody")}
          confirmLabel={t("visit.draft.discardConfirm")}
          cancelLabel={t("common.cancel")}
          onConfirm={async () => {
            await discardDraft(draft.id);
            toast(t("visit.draft.discarded"));
          }}
        />
      </div>
    </section>
  );
}
