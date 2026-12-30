import {
  ClientOnly,
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import type { ReactNode } from "react";

import appCss from "../styles.css?url";
import "@/i18n";
import { AppShell, Splash } from "@/components/layout/AppShell";
import { ErrorPage, NotFoundPage } from "@/components/layout/StatusPages";

/**
 * Content-Security-Policy (SPEC §10): everything from this origin only, and
 * connect-src limited to 'self' so no record can be sent elsewhere.
 * 'unsafe-inline' is needed for the router's inline hydration scripts and
 * for style attributes. Production builds only (the dev server uses
 * websockets for hot reload).
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "PelviSaathi" },
      {
        name: "description",
        content:
          "A simple exercise aid that helps women practise pelvic-floor exercises with guidance during a home visit.",
      },
      { name: "theme-color", content: "#8CCE68" },
      { name: "robots", content: "noindex" },
      ...(import.meta.env.PROD ? [{ httpEquiv: "Content-Security-Policy", content: CSP }] : []),
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  // Unknown URLs render this inside the root component's <Outlet />, so the
  // shell (header, nav) is already present.
  notFoundComponent: NotFoundPage,
  errorComponent: RootError,
});

function RootShell({ children }: { children: ReactNode }) {
  // `lang` is updated on the client from the chosen language (SPEC §8).
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/**
 * Everything below runs on the client only. The build prerenders a static shell
 * (SPA mode) that shows a neutral splash; IndexedDB, localStorage,
 * speechSynthesis and the service worker are therefore never touched during
 * prerendering.
 */
function RootComponent() {
  return (
    <ClientOnly fallback={<Splash />}>
      <AppShell>
        <Outlet />
      </AppShell>
    </ClientOnly>
  );
}

/** Only reached if the shell itself fails, so it renders without the shell. */
function RootError({ reset }: ErrorComponentProps) {
  return (
    <ClientOnly fallback={<Splash />}>
      <ErrorPage onRetry={reset} />
    </ClientOnly>
  );
}
