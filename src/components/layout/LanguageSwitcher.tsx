import { Check } from "lucide-react";
import { LANGUAGES, setLanguage, useT, type Language } from "@/i18n";
import { cn } from "@/lib/utils";

/** Native-script labels; never translated so each language is recognisable. */
const LABELS: Record<Language, string> = { en: "English", kn: "ಕನ್ನಡ", hi: "हिन्दी" };
const SCRIPT_LANG: Record<Language, string> = { en: "en", kn: "kn", hi: "hi" };

/**
 * Three-option pill segmented control (SPEC §5.2, FR-LANG-01). The active
 * language is filled, bold and announced as pressed. Switching never touches
 * in-progress visit answers.
 */
export function LanguageSwitcher({
  size = "compact",
  className,
}: {
  size?: "compact" | "large";
  className?: string;
}) {
  const { t, lng } = useT();
  const large = size === "large";
  return (
    <div
      role="group"
      aria-label={t("lang.switcherLabel")}
      className={cn(
        "inline-flex rounded-full border-2 border-teal bg-card p-1",
        large && "flex-wrap gap-1",
        className,
      )}
    >
      {LANGUAGES.map((code) => {
        const active = code === lng;
        return (
          <button
            key={code}
            type="button"
            lang={SCRIPT_LANG[code]}
            aria-pressed={active}
            onClick={() => void setLanguage(code)}
            className={cn(
              "press inline-flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-small",
              large && "min-w-28 px-5 text-lead",
              active ? "bg-forest font-bold text-white" : "text-ink hover:bg-blush/50",
            )}
            style={{
              fontFamily:
                code === "kn"
                  ? '"Noto Sans Kannada", sans-serif'
                  : code === "hi"
                    ? '"Noto Sans Devanagari", sans-serif'
                    : '"DM Sans", sans-serif',
            }}
          >
            {active && large && <Check className="size-5" aria-hidden="true" />}
            {LABELS[code]}
          </button>
        );
      })}
    </div>
  );
}
