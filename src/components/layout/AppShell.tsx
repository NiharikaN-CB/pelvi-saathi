import { useEffect, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { AppHeader } from "./AppHeader";
import { MobileNav } from "./MobileNav";
import { TranslationDraftBanner } from "./Banners";
import { registerServiceWorker } from "@/lib/serviceWorker";

/** True while the worker is inside a visit flow (/visit/*). */
export function useInVisit(): boolean {
  return useRouterState({ select: (s) => s.location.pathname.startsWith("/visit") });
}

/**
 * Global chrome (SPEC §5.2): header on every screen, translation-draft banner,
 * mobile bottom nav (hidden during a visit, where the visit header takes over).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useT();
  const inVisit = useInVisit();
  useEffect(() => registerServiceWorker(), []);
  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <a
        href="#main"
        className="no-print sr-only z-50 rounded-button bg-ink px-4 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {t("nav.skipToContent")}
      </a>
      <AppHeader />
      <TranslationDraftBanner />
      <main
        id="main"
        tabIndex={-1}
        className={cn("relative flex-1 overflow-x-clip outline-none", !inVisit && "pb-24 md:pb-0")}
      >
        {children}
      </main>
      {!inVisit && <MobileNav />}
      <Toaster />
    </div>
  );
}

/** Neutral loading state shown in the prerendered shell before the client app starts. */
export function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-cream" aria-busy="true">
      <p
        className="text-h3 text-rose"
        style={{ fontFamily: '"EB Garamond", Georgia, serif', fontWeight: 600 }}
      >
        PelviSaathi
      </p>
    </div>
  );
}
