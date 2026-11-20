import { Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpeech } from "@/hooks/useSpeech";
import { useT } from "@/i18n";

/** "Read aloud" — rendered only if a voice exists for the active language. */
export function ReadAloudButton({ text, className }: { text: string; className?: string }) {
  const { t, lng } = useT();
  const { available, speaking, speak, stop } = useSpeech(lng);
  if (!available) return null;
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={className}
      aria-pressed={speaking}
      onClick={() => (speaking ? stop() : speak(text))}
    >
      {speaking ? <Square aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
      {speaking ? t("common.stopReading") : t("common.readAloud")}
    </Button>
  );
}
