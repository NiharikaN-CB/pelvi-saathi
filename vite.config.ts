// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro, VITE_* env injection, @ path alias, React/TanStack dedupe, error logger plugins,
//     and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external. Never add compression plugins.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { Plugin } from "vite";
import { VitePWA, type VitePluginPWAAPI } from "vite-plugin-pwa";

/**
 * TanStack Start writes the SPA shell (index.html) during its post-build
 * prerender, after the client bundle has closed. vite-plugin-pwa normally
 * generates the service worker at that earlier point, so the offline shell
 * would be missing from the precache. This runs Workbox again once the whole
 * app (including the prerender) has been built.
 */
function generateServiceWorkerAfterPrerender(): Plugin {
  return {
    name: "pelvisaathi:pwa-after-prerender",
    apply: "build",
    enforce: "post",
    buildApp: {
      order: "post",
      async handler(builder) {
        const pwa = builder.config.plugins.find((p) => p.name === "vite-plugin-pwa") as
          (Plugin & { api?: VitePluginPWAAPI }) | undefined;
        if (!pwa?.api) throw new Error("vite-plugin-pwa not found");
        await pwa.api.generateSW();
      },
    },
  };
}

export default defineConfig({
  // PelviSaathi is a static, offline-first PWA with no server (SPEC §3, §9).
  // SPA mode prerenders a single HTML shell at build time; nitro (the server
  // runtime) is disabled so the build output is plain static files.
  nitro: false,
  tanstackStart: {
    spa: {
      enabled: true,
      prerender: {
        outputPath: "/index.html",
        crawlLinks: false,
        retryCount: 0,
      },
    },
  },
  plugins: [
    // Installable PWA with a precached app shell (SPEC §3, §10). The service
    // worker is registered from the client only (src/lib/serviceWorker.ts).
    VitePWA({
      registerType: "autoUpdate",
      outDir: "dist/client",
      injectRegister: false,
      manifestFilename: "manifest.webmanifest",
      includeAssets: ["favicon.ico", "icons/apple-touch-icon.png"],
      manifest: {
        name: "PelviSaathi",
        short_name: "PelviSaathi",
        description:
          "A simple exercise aid that helps women practise pelvic-floor exercises with guidance during a home visit.",
        lang: "en",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        theme_color: "#8CCE68",
        background_color: "#FFFDE5",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icons/maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        // App shell, route chunks, fonts, content and locale chunks, icons.
        globPatterns: ["**/*.{js,css,html,woff2,png,svg,ico,webmanifest}"],
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      devOptions: { enabled: false },
    }),
    generateServiceWorkerAfterPrerender(),
  ],
});
