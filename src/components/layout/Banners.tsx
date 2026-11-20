import { FlaskConical, Languages } from "lucide-react";
import { ANY_CONTENT_DRAFT } from "@/content";
import { useHasUnreviewedStrings, useT } from "@/i18n";
import { T } from "@/i18n/T";
import { cn } from "@/lib/utils";

/**
 * Slim, non-dismissable banner shown on workflow screens while any loaded
 * content file is a draft (SPEC §4.11).
 */
export function ContentDraftBanner({ className }: { className?: string }) {
  if (!ANY_CONTENT_DRAFT) return null;
  return (
    <p
      role="note"
      className={cn(
        "flex items-start gap-2 rounded-card bg-blush px-3 py-2 text-small font-bold text-teal",
        className,
      )}
    >
      <FlaskConical className="mt-0.5 size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
      <span>
        <T k="banner.contentDraft" />
      </span>
    </p>
  );
}

/** Shown when kn/hi is active and contains unreviewed strings (SPEC §8). */
export function TranslationDraftBanner() {
  const { lng } = useT();
  const unreviewed = useHasUnreviewedStrings(lng);
  if (!unreviewed) return null;
  return (
    <div role="note" className="no-print border-b border-hairline bg-blush">
      <p className="mx-auto flex w-full max-w-[1120px] items-start gap-2 px-4 py-1.5 text-small font-bold text-teal">
        <Languages className="mt-0.5 size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
        <span>
          <T k="banner.translationDraft" />
        </span>
      </p>
    </div>
  );
}

/** "Draft — pending clinical review" chip for individual draft content blocks. */
export function DraftChip({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-teal bg-blush px-2.5 py-0.5 text-caption font-bold text-teal",
        className,
      )}
    >
      <FlaskConical className="size-3.5" aria-hidden="true" strokeWidth={2} />
      <T k="common.draftChip" />
    </span>
  );
}
