import { CircleCheck, CircleX } from "lucide-react";
import { evidence } from "@/content";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";

/** "What PelviSaathi is / is not" twin cards (SPEC §2.3, §6.1, §6.14). */
export const POSITIONING = evidence.items.positioning;

export function PositioningList({ kind, keys }: { kind: "is" | "isNot"; keys: readonly string[] }) {
  const Icon = kind === "is" ? CircleCheck : CircleX;
  return (
    <ul className="grid gap-2 text-body">
      {keys.map((key) => (
        <li key={key} className="flex items-start gap-2">
          <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
          <T k={key} />
        </li>
      ))}
    </ul>
  );
}

export function PositioningCard({
  kind,
  titleKey,
  keys,
}: {
  kind: "is" | "isNot";
  titleKey: string;
  keys: readonly string[];
}) {
  const { t } = useT();
  return (
    <div
      className={
        "rounded-card border-2 bg-leaf p-5 text-leaf-ink " +
        (kind === "is" ? "border-teal" : "border-rust")
      }
    >
      <h3 className="text-h4 text-leaf-ink">{t(titleKey)}</h3>
      <div className="mt-3">
        <PositioningList kind={kind} keys={keys} />
      </div>
    </div>
  );
}
