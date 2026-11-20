/**
 * Fictional demo figures for the dashboard (SPEC §6.13, FR-DASH-02).
 *
 * These numbers are hard-coded on purpose. They are NEVER written to Dexie and
 * NEVER combined with real counts. They are shown only in the separate,
 * striped "Demo data — fictional" section, each tile badged DEMO DATA.
 */
export const DEMO_DASHBOARD_FIGURES = Object.freeze({
  screened: 48,
  referred: 6,
  started: 39,
  completed: 17,
} as const);

export type DemoMetricId = keyof typeof DEMO_DASHBOARD_FIGURES;
