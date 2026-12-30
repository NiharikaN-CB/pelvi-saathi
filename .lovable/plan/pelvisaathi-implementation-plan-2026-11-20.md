# PelviSaathi implementation plan

Build the ASHA-facing PelviSaathi app from the uploaded brief, keeping all participant records on-device and all provisional clinical guidance visibly marked for review.

## What will be built

- A responsive, multilingual app shell with the requested botanical visual identity, home screen, navigation, language switching, and draft-content and translation notices.
- The complete private visit flow: consent, screening, explicit warning-sign choice, data-driven routing, referral-only safety blocks, seat demonstration/fallback, picture cards, participant code, printable 12-week tracker, and completion.
- On-device participant tracking, check-ins and escalation, real-only supervisor metrics, separate fictional demo figures and isolated demo walkthrough, privacy/data-erasure tools, evidence and content-status pages.
- Versioned clinical content and English/Kannada/Hindi resources, translation-completeness reporting, focused logic tests, and offline/installable support.

## Technical approach

- Use TanStack Start routes, React, semantic design tokens, Dexie/IndexedDB as the sole record store, and local UI preferences only; add no accounts, cloud, analytics, or patient-data network calls.
- Keep clinical decisions in tested pure functions and content in versioned JSON. Build route coverage around the requested user journeys while preserving explicit unanswered and referral-blocking rules.
- Use the PWA skill's guarded `vite-plugin-pwa` generated service worker, register it only in eligible published contexts, and include locally available assets and fonts.
- Validate the principal visit and referral journeys, local persistence/erase behavior, responsive presentation, tests, and the preview build before completion.