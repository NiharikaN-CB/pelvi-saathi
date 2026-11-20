import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { isActivePath } from "./AppHeader";
import { MORE_SHEET_NAV, PRIMARY_NAV } from "./navItems";

const itemClass =
  "press flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-md px-1 text-caption font-bold text-ink no-underline";

/**
 * Mobile bottom navigation (≤767px, SPEC §5.2): Home · Visit · Check-in · Plan · More.
 * "More" opens a sheet with the remaining destinations.
 */
export function MobileNav() {
  const { t } = useT();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const moreActive = MORE_SHEET_NAV.some((i) => isActivePath(pathname, i.to));

  return (
    <nav
      aria-label={t("nav.main")}
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-cream pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5 gap-1 px-1 py-1">
        {PRIMARY_NAV.map((item) => {
          const active = isActivePath(pathname, item.to);
          return (
            <li key={item.to} className="min-w-0">
              <Link
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(itemClass, active && "bg-leaf text-leaf-ink")}
              >
                <item.icon className="size-6" aria-hidden="true" strokeWidth={1.75} />
                <span className="max-w-full text-center leading-tight">{t(item.labelKey)}</span>
              </Link>
            </li>
          );
        })}
        <li className="min-w-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            className={cn(itemClass, "cursor-pointer", moreActive && "bg-leaf text-leaf-ink")}
          >
            <Menu className="size-6" aria-hidden="true" strokeWidth={1.75} />
            <span className="max-w-full text-center leading-tight">{t("nav.more")}</span>
          </button>
        </li>
      </ul>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          aria-describedby={undefined}
          className="max-h-[85vh] overflow-y-auto rounded-t-[20px] bg-cream"
        >
          <SheetHeader>
            <SheetTitle className="font-display text-h3 text-rose">{t("nav.moreTitle")}</SheetTitle>
          </SheetHeader>
          <ul className="mt-2 grid gap-1">
            {MORE_SHEET_NAV.map((item) => {
              const active = isActivePath(pathname, item.to);
              return (
                <li key={item.to} className="min-w-0">
                  <Link
                    to={item.to}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "press flex min-h-14 items-center gap-3 rounded-card px-3 text-body font-bold text-ink no-underline hover:bg-blush/50",
                      active && "bg-leaf text-leaf-ink",
                    )}
                  >
                    <item.icon
                      className="size-6 text-forest"
                      aria-hidden="true"
                      strokeWidth={1.75}
                    />
                    {t(item.labelKey)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
