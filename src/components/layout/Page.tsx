import { useEffect, type ReactNode } from "react";
import { Construction } from "lucide-react";
import { Starburst } from "@/components/art/Starburst";
import { Blob } from "@/components/art/Blob";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";

/** Sets the translated document title: "<page> · PelviSaathi". */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · PelviSaathi` : "PelviSaathi";
  }, [title]);
}

/**
 * Page container. `width="flow"` is the centred 720px column used for
 * workflow screens; `"wide"` is the 1120px content width (SPEC §2.4).
 */
export function Page({
  width = "wide",
  children,
  className,
}: {
  width?: "flow" | "wide";
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative mx-auto w-full px-4 pb-12 pt-6 md:pt-10",
        width === "flow" ? "max-w-[720px]" : "max-w-[1120px]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Eyebrow + serif headline + optional lead, with an optional starburst accent. */
export function PageHeader({
  eyebrow,
  title,
  lead,
  accent = false,
  decorated = false,
}: {
  eyebrow?: string;
  title: string;
  lead?: ReactNode;
  accent?: boolean;
  decorated?: boolean;
}) {
  useDocumentTitle(title);
  return (
    <div className="relative mb-6">
      {decorated && (
        <Blob
          variant={3}
          className="absolute -right-24 -top-16 -z-10 size-56 opacity-80 md:-right-32"
        />
      )}
      {eyebrow && <p className="eyebrow text-rose-deep">{eyebrow}</p>}
      <h1 className="mt-1 flex items-start gap-2 text-h2 text-rose md:text-h1">
        <span>{title}</span>
        {accent && <Starburst className="mt-1 size-7 shrink-0" />}
      </h1>
      {lead && <div className="mt-3 max-w-[62ch] text-lead">{lead}</div>}
    </div>
  );
}

/** Temporary placeholder for screens delivered in later build phases. */
export function StubPage({ titleKey, flow = false }: { titleKey: string; flow?: boolean }) {
  const { t } = useT();
  return (
    <Page width={flow ? "flow" : "wide"}>
      <PageHeader title={t(titleKey)} />
      <p className="flex items-center gap-3 rounded-card border border-dashed border-teal bg-card p-4 text-body">
        <Construction className="size-6 shrink-0 text-teal" aria-hidden="true" strokeWidth={1.75} />
        {t("common.comingLater")}
      </p>
    </Page>
  );
}
