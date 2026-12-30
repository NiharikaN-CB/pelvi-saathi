import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, CircleAlert, FlaskConical, Microscope, ShieldCheck, Users } from "lucide-react";
import { Blob } from "@/components/art/Blob";
import { Blossom } from "@/components/art/Blossom";
import { Starburst } from "@/components/art/Starburst";
import { DraftChip } from "@/components/layout/Banners";
import { Page, PageHeader } from "@/components/layout/Page";
import { POSITIONING, PositioningCard } from "@/components/PositioningCards";
import { PLAN_VALUES } from "@/components/education/PlanSummary";
import { evidence } from "@/content";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";

export const Route = createFileRoute("/evidence")({
  component: EvidencePage,
});

const E = evidence.items;
const REFS = new Map(E.references.map((r) => [r.id, r.citation]));
const VALIDATION_ICONS = [Microscope, ShieldCheck, Users, FlaskConical];

/**
 * Evidence, limitations and references (SPEC §6.14), in the deck's editorial
 * style. Every figure and reference comes from evidence.json; nothing else is
 * added.
 */
function EvidencePage() {
  const { t } = useT();
  return (
    <Page className="overflow-hidden">
      <Blob
        variant={5}
        className="absolute -right-24 top-4 -z-10 size-64 opacity-70 md:-right-16"
      />
      <Blossom className="absolute right-4 top-6 hidden size-20 md:block" />
      <PageHeader
        eyebrow={t("evidencePage.eyebrow")}
        title={t("pages.evidence")}
        lead={<T k={evidence.statementKey} />}
        accent
      />
      <DraftChip className="mb-8" />

      {/* The problem */}
      <Section eyebrow={t(E.problem.eyebrowKey)} title={t(E.problem.titleKey)}>
        <div className="grid gap-4 md:grid-cols-2">
          {E.problem.facts.map((f) => (
            <Stat
              key={f.id}
              value={f.value}
              textKey={f.textKey}
              noteKey={"noteKey" in f ? f.noteKey : undefined}
              refId={f.ref}
            />
          ))}
        </div>
      </Section>

      {/* The missing link */}
      <Section eyebrow={t(E.missingLink.eyebrowKey)} title={t(E.missingLink.titleKey)}>
        {E.missingLink.facts.map((f) => (
          <Stat key={f.id} value={f.value} textKey={f.textKey} refId={f.ref} tone="blush" />
        ))}
      </Section>

      {/* Guideline dose */}
      <Section eyebrow={t(E.guideline.eyebrowKey)} title={t(E.guideline.titleKey, PLAN_VALUES)}>
        <div className="rounded-card bg-leaf p-5 text-leaf-ink md:p-6">
          {E.guideline.bodyKeys.map((k) => (
            <p key={k} className="mb-2 text-lead">
              <T k={k} />
            </p>
          ))}
          <p className="mt-3 rounded-card bg-cream p-3 text-body font-bold text-ink">
            <T k={evidence.statementKey} />
          </p>
          <p className="mt-3 text-small">{E.guideline.refs.map((r) => REFS.get(r)).join(" · ")}</p>
        </div>
      </Section>

      {/* Limitations */}
      <Section eyebrow={t(E.limitations.eyebrowKey)} title={t(E.limitations.titleKey)}>
        <ul className="grid gap-2">
          {E.limitations.itemKeys.map((k) => (
            <li
              key={k}
              className="flex items-start gap-3 rounded-card border-2 border-rust bg-card p-3 text-body"
            >
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-rust" aria-hidden="true" />
              <T k={k} />
            </li>
          ))}
        </ul>
      </Section>

      {/* What PelviSaathi is / is not */}
      <Section eyebrow={t("evidencePage.positioningEyebrow")} title={t(POSITIONING.titleKey)}>
        <div className="grid gap-4 md:grid-cols-2">
          <PositioningCard kind="is" titleKey={POSITIONING.isTitleKey} keys={POSITIONING.isKeys} />
          <PositioningCard
            kind="isNot"
            titleKey={POSITIONING.isNotTitleKey}
            keys={POSITIONING.isNotKeys}
          />
        </div>
      </Section>

      {/* Validation plan */}
      <Section eyebrow={t(E.validationPlan.eyebrowKey)} title={t(E.validationPlan.titleKey)}>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {E.validationPlan.cards.map((c, i) => {
            const Icon = VALIDATION_ICONS[i] ?? FlaskConical;
            return (
              <li key={c.id} className="rounded-card bg-blush p-4 text-teal">
                <span
                  className="grid size-10 place-items-center rounded-full bg-rose-button text-lead font-bold text-white"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <h3 className="mt-3 flex items-center gap-2 font-sans text-body font-bold">
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  {t(c.titleKey)}
                </h3>
                <p className="mt-1 text-small">
                  <T k={c.bodyKey} />
                </p>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 rounded-card border-2 border-teal bg-card p-4 text-lead font-bold text-ink">
          <T k={E.validationPlan.hypothesisKey} />
        </p>
      </Section>

      {/* References */}
      <Section eyebrow={t("evidencePage.referencesEyebrow")} title={t(E.referencesTitleKey)}>
        <ol className="grid list-decimal gap-1.5 ps-6 text-body" lang="en">
          {E.references.map((r) => (
            <li key={r.id} id={`ref-${r.id}`}>
              {r.citation}
            </li>
          ))}
        </ol>
      </Section>
    </Page>
  );
}

function Section({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10 first-of-type:mt-0" aria-label={title}>
      <p className="eyebrow flex items-center gap-2 text-rose-deep">
        <Starburst className="size-4" />
        {eyebrow}
      </p>
      <h2 className="mb-4 mt-1 text-h3 text-rose md:text-h2">{title}</h2>
      {children}
    </section>
  );
}

function Stat({
  value,
  textKey,
  noteKey,
  refId,
  tone = "leaf",
}: {
  value: string;
  textKey: string;
  noteKey?: string | undefined;
  refId: string;
  tone?: "leaf" | "blush";
}) {
  return (
    <figure
      className={
        tone === "leaf"
          ? "rounded-card bg-leaf p-5 text-leaf-ink"
          : "rounded-card bg-blush p-5 text-teal"
      }
    >
      <p
        className="text-[3.2rem] font-semibold leading-none"
        style={{ fontFamily: '"EB Garamond", Georgia, serif' }}
        aria-hidden="true"
      >
        {value}
      </p>
      <p className="mt-3 text-lead">
        <T k={textKey} values={{ value }} />
      </p>
      {noteKey && (
        <p className="mt-2 text-small font-bold">
          <T k={noteKey} />
        </p>
      )}
      <figcaption className="mt-3 flex items-center gap-2 text-small">
        <BookOpen className="size-4 shrink-0" aria-hidden="true" />
        <span lang="en">{REFS.get(refId)}</span>
      </figcaption>
    </figure>
  );
}
