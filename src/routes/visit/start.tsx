import { useId, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Heart, Home, ShieldCheck } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { Button } from "@/components/ui/button";
import { CheckRow, YesNoPills } from "@/components/visit/Choices";
import { DraftBanner } from "@/components/visit/DraftBanner";
import { ReadAloudButton } from "@/components/visit/ReadAloudButton";
import { FieldError } from "@/components/visit/SafetyNotes";
import { createVisitDraft } from "@/db";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/visit/start")({
  component: StartPage,
});

const SCRIPT = ["purpose", "voluntary", "stop", "privacy"] as const;
const PRIVACY = ["private", "gentle"] as const;

/**
 * Visit step 1: purpose, privacy and consent (SPEC §6.2, FR-VIS-03).
 * Shown before any screening question. Declining saves nothing.
 */
function StartPage() {
  const { t } = useT();
  const navigate = useNavigate();
  const consentId = useId();
  const [checks, setChecks] = useState<string[]>([]);
  const [consent, setConsent] = useState<"yes" | "no" | null>(null);
  const [tried, setTried] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [busy, setBusy] = useState(false);

  if (declined) return <DeclinedScreen />;

  const allChecked = PRIVACY.every((p) => checks.includes(p));
  const ready = consent === "no" || (consent === "yes" && allChecked);

  const onContinue = async () => {
    if (!ready) {
      setTried(true);
      return;
    }
    if (consent === "no") {
      setDeclined(true); // No record and no draft is created.
      return;
    }
    setBusy(true);
    try {
      await createVisitDraft([...checks]);
      await navigate({ to: "/visit/questions" });
    } finally {
      setBusy(false);
    }
  };

  const scriptText = SCRIPT.map((k) => t(`visit.start.script.${k}`)).join(" ");

  return (
    <Page width="flow">
      <DraftBanner className="mb-6" />
      <PageHeader eyebrow={t("visit.start.eyebrow")} title={t("pages.visitStart")} />

      <section
        aria-labelledby="script-title"
        className="rounded-card bg-leaf p-4 text-leaf-ink md:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="script-title" className="text-h4 text-leaf-ink">
            {t("visit.start.scriptTitle")}
          </h2>
          <ReadAloudButton text={scriptText} className="bg-cream" />
        </div>
        <ul className="mt-3 grid gap-2 text-lead">
          {SCRIPT.map((k) => (
            <li key={k} className="flex items-start gap-2">
              <Heart className="mt-1.5 size-4 shrink-0" aria-hidden="true" />
              <T k={`visit.start.script.${k}`} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="privacy-title" className="mt-6">
        <h2 id="privacy-title" className="flex items-center gap-2 text-h4 text-ink">
          <ShieldCheck className="size-6 text-forest" aria-hidden="true" strokeWidth={1.75} />
          {t("visit.start.privacyTitle")}
        </h2>
        <div className="mt-3 grid gap-2">
          {PRIVACY.map((p) => (
            <CheckRow
              key={p}
              id={`privacy-${p}`}
              checked={checks.includes(p)}
              onChange={(on) =>
                setChecks((cur) => (on ? [...new Set([...cur, p])] : cur.filter((c) => c !== p)))
              }
            >
              {t(`visit.start.privacy.${p}`)}
            </CheckRow>
          ))}
        </div>
        <div aria-live="polite">
          {tried && consent === "yes" && !allChecked && (
            <FieldError>{t("visit.start.needPrivacy")}</FieldError>
          )}
        </div>
      </section>

      <section
        aria-labelledby={consentId}
        className={cn(
          "mt-6 rounded-card border-2 bg-card p-4",
          tried && consent === null ? "border-rust" : "border-hairline",
        )}
      >
        <h2 id={consentId} className="mb-3 text-h4 text-ink">
          {t("visit.start.consentQuestion")}
        </h2>
        <YesNoPills
          value={consent}
          onChange={setConsent}
          labelledBy={consentId}
          invalid={tried && consent === null}
        />
        <div aria-live="polite">
          {tried && consent === null && <FieldError>{t("visit.start.needConsent")}</FieldError>}
        </div>
      </section>

      <Button
        size="lg"
        className={cn("mt-6 w-full md:w-auto", !ready && "opacity-60")}
        aria-disabled={!ready}
        disabled={busy}
        variant={consent === "no" ? "outline" : "default"}
        onClick={() => void onContinue()}
      >
        {consent === "no" ? t("visit.start.close") : t("visit.start.continue")}
        <ArrowRight aria-hidden="true" />
      </Button>
    </Page>
  );
}

function DeclinedScreen() {
  const { t } = useT();
  return (
    <Page width="flow" className="text-center">
      <PageHeader eyebrow={t("visit.start.eyebrow")} title={t("visit.start.declinedTitle")} />
      <p className="text-lead">
        <T k="visit.start.declinedBody" />
      </p>
      <p className="mt-3 text-body text-muted-foreground">{t("visit.start.declinedSaved")}</p>
      <Button asChild size="lg" className="mt-6">
        <Link to="/">
          <Home aria-hidden="true" />
          {t("common.home")}
        </Link>
      </Button>
    </Page>
  );
}
