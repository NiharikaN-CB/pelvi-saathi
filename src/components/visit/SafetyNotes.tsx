import { AlertTriangle, CircleAlert, Info } from "lucide-react";
import type { ReactNode } from "react";
import { warningSigns } from "@/content";
import { T } from "@/i18n/T";
import { cn } from "@/lib/utils";

/** The red-flag message (SPEC §4.10). Rust border + icon + text, never colour alone. */
export function RedFlagNote({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "flex items-start gap-3 rounded-card border-2 border-rust bg-card p-3 text-body font-bold text-ink",
        className,
      )}
    >
      <AlertTriangle
        className="mt-0.5 size-6 shrink-0 text-rust"
        aria-hidden="true"
        strokeWidth={1.75}
      />
      <span>
        <T k={warningSigns.redFlagKey} />
      </span>
    </p>
  );
}

/** Blush callout with teal text (deck style), for neutral notes such as "does not diagnose". */
export function InfoNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "flex items-start gap-3 rounded-card bg-blush p-3 text-body text-teal",
        className,
      )}
    >
      <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
      <span>{children}</span>
    </p>
  );
}

/** Inline validation message: rust icon + text, announced politely. */
export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-2 flex items-center gap-2 text-body font-bold text-ink">
      <CircleAlert className="size-5 shrink-0 text-rust" aria-hidden="true" strokeWidth={2} />
      {children}
    </p>
  );
}
