import { version } from "../../package.json";

/** App version from package.json, stamped on every saved record (SPEC §3). */
export const APP_VERSION: string = version;

export { CONTENT_VERSION } from "@/content";

/** Build-time flag; demo mode is on unless explicitly set to "false" (SPEC §3). */
export const DEMO_MODE_ENABLED: boolean = import.meta.env["VITE_ENABLE_DEMO_MODE"] !== "false";
