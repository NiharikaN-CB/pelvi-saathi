import { CardIllustration } from "@/components/art/CardIllustration";
import { RedFlagNote } from "@/components/visit/SafetyNotes";
import { cards, plan } from "@/content";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";
import { cn } from "@/lib/utils";

export type CardItem = (typeof cards.items)[number];

/** Interpolation values for card text (the dose comes from plan.json). */
export function cardValues(card: CardItem) {
  return "usesPlanDose" in card && card.usesPlanDose
    ? { count: plan.items.contractionsPerSession, perDay: plan.items.sessionsPerDay }
    : undefined;
}

/** One picture card: illustration, step title, short text, red-flag footer (SPEC §6.8). */
export function PictureCard({
  card,
  index,
  total,
  variant = "screen",
}: {
  card: CardItem;
  index: number;
  total: number;
  variant?: "screen" | "print";
}) {
  const { t } = useT();
  const values = cardValues(card);
  const print = variant === "print";
  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-card border border-hairline bg-card shadow-soft",
        print ? "border-2 border-black p-6 shadow-none" : "p-4 md:p-6",
      )}
      aria-label={t("cards.cardOf", { current: index + 1, total })}
    >
      <div className={cn("mx-auto w-full", print ? "max-w-[110mm]" : "max-w-xs")}>
        <CardIllustration id={card.illustration} title={t(card.altKey)} />
      </div>
      <h3 className={cn("mt-4 flex items-start gap-3 text-ink", print ? "text-[22pt]" : "text-h3")}>
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full bg-rose-button font-sans text-lead font-bold text-white"
          aria-hidden="true"
        >
          {index + 1}
        </span>
        <span>{t(card.titleKey, values)}</span>
      </h3>
      <p className={cn("mt-2 flex-1", print ? "text-[16pt] leading-snug" : "text-lead")}>
        <T k={card.bodyKey} values={values ?? {}} />
      </p>
      <RedFlagNote className={cn("mt-4", print && "border-black text-[12pt]")} />
    </article>
  );
}
