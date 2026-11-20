import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";

export type PillOption<V extends string> = { value: V; label: string };

/**
 * Large segmented pills (SPEC §2.5). The selected option shows a filled colour,
 * a check icon and bold text, so state never depends on colour alone.
 * Implemented as an ARIA radio group.
 */
export function ChoicePills<V extends string>({
  value,
  onChange,
  options,
  labelledBy,
  invalid = false,
  className,
}: {
  value: V | null;
  onChange: (value: V) => void;
  options: PillOption<V>[];
  labelledBy: string;
  invalid?: boolean;
  className?: string;
}) {
  const focusIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-invalid={invalid || undefined}
      className={cn("flex flex-wrap gap-2", className)}
      onKeyDown={(e) => {
        const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"];
        if (!keys.includes(e.key)) return;
        e.preventDefault();
        const current = options.findIndex((o) => o.value === value);
        const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
        const next = options[(current + step + options.length) % options.length];
        if (next) {
          onChange(next.value);
          const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]");
          buttons[options.indexOf(next)]?.focus();
        }
      }}
    >
      {options.map((option, i) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={i === focusIndex ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cn(
              "press inline-flex min-h-14 min-w-28 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border-2 px-5 text-lead sm:flex-none",
              selected
                ? "border-forest bg-forest font-bold text-white"
                : "border-teal bg-card text-ink hover:bg-blush/40",
            )}
          >
            {selected && <Check className="size-5" aria-hidden="true" strokeWidth={2.5} />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** Yes / No pills. */
export function YesNoPills({
  value,
  onChange,
  labelledBy,
  invalid,
}: {
  value: "yes" | "no" | null;
  onChange: (value: "yes" | "no") => void;
  labelledBy: string;
  invalid?: boolean;
}) {
  const { t } = useT();
  return (
    <ChoicePills
      value={value}
      onChange={onChange}
      labelledBy={labelledBy}
      invalid={invalid ?? false}
      options={[
        { value: "yes", label: t("common.yes") },
        { value: "no", label: t("common.no") },
      ]}
    />
  );
}

/** A large, full-width checkbox row (≥ 56px tall) with an optional icon. */
export function CheckRow({
  checked,
  onChange,
  children,
  icon,
  tone = "default",
  id,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  icon?: ReactNode;
  tone?: "default" | "warning";
  id?: string;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "press flex min-h-14 cursor-pointer items-center gap-3 rounded-card border-2 bg-card px-4 py-3 text-body",
        checked
          ? tone === "warning"
            ? "border-rust bg-blush/40 font-bold"
            : "border-forest bg-leaf/30 font-bold"
          : "border-hairline hover:border-teal",
      )}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className={cn(
          "size-6 shrink-0 cursor-pointer",
          tone === "warning" ? "accent-[var(--rust)]" : "accent-[var(--forest)]",
        )}
      />
      {icon && (
        <span className="shrink-0" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="flex-1">{children}</span>
      {checked && <Check className="size-5 shrink-0" aria-hidden="true" strokeWidth={2.5} />}
    </label>
  );
}
