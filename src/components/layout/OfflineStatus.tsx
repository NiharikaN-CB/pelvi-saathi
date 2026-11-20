import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useOfflineReady } from "@/hooks/useOfflineReady";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";

/** "Offline ready" status dot with tooltip (SPEC §5.2). Green when a service worker is active. */
export function OfflineStatus({ showLabel = false }: { showLabel?: boolean }) {
  const { t } = useT();
  const ready = useOfflineReady();
  const label = ready ? t("offline.ready") : t("offline.notReady");
  const tip = ready ? t("offline.readyTip") : t("offline.notReadyTip");
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="inline-flex min-h-12 min-w-12 cursor-help items-center justify-center gap-2 rounded-full px-2 text-caption font-bold text-ink"
            aria-label={`${label}. ${tip}`}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-3 rounded-full border-2",
                ready ? "border-forest bg-forest" : "border-muted-foreground bg-transparent",
              )}
            />
            {showLabel && <span>{label}</span>}
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-64 bg-ink text-small text-white">{tip}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
