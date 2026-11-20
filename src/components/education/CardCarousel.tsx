import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cards } from "@/content";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { PictureCard } from "./PictureCard";

/**
 * Swipeable picture-card carousel (SPEC §6.8) with arrow buttons, ←/→ keys,
 * dots and a "Card n of 6" status. Only the current card is exposed to
 * assistive technology; the others are inert.
 */
export function CardCarousel({ onIndexChange }: { onIndexChange?: (index: number) => void }) {
  const { t } = useT();
  const items = cards.items;
  const [index, setIndex] = useState(0);
  const start = useRef<number | null>(null);

  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, next));
    setIndex(clamped);
    onIndexChange?.(clamped);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("cards.carouselLabel")}
      className="no-print"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          go(index + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(index - 1);
        }
      }}
    >
      <p className="mb-2 text-center text-body font-bold text-teal" aria-live="polite">
        {t("cards.cardOf", { current: index + 1, total: items.length })}
      </p>
      <div
        className="overflow-hidden rounded-card"
        tabIndex={0}
        onPointerDown={(e) => (start.current = e.clientX)}
        onPointerUp={(e) => {
          if (start.current === null) return;
          const dx = e.clientX - start.current;
          start.current = null;
          if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
        }}
        style={{ touchAction: "pan-y" }}
      >
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {items.map((card, i) => (
            <div
              key={card.id}
              className="w-full shrink-0 px-1"
              role="group"
              aria-roledescription="slide"
              aria-hidden={i !== index}
              inert={i !== index}
            >
              <PictureCard card={card} index={i} total={items.length} />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label={t("cards.previous")}
          disabled={index === 0}
          onClick={() => go(index - 1)}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <div className="flex flex-wrap justify-center gap-1">
          {items.map((card, i) => (
            <button
              key={card.id}
              type="button"
              aria-label={t("cards.goTo", { n: i + 1 })}
              aria-current={i === index ? "true" : undefined}
              onClick={() => go(i)}
              className="grid size-12 cursor-pointer place-items-center rounded-full"
            >
              <span
                className={cn(
                  "block size-3 rounded-full border-2 border-rose-button",
                  i === index ? "bg-rose-button" : "bg-card",
                )}
              />
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label={t("cards.next")}
          disabled={index === items.length - 1}
          onClick={() => go(index + 1)}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}
