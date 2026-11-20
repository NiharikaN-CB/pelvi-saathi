import {
  BookOpen,
  ClipboardCheck,
  Database,
  FileCheck2,
  GalleryHorizontal,
  Home,
  LayoutDashboard,
  CalendarCheck,
  PlayCircle,
  Armchair,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import { DEMO_MODE_ENABLED } from "@/lib/version";

export type NavTo =
  | "/"
  | "/visit/start"
  | "/check-in"
  | "/plan"
  | "/seat-demo"
  | "/cards"
  | "/dashboard"
  | "/evidence"
  | "/data"
  | "/demo"
  | "/about-content";

export type NavItem = { to: NavTo; labelKey: string; icon: LucideIcon };

const item = (to: NavTo, labelKey: string, icon: LucideIcon): NavItem => ({ to, labelKey, icon });

/** Primary destinations (SPEC §5.2): Home · Visit · Check-in · Plan (+ More). */
export const PRIMARY_NAV: NavItem[] = [
  item("/", "nav.home", Home),
  item("/visit/start", "nav.visit", Stethoscope),
  item("/check-in", "nav.checkIn", ClipboardCheck),
  item("/plan", "nav.plan", CalendarCheck),
];

/** "Learn" menu on desktop. */
export const LEARN_NAV: NavItem[] = [
  item("/evidence", "nav.evidence", BookOpen),
  item("/seat-demo", "nav.seatDemo", Armchair),
  item("/cards", "nav.cards", GalleryHorizontal),
];

/** "Supervisor" menu on desktop. */
export const SUPERVISOR_NAV: NavItem[] = [item("/dashboard", "nav.dashboard", LayoutDashboard)];

/** Remaining destinations, shown under "More" on desktop. */
export const OTHER_NAV: NavItem[] = [
  item("/data", "nav.data", Database),
  ...(DEMO_MODE_ENABLED ? [item("/demo", "nav.demo", PlayCircle)] : []),
  item("/about-content", "nav.contentStatus", FileCheck2),
];

/** The mobile "More" sheet, in the order given in SPEC §5.2. */
export const MORE_SHEET_NAV: NavItem[] = [
  item("/seat-demo", "nav.seatDemo", Armchair),
  item("/cards", "nav.cards", GalleryHorizontal),
  item("/dashboard", "nav.dashboard", LayoutDashboard),
  item("/evidence", "nav.evidence", BookOpen),
  item("/data", "nav.data", Database),
  ...(DEMO_MODE_ENABLED ? [item("/demo", "nav.demo", PlayCircle)] : []),
  item("/about-content", "nav.contentStatus", FileCheck2),
];
