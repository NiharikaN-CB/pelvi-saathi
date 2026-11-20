import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { AlertTriangle, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { eraseAllData } from "@/db";
import { resetLanguage, useT } from "@/i18n";

const ERASE_ITEMS = ["visits", "participants", "ticks", "checkins", "drafts", "settings"] as const;

/**
 * Two-step "Erase all data" (SPEC §6.15, FR-DATA-03):
 * 1. list exactly what will be erased; 2. "Yes, erase everything".
 * Then erase, toast, and go Home.
 */
export function EraseAllDialog() {
  const { t } = useT();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [working, setWorking] = useState(false);

  const onOpenChange = (next: boolean) => {
    if (working) return;
    setOpen(next);
    if (!next) setStep(1);
  };

  const erase = async () => {
    setWorking(true);
    try {
      await eraseAllData();
      await resetLanguage();
      setOpen(false);
      setStep(1);
      toast.success(t("data.erase.done"));
      await navigate({ to: "/" });
    } catch {
      toast.error(t("data.erase.failed"));
    } finally {
      setWorking(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="lg" className="w-full md:w-auto">
          <Trash2 aria-hidden="true" />
          {t("data.erase.button")}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-h-[90dvh] overflow-y-auto rounded-card border-2 border-rust bg-cream">
        {step === 1 ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="font-display text-h3 text-ink">
                {t("data.erase.step1Title")}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-body text-ink">
                {t("data.erase.step1Lead")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <ul className="grid gap-1.5 text-body" aria-label={t("data.erase.step1Lead")}>
              {ERASE_ITEMS.map((id) => (
                <li key={id} className="flex items-start gap-2">
                  <Trash2 className="mt-1 size-4 shrink-0 text-rust" aria-hidden="true" />
                  {t(`data.erase.items.${id}`)}
                </li>
              ))}
            </ul>
            <p className="rounded-card bg-blush p-3 text-small text-teal">
              {t("data.erase.keepsApp")}
            </p>
            <p className="font-bold">{t("data.erase.noUndo")}</p>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel asChild>
                <Button variant="outline">{t("common.cancel")}</Button>
              </AlertDialogCancel>
              <Button variant="destructive" onClick={() => setStep(2)}>
                {t("data.erase.continue")}
              </Button>
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 font-display text-h3 text-ink">
                <AlertTriangle className="size-6 text-rust" aria-hidden="true" />
                {t("data.erase.step2Title")}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-body text-ink">
                {t("data.erase.step2Lead")} {t("data.erase.noUndo")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel asChild>
                <Button variant="outline" disabled={working}>
                  {t("common.cancel")}
                </Button>
              </AlertDialogCancel>
              <Button variant="destructive" onClick={() => void erase()} disabled={working}>
                <Trash2 aria-hidden="true" />
                {working ? t("data.erase.working") : t("data.erase.confirm")}
              </Button>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
