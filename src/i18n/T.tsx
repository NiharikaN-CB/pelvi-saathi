import type { TOptions } from "i18next";
import { useT } from "./index";

/**
 * Renders a translated string. If the active language has no translation for
 * `k`, the English text is shown inside a dotted-underline span with a small
 * "EN" badge and the tooltip "Translation pending" (SPEC §8).
 */
export function T({ k, values }: { k: string; values?: TOptions }) {
  const { raw, missing } = useT();
  const text = raw(k, values);
  if (!missing(k)) return <>{text}</>;
  const pending = raw("i18n.pending");
  return (
    <span className="i18n-missing" lang="en" title={pending} data-i18n-missing={k}>
      <span
        aria-label={pending}
        className="me-1 inline-block rounded-full border border-rose-deep px-1.5 align-middle text-[0.65rem] font-bold leading-4 text-rose-deep no-underline"
      >
        {raw("i18n.enBadge")}
      </span>
      {text}
    </span>
  );
}
