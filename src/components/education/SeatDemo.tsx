import { useId, useState } from "react";
import { ArrowDown, ArrowUp, FlaskConical } from "lucide-react";
import { CardIllustration } from "@/components/art/CardIllustration";
import { DraftChip } from "@/components/layout/Banners";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CheckRow } from "@/components/visit/Choices";
import { seat, cards } from "@/content";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";
import { cn } from "@/lib/utils";
import { cardValues } from "./PictureCard";
import { SeatGauge, type CueState } from "./SeatGauge";

/**
 * Shared seat demonstration (SPEC §6.7, FR-SEAT-01 to -05), used in the visit
 * (/visit/seat) and stand-alone (/seat-demo). In the visit it also records
 * "Seat not available" and "Cover cleaned before use".
 */
export function SeatDemo({
  unavailable,
  onUnavailableChange,
  coverCleaned,
  onCoverCleanedChange,
}: {
  unavailable: boolean;
  onUnavailableChange: (value: boolean) => void;
  /** Visit only: the "Cover cleaned before use" checkbox. */
  coverCleaned?: boolean;
  onCoverCleanedChange?: (value: boolean) => void;
}) {
  const { t } = useT();
  const switchId = useId();
  const [cue, setCue] = useState<CueState>("idle");
  // Each "bearing down" tap replays the needle swing.
  const [pulse, setPulse] = useState(0);
  const captionKey =
    cue === "lift"
      ? seat.states.lift.captionKey
      : cue === "bearDown"
        ? seat.states.bearDown.captionKey
        : null;

  return (
    <div className="grid gap-6">
      {/* Approved description (§4.6) */}
      <section className="rounded-card bg-leaf p-4 text-leaf-ink md:p-5">
        <p className="text-lead font-bold">
          <T k={seat.descriptionKey} />
        </p>
        <p className="mt-2 text-body">
          <T k={seat.trainingOnlyKey} />
        </p>
      </section>

      {/* Seat not available (FR-SEAT-05) */}
      <div className="flex items-start gap-3 rounded-card border-2 border-teal bg-card p-4">
        <Switch
          id={switchId}
          checked={unavailable}
          onCheckedChange={onUnavailableChange}
          aria-describedby={`${switchId}-help`}
          className="mt-1 h-7 w-12 shrink-0 data-[state=checked]:bg-forest"
        />
        <div>
          <label htmlFor={switchId} className="block cursor-pointer text-body font-bold">
            {t(seat.fallback.toggleKey)}
          </label>
          <p id={`${switchId}-help`} className="text-small text-muted-foreground">
            {t("seatDemo.unavailableHelp")}
          </p>
        </div>
      </div>

      {unavailable ? (
        <Fallback />
      ) : (
        <section
          aria-labelledby="sim-title"
          className="rounded-card border border-hairline bg-card p-4 shadow-soft md:p-5"
        >
          <h2 id="sim-title" className="text-h4 text-ink">
            {t("seatDemo.simulationTitle")}
          </h2>
          <p className="mt-1 flex items-start gap-2 rounded-card bg-blush px-3 py-2 text-small font-bold text-teal">
            <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <T k={seat.simulationKey} />
          </p>
          <div className="mt-4">
            <SeatGauge cue={cue} pulse={pulse} />
          </div>
          <p
            className={cn(
              "mt-3 min-h-12 rounded-card px-3 py-2 text-center text-lead font-bold",
              cue === "bearDown" ? "border-2 border-rust bg-card text-ink" : "bg-cream text-ink",
            )}
            aria-live="polite"
            data-testid="seat-caption"
          >
            {captionKey ? t(captionKey) : t("seatDemo.idle")}
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Button
              size="lg"
              variant="secondary"
              aria-pressed={cue === "lift"}
              onClick={() => setCue("lift")}
            >
              <ArrowUp aria-hidden="true" />
              {t(seat.states.lift.buttonKey)}
            </Button>
            <Button
              size="lg"
              variant="outline"
              aria-pressed={cue === "bearDown"}
              onClick={() => {
                setCue("bearDown");
                setPulse((p) => p + 1);
              }}
            >
              <ArrowDown aria-hidden="true" />
              {t(seat.states.bearDown.buttonKey)}
            </Button>
          </div>
          {onCoverCleanedChange && (
            <div className="mt-4">
              <CheckRow
                id="cover-cleaned"
                checked={coverCleaned ?? false}
                onChange={onCoverCleanedChange}
              >
                {t("content.seat.hygiene.coverCleaned")}
              </CheckRow>
            </div>
          )}
        </section>
      )}

      {/* Setup, positioning, cleaning, inspection (FR-SEAT-03) */}
      <section aria-labelledby="seat-sections">
        <h2 id="seat-sections" className="text-h3 text-rose">
          {t("seatDemo.sectionsTitle")}
        </h2>
        <Accordion type="multiple" className="mt-3 grid gap-2">
          {seat.items.map((section) => (
            <AccordionItem
              key={section.id}
              value={section.id}
              className="rounded-card border border-hairline bg-card px-4"
            >
              <AccordionTrigger>{t(section.titleKey)}</AccordionTrigger>
              <AccordionContent>
                <DraftChip className="mb-3" />
                {"introKey" in section && section.introKey && (
                  <p className="mb-2 font-bold">{t(section.introKey)}</p>
                )}
                <ul className="grid list-disc gap-1 ps-5">
                  {section.listKeys.map((k) => (
                    <li key={k}>
                      <T k={k} />
                    </li>
                  ))}
                </ul>
                {section.noteKeys.map((k) => (
                  <p key={k} className="mt-2 font-bold">
                    <T k={k} />
                  </p>
                ))}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  );
}

/** Verbal/visual fallback: the picture-card steps plus the lift cue (FR-SEAT-05). */
function Fallback() {
  const { t } = useT();
  return (
    <section
      aria-labelledby="fallback-title"
      className="rounded-card border-2 border-teal bg-blush p-4 text-teal md:p-5"
      data-testid="seat-fallback"
    >
      <h2 id="fallback-title" className="text-h4 text-teal">
        {t(seat.fallback.titleKey)}
      </h2>
      <p className="mt-1 text-body">{t(seat.fallback.bodyKey)}</p>
      <figure className="mt-3 rounded-card bg-card p-3">
        <CardIllustration
          id={seat.fallback.cueIllustration}
          title={t(seat.fallback.cueKey)}
          className="mx-auto max-w-xs"
        />
        <figcaption className="mt-2 text-center text-lead font-bold text-ink">
          {t(seat.fallback.cueKey)}
        </figcaption>
      </figure>
      <ol className="mt-4 grid gap-2 text-ink">
        {cards.items.map((card, i) => (
          <li key={card.id} className="flex items-start gap-3 rounded-card bg-card p-3">
            <span
              className="grid size-8 shrink-0 place-items-center rounded-full bg-rose-button font-bold text-white"
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <span>
              <span className="block font-bold">{t(card.titleKey)}</span>
              <span className="block text-small">
                <T k={card.bodyKey} values={cardValues(card) ?? {}} />
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
