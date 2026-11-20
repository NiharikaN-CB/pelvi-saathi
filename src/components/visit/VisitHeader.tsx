import { useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, Check, Home, LogOut } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { ROUTING_TABLE } from "@/content/routingTable";
import { discardDraft } from "@/db";
import { useActiveDraft } from "@/hooks/useActiveDraft";
import { useT } from "@/i18n";
import { answersComplete, matchNextStep, warningStepAnswered } from "@/logic/routing";
import { stepperModel } from "@/logic/visitStepper";
import { cn } from "@/lib/utils";
import type { Outcome } from "@/db/schema";

/** Numbered coral step circles joined by an animated progress line (SPEC §2.3, §2.5). */
function VisitStepper({ outcome }: { outcome: Outcome | null }) {
  const { t } = useT();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { stages, currentIndex } = stepperModel(pathname, outcome);
  return (
    <ol aria-label={t("visit.header.progress")} className="flex w-full items-center">
      {stages.map((stage, i) => {
        const done = i < currentIndex;
        const current = i === currentIndex;
        const label = t(`visit.steps.${stage}`);
        return (
          <li key={stage} className={cn("flex items-center", i > 0 && "flex-1")}>
            {i > 0 && (
              <span
                aria-hidden="true"
                className="mx-1.5 h-0.5 flex-1 overflow-hidden rounded-full bg-blush"
              >
                <span
                  className="block h-full bg-rose-button transition-[width] duration-500 ease-out"
                  style={{ width: i <= currentIndex ? "100%" : "0%" }}
                />
              </span>
            )}
            <span className="flex items-center gap-1.5" aria-current={current ? "step" : undefined}>
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full text-body font-bold",
                  done || current
                    ? "bg-rose-button text-white"
                    : "border-2 border-rose-button bg-card text-rose-deep",
                  current && "ring-4 ring-rose-button/25",
                )}
              >
                {done ? <Check className="size-5" aria-hidden="true" strokeWidth={3} /> : i + 1}
              </span>
              <span className={cn("text-small font-bold", current ? "text-rose-deep" : "text-ink")}>
                <span className="sr-only">
                  {t("visit.steps.label", { n: i + 1, total: stages.length, label })}
                  {done
                    ? `, ${t("visit.steps.done")}`
                    : current
                      ? `, ${t("visit.steps.current")}`
                      : ""}
                </span>
                <span aria-hidden="true" className="hidden min-[400px]:inline">
                  {label}
                </span>
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Visit header (SPEC §5.2): Back, the step circles and "End visit", which asks
 * for confirmation, discards in-progress answers and returns Home.
 */
export function VisitHeader() {
  const { t } = useT();
  const router = useRouter();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const doneOutcome = useRouterState({ select: (s) => s.location.state.visitOutcome ?? null });
  const active = useActiveDraft();
  const onDone = pathname.startsWith("/visit/done");

  let outcome: Outcome | null = onDone ? doneOutcome : null;
  const data = active.draft?.data;
  if (!onDone && data && answersComplete(data.answers)) {
    const warning = { signs: data.warningSigns, none: data.warningNone };
    if (warningStepAnswered(warning))
      outcome = matchNextStep(data.answers, warning, ROUTING_TABLE).outcome;
  }

  const endVisit = async () => {
    if (active.draft) await discardDraft(active.draft.id);
    toast(t("visit.end.ended"));
    await navigate({ to: "/" });
  };

  return (
    <div className="no-print border-b border-hairline bg-cream">
      <div className="mx-auto flex w-full max-w-[720px] flex-wrap items-center gap-x-2 gap-y-2 px-4 py-2">
        {!onDone && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("common.back")}
            onClick={() => router.history.back()}
          >
            <ArrowLeft aria-hidden="true" />
          </Button>
        )}
        <div className="order-last w-full min-[480px]:order-none min-[480px]:w-auto min-[480px]:flex-1">
          <VisitStepper outcome={outcome} />
        </div>
        <div className="ms-auto">
          {onDone ? (
            <Button variant="outline" size="sm" onClick={() => void navigate({ to: "/" })}>
              <Home aria-hidden="true" />
              {t("common.home")}
            </Button>
          ) : (
            <ConfirmDialog
              trigger={
                <Button variant="destructive" size="sm">
                  <LogOut aria-hidden="true" />
                  {t("visit.header.endVisit")}
                </Button>
              }
              title={t("visit.end.title")}
              body={t("visit.end.body")}
              confirmLabel={t("visit.end.confirm")}
              cancelLabel={t("visit.end.cancel")}
              onConfirm={endVisit}
            />
          )}
        </div>
      </div>
    </div>
  );
}
