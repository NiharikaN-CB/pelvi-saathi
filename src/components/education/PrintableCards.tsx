import { ANY_CONTENT_DRAFT, cards } from "@/content";
import { useT } from "@/i18n";
import { APP_VERSION } from "@/lib/version";
import { cn } from "@/lib/utils";
import { PictureCard } from "./PictureCard";

/**
 * Print layout for the picture cards (SPEC §6.8, §10 portability): one card
 * per A5 page, in the active language, using exactly the same components and
 * wording as the app. Hidden on screen unless `preview` is set.
 */
export function PrintableCards({ preview = false }: { preview?: boolean }) {
  const { t } = useT();
  const items = cards.items;
  return (
    <div
      className={cn("print-cards", preview ? "grid gap-6" : "print-only")}
      data-testid="printable-cards"
    >
      {items.map((card, i) => (
        <div
          key={card.id}
          className={cn("print-page print-card-page", preview && "mx-auto w-full max-w-[148mm]")}
        >
          <PictureCard card={card} index={i} total={items.length} variant="print" />
          {ANY_CONTENT_DRAFT && (
            <p className="mt-2 text-center text-[9pt]">
              {t("cards.printDraft", { version: APP_VERSION })}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
