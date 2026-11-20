import { createFileRoute } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { Database, HardDrive, Info, ShieldCheck } from "lucide-react";
import { EraseAllDialog } from "@/components/data/EraseAllDialog";
import { Page, PageHeader } from "@/components/layout/Page";
import { SCHEMA, TABLE_NAMES, countRecords, type TableName } from "@/db";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";

export const Route = createFileRoute("/data")({
  component: DataPage,
});

const NOTES = ["device", "clearing", "backup", "shared"] as const;

/** Data and privacy (SPEC §6.15, FR-DATA-01 to -04). */
function DataPage() {
  const { t } = useT();
  const counts = useLiveQuery(() => countRecords(), []);

  return (
    <Page>
      <PageHeader eyebrow={t("data.eyebrow")} title={t("pages.data")} accent decorated />

      <p className="flex items-start gap-3 rounded-card bg-leaf p-4 text-lead font-bold text-leaf-ink md:p-6">
        <ShieldCheck className="mt-1 size-7 shrink-0" aria-hidden="true" strokeWidth={1.75} />
        <span>
          <T k="data.statement" />
        </span>
      </p>

      {/* Storage notes */}
      <section aria-labelledby="storage-notes" className="mt-8">
        <h2 id="storage-notes" className="text-h3 text-rose">
          {t("data.notesTitle")}
        </h2>
        <ul className="mt-3 grid gap-2">
          {NOTES.map((id) => (
            <li
              key={id}
              className="flex items-start gap-3 rounded-card bg-blush p-3 text-body text-teal"
            >
              <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <T k={`data.notes.${id}`} />
            </li>
          ))}
        </ul>
      </section>

      {/* What is stored — generated from SCHEMA */}
      <section aria-labelledby="what-is-stored" className="mt-10">
        <h2 id="what-is-stored" className="text-h3 text-rose">
          {t("data.storedTitle")}
        </h2>
        <p className="mt-1 text-body text-muted-foreground">{t("data.storedIntro")}</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {TABLE_NAMES.map((table) => (
            <TableCard key={table} table={table} count={counts?.[table]} />
          ))}
          <article className="rounded-card border border-hairline bg-card p-4 shadow-soft">
            <h3 className="flex items-center gap-2 text-h4 text-ink">
              <HardDrive className="size-5 text-forest" aria-hidden="true" strokeWidth={1.75} />
              {t("data.browserStorage.title")}
            </h3>
            <p className="mt-2 text-body">
              <T k="data.browserStorage.body" />
            </p>
          </article>
        </div>
      </section>

      {/* Erase all data */}
      <section
        aria-labelledby="erase-all"
        className="mt-10 rounded-card border-2 border-rust bg-card p-4 md:p-6"
      >
        <h2 id="erase-all" className="text-h3 text-ink">
          {t("data.erase.title")}
        </h2>
        <p className="mb-4 mt-1 text-body">{t("data.erase.intro")}</p>
        <EraseAllDialog />
      </section>
    </Page>
  );
}

function TableCard({ table, count }: { table: TableName; count: number | undefined }) {
  const { t } = useT();
  const fields = SCHEMA[table].fields as readonly string[];
  return (
    <article className="rounded-card border border-hairline bg-card p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="flex items-center gap-2 text-h4 text-ink">
          <Database className="size-5 text-forest" aria-hidden="true" strokeWidth={1.75} />
          {t(`data.tables.${table}.title`)}
        </h3>
        <span
          className="rounded-full bg-leaf px-3 py-0.5 text-small font-bold text-leaf-ink"
          data-testid={`count-${table}`}
        >
          {t("data.recordCount", { count: count ?? 0 })}
        </span>
      </div>
      <p className="mt-1 text-small text-muted-foreground">{t(`data.tables.${table}.purpose`)}</p>
      <table className="mt-3 w-full border-collapse text-small">
        <thead>
          <tr className="border-b border-hairline text-start">
            <th scope="col" className="py-1.5 pe-3 text-start font-bold">
              {t("data.fieldHeader")}
            </th>
            <th scope="col" className="py-1.5 text-start font-bold">
              {t("data.meaningHeader")}
            </th>
          </tr>
        </thead>
        <tbody>
          {fields.map((field) => (
            <tr key={field} className="border-b border-hairline align-top last:border-0">
              <td className="py-1.5 pe-3">
                <code lang="en" className="break-all font-mono text-caption text-teal">
                  {field}
                </code>
              </td>
              <td className="py-1.5">
                <T k={`data.fields.${table}.${field}`} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
