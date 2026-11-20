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
bun run build        # static build in dist/client
```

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
