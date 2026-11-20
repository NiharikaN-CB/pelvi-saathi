# PelviSathi

ASHA-facing, offline-first, multilingual (English, ಕನ್ನಡ, हिन्दी) PWA for pelvic-floor
exercise support. The full specification is in [SPEC.md](SPEC.md).

All participant records stay in IndexedDB on the device. There is no backend, account,
analytics or network layer for records.

This project is connected to [Lovable](https://lovable.dev/projects/51c1da91-9f4c-4b25-9705-115216da9ac2).

## Development

Requires [Bun](https://bun.sh) (the lockfile is `bun.lock`).

```sh
bun install
bun run dev          # http://localhost:8080
bun run test         # Vitest suite
bun run lint
bun run i18n:check   # translation report; exits 1 if a safety-critical key is missing
bun run i18n:meta    # add new locale keys to src/locales/*.meta.json (reviewed: false)
bun run build        # static build in dist/client (with service worker)
bun run verify:browser  # after a build: real-browser checks (needs Chrome; CHROME_PATH to override)
bun run icons        # regenerate the PWA icons in public/icons
```

`verify:browser` serves `dist/client`, drives headless Chrome and checks every page at
360/412/768/1024/1440 px (and 200% text) for horizontal scroll, runs axe-core (WCAG 2.1 A/AA
including colour contrast), fails on console/CSP errors or requests to any other origin, then
installs the service worker, goes offline and runs the main user journeys. Screenshots and a
report are written to `.verify/`.

## Offline and security

- `vite-plugin-pwa` (Workbox) precaches the app shell, route chunks, fonts, locale and content
  files and icons. After one online load the app works fully offline. The service worker is
  generated after TanStack Start's prerender so the shell (`index.html`) is included.
- Production builds carry a Content-Security-Policy meta tag: everything from this origin, and
  `connect-src 'self'`. `'unsafe-inline'` is allowed for scripts and styles because the router
  injects inline hydration scripts.
- The service worker and app cache hold no personal data; "Erase all data" does not remove them.

## Where things live

| Path | Contents |
| --- | --- |
| `src/content/*.json` | Versioned clinical content: structure, ids, rules and i18n keys (no text) |
| `src/locales/{en,kn,hi}.json` | All text, UI and clinical (`content.*` namespace) |
| `src/locales/{kn,hi}.meta.json` | Per-key `reviewed` / `safetyCritical` flags |
| `src/logic/` | Pure decision and checking functions, unit-tested |
| `src/routes/` | TanStack Router file routes (SPEC §5.1) |

## Deploying

The build runs TanStack Start in SPA mode: `dist/client` is a static site whose
`index.html` serves every route. `vercel.json` and `netlify.toml` configure the
output directory and the fallback rewrite. On other static hosts, publish
`dist/client` and rewrite all paths to `/index.html`.

`VITE_ENABLE_DEMO_MODE=false` at build time removes Demo mode.
