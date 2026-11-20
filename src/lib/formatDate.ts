import { parseLocalDate } from "./dates";

/** Formats a "YYYY-MM-DD" local date in the active language. */
export function formatLocalDate(
  value: string,
  lng: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  return new Intl.DateTimeFormat(lng, options).format(parseLocalDate(value));
}
