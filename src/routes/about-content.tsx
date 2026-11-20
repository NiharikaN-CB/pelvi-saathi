import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, FileCheck2, FlaskConical, ShieldAlert, XCircle } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { CONTENT_VERSION, contentFileNames, contentMeta } from "@/content";
import {
  LANGUAGES,
  RELEASED_LANGUAGES,
  SOURCE_LANGUAGE,
  isSafetyCriticalKey,
  loadMeta,
  resources,
  useT,
  type Language,
} from "@/i18n";
import {
  compareLanguage,
  releaseGate,
  type LanguageReport,
  type MetaFile,
  type Resource,
} from "@/logic/i18nCheck";
import { APP_VERSION } from "@/lib/version";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/about-content")({
  component: AboutContentPage,
});

const LANGUAGE_NAMES: Record<Language, string> = { en: "English", kn: "ಕನ್ನಡ", hi: "हिन्दी" };

async function buildReports(): Promise<LanguageReport[]> {
  const metas = await Promise.all(LANGUAGES.map((l) => loadMeta(l)));
  return LANGUAGES.map((language, i) =>
    compareLanguage({
      language,
      source: resources[SOURCE_LANGUAGE].translation as Resource,
      target: resources[language].translation as Resource,
      meta: (metas[i] ?? {}) as MetaFile,
      isSafetyCritical: isSafetyCriticalKey,
      isSourceLanguage: language === SOURCE_LANGUAGE,
    }),
  );
}

/**
 * Content and version status (SPEC §6.17): app version, each content file's
 * version and review status, and per language the translation completeness
 * with missing / unreviewed keys, safety-critical keys flagged (FR-LANG-04).
 * Uses the same checker as `npm run i18n:check`.
 */
function AboutContentPage() {
  const { t } = useT();
  const [reports, setReports] = useState<LanguageReport[] | null>(null);
  const [metas, setMetas] = useState<Partial<Record<Language, MetaFile>>>({});

  useEffect(() => {
    let live = true;
    void (async () => {
      const r = await buildReports();
      const m = Object.fromEntries(
        await Promise.all(LANGUAGES.map(async (l) => [l, (await loadMeta(l)) ?? {}] as const)),
      ) as Partial<Record<Language, MetaFile>>;
      if (live) {
        setReports(r);
        setMetas(m);
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const gate = reports ? releaseGate(reports, RELEASED_LANGUAGES) : null;

  return (
    <Page>
      <PageHeader
        eyebrow={t("aboutContent.eyebrow")}
        title={t("pages.aboutContent")}
        lead={t("aboutContent.lead")}
      />

      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-card bg-leaf p-4 text-leaf-ink">
          <dt className="text-small font-bold">{t("aboutContent.appVersion")}</dt>
          <dd lang="en" className="text-h3 font-bold" data-testid="app-version">
            {APP_VERSION}
          </dd>
        </div>
        <div className="rounded-card bg-leaf p-4 text-leaf-ink">
          <dt className="text-small font-bold">{t("aboutContent.contentVersion")}</dt>
          <dd lang="en" className="break-words font-mono text-small" data-testid="content-version">
            {CONTENT_VERSION}
          </dd>
        </div>
      </dl>

      <section aria-labelledby="files-title" className="mt-8">
        <h2 id="files-title" className="text-h3 text-rose">
          {t("aboutContent.filesTitle")}
        </h2>
        <div className="mt-3 overflow-x-auto rounded-card border border-hairline bg-card">
          <table className="w-full border-collapse text-body">
            <thead>
              <tr className="border-b border-hairline">
                <th scope="col" className="p-3 text-start">
                  {t("aboutContent.file")}
                </th>
                <th scope="col" className="p-3 text-start">
                  {t("aboutContent.version")}
                </th>
                <th scope="col" className="p-3 text-start">
                  {t("aboutContent.status")}
                </th>
              </tr>
            </thead>
            <tbody>
              {contentFileNames.map((name) => {
                const meta = contentMeta(name);
                return (
                  <tr
                    key={name}
                    className="border-b border-hairline last:border-0"
                    data-testid={`file-${name}`}
                  >
                    <td className="p-3">
                      <code lang="en" className="font-mono text-small">
                        {name}.json
                      </code>
                    </td>
                    <td className="p-3" lang="en">
                      {meta.contentVersion}
                    </td>
                    <td className="p-3">
                      {meta.reviewStatus === "approved" ? (
                        <span className="inline-flex items-center gap-1 font-bold text-forest">
                          <FileCheck2 className="size-4" aria-hidden="true" />
                          {t("aboutContent.approved")}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-teal bg-blush px-2.5 py-0.5 text-small font-bold text-teal">
                          <FlaskConical className="size-4" aria-hidden="true" />
                          {t("aboutContent.draft")}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="lang-title" className="mt-8">
        <h2 id="lang-title" className="text-h3 text-rose">
          {t("aboutContent.languagesTitle")}
        </h2>
        {gate && (
          <p
            role="status"
            className={cn(
              "mt-3 flex items-start gap-2 rounded-card border-2 p-3 text-body font-bold",
              gate.ok ? "border-forest bg-card text-ink" : "border-rust bg-card text-ink",
            )}
            data-testid="release-gate"
          >
            {gate.ok ? (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-forest" aria-hidden="true" />
            ) : (
              <XCircle className="mt-0.5 size-5 shrink-0 text-rust" aria-hidden="true" />
            )}
            {gate.ok
              ? t("aboutContent.gateOk")
              : t("aboutContent.gateFail", {
                  languages: gate.failures
                    .map((f) => LANGUAGE_NAMES[f.language as Language])
                    .join(", "),
                })}
          </p>
        )}
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {reports?.map((r) => (
            <LanguageCard key={r.language} report={r} meta={metas[r.language as Language] ?? {}} />
          ))}
        </div>
      </section>
    </Page>
  );
}

function LanguageCard({ report, meta }: { report: LanguageReport; meta: MetaFile }) {
  const { t } = useT();
  const lng = report.language as Language;
  const isSource = lng === SOURCE_LANGUAGE;
  const critical = (key: string) => meta[key]?.safetyCritical === true || isSafetyCriticalKey(key);
  // Safety-critical keys first.
  const sortKeys = (keys: string[]) =>
    [...keys].sort((a, b) => Number(critical(b)) - Number(critical(a)) || a.localeCompare(b));

  return (
    <article
      className="rounded-card border border-hairline bg-card p-4 shadow-soft"
      data-testid={`lang-${lng}`}
    >
      <h3 className="flex flex-wrap items-center gap-2 text-h4 text-ink" lang={lng}>
        {LANGUAGE_NAMES[lng]}
        {isSource && (
          <span className="rounded-full bg-teal px-2 py-0.5 text-caption text-white">
            {t("aboutContent.source")}
          </span>
        )}
        {RELEASED_LANGUAGES.includes(lng) && (
          <span className="rounded-full border border-forest px-2 py-0.5 text-caption text-forest">
            {t("aboutContent.released")}
          </span>
        )}
      </h3>
      <p className="mt-2 text-h3 font-bold text-forest" data-testid={`complete-${lng}`}>
        {t("aboutContent.complete", { percent: report.completenessPercent })}
      </p>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-blush" aria-hidden="true">
        <span
          className="block h-full bg-forest"
          style={{ width: `${report.completenessPercent}%` }}
        />
      </div>
      <p className="mt-2 text-small">
        {t("aboutContent.counts", {
          translated: report.translatedKeys,
          total: report.totalKeys,
          reviewed: report.reviewedKeys,
          unreviewed: report.unreviewed.length,
        })}
      </p>
      {report.missing.length === 0 ? (
        <p className="mt-3 text-small font-bold text-forest">{t("aboutContent.noneMissing")}</p>
      ) : (
        <KeyList
          title={t("aboutContent.missingTitle", { count: report.missing.length })}
          keys={sortKeys(report.missing)}
          critical={critical}
          open
        />
      )}
      {!isSource && report.unreviewed.length > 0 && (
        <KeyList
          title={t("aboutContent.unreviewedTitle", { count: report.unreviewed.length })}
          keys={sortKeys(report.unreviewed)}
          critical={critical}
        />
      )}
    </article>
  );
}

function KeyList({
  title,
  keys,
  critical,
  open = false,
}: {
  title: string;
  keys: string[];
  critical: (key: string) => boolean;
  open?: boolean;
}) {
  const { t } = useT();
  return (
    <details className="mt-3 rounded-card border border-hairline" open={open}>
      <summary className="min-h-12 cursor-pointer p-3 text-body font-bold">{title}</summary>
      <ul className="max-h-72 overflow-y-auto px-3 pb-3 text-caption">
        {keys.map((key) => (
          <li
            key={key}
            className="flex items-start gap-2 border-b border-hairline py-1 last:border-0"
          >
            <code lang="en" className="break-all font-mono">
              {key}
            </code>
            {critical(key) && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rust px-1.5 font-bold text-ink">
                <ShieldAlert className="size-3 text-rust" aria-hidden="true" />
                {t("aboutContent.safetyCritical")}
              </span>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}
