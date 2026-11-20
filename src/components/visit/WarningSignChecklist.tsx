import { CircleCheck, CircleDot, Droplet, Zap, type LucideIcon } from "lucide-react";
import { warningSigns } from "@/content";
import { useT } from "@/i18n";
import type { WarningState } from "@/logic/routing";
import { toggleNone, toggleSign } from "@/logic/warningToggle";
import { CheckRow } from "./Choices";

const ICONS: Record<string, LucideIcon> = { "circle-dot": CircleDot, zap: Zap, droplet: Droplet };

/**
 * Warning-sign checklist (SPEC §6.4), shared by the visit and the check-in.
 * The worker must tick signs or "None of these signs are present".
 */
export function WarningSignChecklist({
  value,
  onChange,
  idPrefix = "ws",
}: {
  value: WarningState;
  onChange: (next: WarningState) => void;
  idPrefix?: string;
}) {
  const { t } = useT();
  return (
    <fieldset className="grid gap-2">
      <legend className="sr-only">{t(warningSigns.instructionKey)}</legend>
      {warningSigns.items.map((sign) => {
        const Icon = ICONS[sign.icon] ?? CircleDot;
        return (
          <CheckRow
            key={sign.id}
            id={`${idPrefix}-${sign.id}`}
            tone="warning"
            checked={value.signs.includes(sign.id)}
            onChange={(checked) => onChange(toggleSign(value, sign.id, checked))}
            icon={<Icon className="size-6 text-rust" strokeWidth={1.75} />}
          >
            {t(sign.labelKey)}
          </CheckRow>
        );
      })}
      <div className="mt-2">
        <CheckRow
          id={`${idPrefix}-none`}
          checked={value.none === true}
          onChange={(checked) => onChange(toggleNone(value, checked))}
          icon={<CircleCheck className="size-6 text-forest" strokeWidth={1.75} />}
        >
          {t(warningSigns.noneKey)}
        </CheckRow>
      </div>
    </fieldset>
  );
}
