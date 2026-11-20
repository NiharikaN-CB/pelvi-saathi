import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Armchair,
  ArrowRight,
  CalendarCheck,
  CircleCheck,
  CircleX,
  ClipboardCheck,
  PlayCircle,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { Blob } from "@/components/art/Blob";
import { Blossom } from "@/components/art/Blossom";
import { LineArtFace } from "@/components/art/LineArtFace";
import { Starburst } from "@/components/art/Starburst";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { DraftBanner } from "@/components/visit/DraftBanner";
import { useDocumentTitle } from "@/components/layout/Page";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { evidence } from "@/content";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";
import { DEMO_MODE_ENABLED } from "@/lib/version";
import type { NavTo } from "@/components/layout/navItems";

export const Route = createFileRoute("/")({
  component: HomePage,
});

type Tile = { to: NavTo; titleKey: string; descKey: string; icon: LucideIcon };

const TILES: Tile[] = [
  {
    to: "/seat-demo",
    titleKey: "home.tiles.seatDemo.title",
    descKey: "home.tiles.seatDemo.desc",
    icon: Armchair,
  },
  {
    to: "/plan",
    titleKey: "home.tiles.plan.title",
    descKey: "home.tiles.plan.desc",
    icon: CalendarCheck,
  },
  {
    to: "/check-in",
    titleKey: "home.tiles.checkIn.title",
    descKey: "home.tiles.checkIn.desc",
    icon: ClipboardCheck,
  },
  ...(DEMO_MODE_ENABLED
    ? [
        {
          to: "/demo",
          titleKey: "home.tiles.demo.title",
          descKey: "home.tiles.demo.desc",
          icon: PlayCircle,
        } as Tile,
      ]
    : []),
];

const TERTIARY: { to: NavTo; labelKey: string }[] = [
  { to: "/evidence", labelKey: "nav.evidence" },
  { to: "/dashboard", labelKey: "nav.dashboard" },
  { to: "/data", labelKey: "nav.data" },
];

function HomePage() {
  const { t } = useT();
  useDocumentTitle("");
  const positioning = evidence.items.positioning;

  return (
    <div className="relative">
      {/* Hero (SPEC §6.1) */}
      <section className="relative mx-auto grid w-full max-w-[1120px] items-center gap-6 px-4 pt-6 md:grid-cols-[1.25fr_0.75fr] md:gap-10 md:pt-12">
        <div className="relative order-1 mx-auto h-56 w-full max-w-xs md:order-2 md:h-80 md:max-w-none">
          <Blob variant={1} className="absolute inset-0 m-auto size-56 md:size-80" />
          <Blob
            variant={4}
            tone="leaf"
            className="absolute -bottom-2 left-6 size-20 opacity-70 md:size-28"
          />
          <LineArtFace className="absolute inset-0 m-auto h-52 w-44 md:h-72 md:w-60" />
          <Blossom className="absolute -right-1 top-0 size-16 md:size-20" />
        </div>
        <div className="order-2 md:order-1">
          <p className="eyebrow flex items-center gap-2 text-rose-deep">
            <Starburst className="size-5" />
            {t("home.eyebrow")}
          </p>
          <h1 className="mt-2 text-h2 text-rose md:text-[3.2rem] md:leading-[1.05]">
            {t("home.title")}
          </h1>
          <p className="mt-4 max-w-[52ch] text-lead">
            <T k="app.description" />
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1120px] px-4 pb-12">
        {/* Unfinished visit (SPEC §6.1, journey 4) */}
        <DraftBanner className="mt-8" />

        {/* Language selection in the main content (SPEC §6.1) */}
        <section
          aria-labelledby="choose-language"
          className="mt-8 rounded-card bg-leaf p-4 text-leaf-ink md:p-6"
        >
          <h2 id="choose-language" className="text-h4 text-leaf-ink">
            {t("lang.chooseTitle")}
          </h2>
          <p className="mt-1 text-body">{t("lang.chooseHelp")}</p>
          <LanguageSwitcher size="large" className="mt-3 border-leaf-ink" />
        </section>

        {/* Primary action (FR-VIS-01) */}
        <Button asChild size="lg" className="mt-6 w-full md:w-auto md:min-w-80">
          <Link to="/visit/start">
            {t("home.startVisit")}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>

        {/* Secondary action grid */}
        <section aria-labelledby="other-actions" className="mt-10">
          <h2 id="other-actions" className="sr-only">
            {t("home.actionsTitle")}
          </h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {TILES.map((tile) => (
              <li key={tile.to}>
                <Link
                  to={tile.to}
                  className="press flex h-full min-h-36 flex-col gap-2 rounded-card border border-hairline bg-card p-4 text-ink no-underline shadow-soft hover:border-teal"
                >
                  <tile.icon className="size-7 text-forest" aria-hidden="true" strokeWidth={1.75} />
                  <span className="text-body font-bold leading-snug">{t(tile.titleKey)}</span>
                  <span className="text-small text-muted-foreground">{t(tile.descKey)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Tertiary links */}
        <nav aria-label={t("home.linksLabel")} className="mt-6">
          <ul className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {TERTIARY.map((link, i) => (
              <li key={link.to} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">·</span>}
                <Link
                  to={link.to}
                  className="inline-flex min-h-12 items-center font-bold text-rose-deep underline-offset-4 hover:underline"
                >
                  {t(link.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* What PelviSathi is / is not */}
        <section aria-labelledby="is-is-not" className="mt-10">
          <h2 id="is-is-not" className="text-h3 text-rose">
            {t(positioning.titleKey)}
          </h2>
          <div className="mt-4 hidden gap-4 md:grid md:grid-cols-2">
            <PositioningCard
              kind="is"
              titleKey={positioning.isTitleKey}
              keys={positioning.isKeys}
            />
            <PositioningCard
              kind="isNot"
              titleKey={positioning.isNotTitleKey}
              keys={positioning.isNotKeys}
            />
          </div>
          <Accordion type="multiple" className="mt-3 grid gap-3 md:hidden">
            <AccordionItem
              value="is"
              className="rounded-card border-2 border-teal bg-leaf px-4 text-leaf-ink"
            >
              <AccordionTrigger className="text-leaf-ink">
                {t(positioning.isTitleKey)}
              </AccordionTrigger>
              <AccordionContent>
                <PositioningList kind="is" keys={positioning.isKeys} />
              </AccordionContent>
            </AccordionItem>
            <AccordionItem
              value="isNot"
              className="rounded-card border-2 border-rust bg-leaf px-4 text-leaf-ink"
            >
              <AccordionTrigger className="text-leaf-ink">
                {t(positioning.isNotTitleKey)}
              </AccordionTrigger>
              <AccordionContent>
                <PositioningList kind="isNot" keys={positioning.isNotKeys} />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>

        {/* Privacy footer line */}
        <footer className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-hairline pt-5 text-small">
          <ShieldCheck className="size-5 text-forest" aria-hidden="true" strokeWidth={1.75} />
          <span>{t("home.footer")}</span>
          <Link
            to="/data"
            className="inline-flex min-h-12 items-center font-bold text-rose-deep underline underline-offset-4"
          >
            {t("home.footerLink")}
          </Link>
        </footer>
      </div>
    </div>
  );
}

function PositioningList({ kind, keys }: { kind: "is" | "isNot"; keys: readonly string[] }) {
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

function PositioningCard({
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
