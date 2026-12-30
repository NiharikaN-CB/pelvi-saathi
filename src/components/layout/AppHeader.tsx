import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Starburst } from "@/components/art/Starburst";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { OfflineStatus } from "./OfflineStatus";
import {
  LEARN_NAV,
  OTHER_NAV,
  PRIMARY_NAV,
  SUPERVISOR_NAV,
  type NavItem,
  type NavTo,
} from "./navItems";

export function isActivePath(pathname: string, to: NavTo): boolean {
  if (to === "/") return pathname === "/";
  if (to === "/visit/start") return pathname.startsWith("/visit");
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function Wordmark() {
  return (
    <Link
      to="/"
      lang="en"
      className="press inline-flex min-h-12 items-center gap-2 rounded-md text-[1.5rem] font-semibold leading-none text-rose no-underline md:text-h3"
      style={{ fontFamily: '"EB Garamond", Georgia, serif' }}
    >
      <Starburst className="size-6 md:size-7" />
      PelviSaathi
    </Link>
  );
}

const navLinkClass =
  "press inline-flex min-h-12 items-center gap-2 rounded-full px-3 text-small font-bold text-ink no-underline hover:bg-blush/50";
const navLinkActive = "bg-leaf text-leaf-ink hover:bg-leaf";

function NavMenu({
  labelKey,
  items,
  pathname,
}: {
  labelKey: string;
  items: NavItem[];
  pathname: string;
}) {
  const { t } = useT();
  const anyActive = items.some((i) => isActivePath(pathname, i.to));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(navLinkClass, "cursor-pointer", anyActive && navLinkActive)}
      >
        {t(labelKey)}
        <ChevronDown className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="min-w-52 rounded-card border-hairline bg-cream p-1"
      >
        {items.map((item) => (
          <DropdownMenuItem
            key={item.to}
            asChild
            className="min-h-12 cursor-pointer gap-3 text-body"
          >
            <Link to={item.to} aria-current={isActivePath(pathname, item.to) ? "page" : undefined}>
              <item.icon className="size-5 text-forest" aria-hidden="true" strokeWidth={1.75} />
              {t(item.labelKey)}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Global header (SPEC §5.2): wordmark with starburst, language switcher and
 * offline dot on every screen; full top navigation from 768px up, except
 * during a visit.
 */
export function AppHeader() {
  const { t } = useT();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // During a visit the visit header replaces all navigation (SPEC §5.2), so a
  // flagged visit has no link into seat, cards or plan content (SPEC §4.4).
  const inVisit = pathname.startsWith("/visit");
  return (
    <header className="no-print border-b border-hairline bg-cream md:sticky md:top-0 md:z-30">
      <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          <Wordmark />
          <OfflineStatus />
        </div>
        <LanguageSwitcher />
      </div>
      {!inVisit && (
        <nav
          aria-label={t("nav.main")}
          className="mx-auto hidden w-full max-w-[1120px] px-4 pb-2 md:block"
        >
          <ul className="flex flex-wrap items-center gap-1">
            {PRIMARY_NAV.map((item) => {
              const active = isActivePath(pathname, item.to);
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    className={cn(navLinkClass, active && navLinkActive)}
                  >
                    <item.icon className="size-5" aria-hidden="true" strokeWidth={1.75} />
                    {t(item.labelKey)}
                  </Link>
                </li>
              );
            })}
            <li>
              <NavMenu labelKey="nav.learn" items={LEARN_NAV} pathname={pathname} />
            </li>
            <li>
              <NavMenu labelKey="nav.supervisor" items={SUPERVISOR_NAV} pathname={pathname} />
            </li>
            <li>
              <NavMenu labelKey="nav.more" items={OTHER_NAV} pathname={pathname} />
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
