# LOVABLE MASTER PROMPT — PelviSaathi (ASHA-facing PWA)

Build the complete, working application described below. This is not a landing page or marketing site. It is a multi-screen, offline-capable, multilingual Progressive Web App for frontline health workers. All buttons, forms, flows, filters and data operations must actually work end to end. Where clinical wording or logic still needs approval, build the full mechanism, load the content from a config file, and label that content as "Draft: pending clinical review". Do not leave a function unbuilt.

Read this whole prompt before you start. Sections 4 (Safety rules) and 9 (Data and privacy) are hard constraints. They override any default Lovable pattern, including adding Supabase, adding login, or adding analytics.

---

## 1. Purpose and vision

**PelviSaathi** is a low-cost pelvic-floor exercise support system for women in India. It is delivered by ASHA workers and other trained frontline health workers during visits that already happen: postnatal home visits, hospital discharge counselling and women's self-help group meetings.

The full system has four parts:
1. **Saathi Seat.** An external soft air cushion connected to a pressure dial. It gives a visual cue to help a woman notice bearing down or straining while she practises. It is a training aid only, its accuracy is not validated, and it is external use only.
2. **Picture cards.** Illustrated, step-by-step exercise instructions in Kannada, Hindi and English.
3. **12-week tracker.** A tick-box calendar: 8 contractions, 3 times daily, for 12 weeks (subject to clinical review).
4. **ASHA workflow.** Screen → Show → Practise → Check in → Refer.

**This app is the ASHA-facing digital layer.** It lets the worker:
- choose a language
- run a private, consent-based screening visit
- check for warning signs and stop or refer when they are present
- demonstrate the seat and the picture cards
- issue the 12-week plan and tracker
- run follow-up check-ins
- view an evidence page
- let a supervisor view a dashboard that keeps fictional demo figures separate from real entries stored on the device

**Product description (use this wording on Home):** "A simple exercise aid that helps women practise pelvic-floor exercises with guidance during a home visit."

**Positioning, enforced everywhere:** PelviSaathi is an exercise-training aid and care-navigation support tool. It is **not** a diagnostic device, **not** a measure of muscle strength, **not** a treatment or cure for incontinence, and **not** clinically validated yet. It does not replace a clinician.

**Users and roles** (there are no login accounts; roles are distinguished by screen, not by authentication):
- **ASHA / frontline worker** (primary user). Runs visits and check-ins, demonstrates the seat and cards.
- **Woman / participant.** Is present during the visit and may use the tracker. She never creates an account.
- **Programme supervisor.** Views the Dashboard.
- **Clinical reviewer.** Does not use the app directly. Approves the content in the content files and the review-status labels (see §10).

**Design principles:** affordable, analog-first, privacy by default, clinically bounded, inclusive (low literacy, local languages), human-supported, evidence-transparent.

---

## 2. Design system (from the PelviSaathi pitch deck)

The visual identity is **soft, warm, botanical and feminine, but credible**. It should feel like a printed community-health booklet that has been carefully designed, not like a SaaS dashboard or a generic AI template. Key elements: cream paper background, fresh leaf-green and blush-pink colour blocks, coral serif headlines, organic blob shapes, a single-line face drawn in coral, pink blossoms with green leaves, and a small green "starburst / splat" flower motif.

### 2.1 Colour tokens
Define these as CSS variables and Tailwind theme colours. Use semantic names.

| Token | Hex | Use |
|---|---|---|
| `cream` | `#FFFDE5` | App background (the paper colour) |
| `leaf` | `#8CCE68` | Feature panels, hero bands, "is" card fill, progress fills, decorative splats |
| `leaf-ink` | `#14432F` | Text on `leaf` surfaces (contrast 5.9:1). **Never put white text on `leaf`** (contrast is only 1.9:1). |
| `forest` | `#2E7A3A` | Green text/icons on cream; secondary button fill with white text (5.2:1) |
| `blush` | `#F8C9C3` | Callout boxes, blob shapes, info panels, stat-card fills |
| `rose` | `#E26B71` | Display headlines ≥24px, line-art, numbered step circles, decorative strokes |
| `rose-deep` | `#B5424B` | Coral text at body size, links, eyebrow labels on cream (5.3:1) |
| `rose-button` | `#C2505A` | Primary button fill with white text (4.6:1) |
| `teal` | `#1E5A5C` | Outline borders (for example the "PelviSaathi is" card), text on `blush` (5.3:1), focus rings |
| `rust` | `#C4623F` | Border of the "PelviSaathi is not" card, and warning/referral accents (always with an icon and text) |
| `ink` | `#2F3B35` | Default body text on cream (11.4:1) |
| `leaf-deep` | `#15684E` | Leaf shading in illustrations only |

All text must meet WCAG AA (4.5:1 for body text, 3:1 for text ≥24px). Pure `rose` is allowed only for large display text and decoration.

### 2.2 Typography
- **Display / headings:** *EB Garamond*, SemiBold 600. Use it for page titles, section headlines and big numbers (for example "21.8%"). Use sentence case and an editorial tone. Colour: `rose` on cream, `leaf-ink` on leaf.
- **UI / body:** *DM Sans*, Regular 400 and Bold 700. Use it for body text, buttons, labels and data.
- **Indic scripts:** *Noto Sans Kannada* and *Noto Sans Devanagari*. Set them as fallbacks in the font stack, and use them as primary fonts when `kn` / `hi` is active. Increase line-height to 1.7 for Indic scripts. Do not use the serif for Kannada or Hindi; use the Noto Sans family at the same weights.
- **Eyebrow labels:** DM Sans, 12–13px, uppercase, letter-spacing 0.06em, `rose-deep` or `forest`. Examples: "THE MISSING LINK", "VALIDATION PLAN".
- **Base size:** 17px body on mobile and 18px on desktop, because many users have low literacy. Type scale: 13 / 15 / 17 / 20 / 24 / 30 / 38 / 48.
- **Self-host all fonts** with `@fontsource/*` packages so they work offline and no third-party request is made. Do not load Google Fonts from a CDN.

### 2.3 Shapes, illustration and motifs
- **Organic blobs:** soft, irregular SVG blob shapes in `blush` (and occasionally `leaf`) that bleed off page edges behind content, as in the deck. Make them a reusable `<Blob variant>` component with 4–5 shape variants.
- **Starburst flower:** a small green rounded-petal "splat" SVG in `leaf`, used sparingly as an accent near headings and corners.
- **Line-art face:** an original single continuous coral line drawing of a calm woman's profile. Use it on the Home hero and the empty states. Draw it as SVG yourself; it must be original, with no stock or copyrighted art.
- **Blossoms:** an original, simple pink five-petal blossom SVG with green leaves, used in hero corners. Keep it light and do not clutter working screens.
- **No photographs of people anywhere.**
- **Radius:** 10px for cards, 999px (pill) for chips, segmented controls and the language switcher, 14px for primary buttons.
- **Numbered step circles:** filled `rose` circles with white numerals (white on rose is acceptable only at ≥24px bold; otherwise use `rose-button`). Join them with a thin line, as in the deck's "Screen · Show · Practise · Check in · Refer" journey. Use this as the visit stepper.
- **Card styles from the deck:**
  - `leaf` panels with `leaf-ink` headings
  - `blush` callouts with `teal` text
  - "is / is not" twin cards: `leaf` fill with a `teal` 2px border, and `leaf` fill with a `rust` 2px border
  - KPI tiles: `leaf` square tiles with a large serif number
- **Elevation:** almost flat. Use 1px borders (`teal` at 15% opacity) and very soft shadows (`0 1px 2px rgb(0 0 0 / 0.06)`). No glassmorphism, no gradients except subtle petal shading in illustrations.
- **Icons:** Lucide, 1.75px stroke, coloured to match the text.

### 2.4 Layout and density
- The primary device is an **entry-level Android phone (360–412px wide)**. Design mobile-first, then scale up to tablet (768px) and desktop (≥1024px, content max-width 1120px, working flows max-width 720px and centred).
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64. Use generous whitespace with clear hierarchy, and one primary action per screen.
- **Touch targets ≥48×48px.** Primary buttons are full-width on mobile.
- Decoration (blobs, flowers) goes on Home, Evidence, empty states and section headers. Workflow screens (screening, warning signs, check-in) must be calm and uncluttered, with at most a small corner blob.

### 2.5 Micro-interactions
- Buttons: 150ms colour/scale feedback (scale 0.98 on press) and visible focus rings (`teal`, 3px, offset 2px).
- Stepper: animated progress line between the step circles.
- Yes/No controls: large segmented pills. The selected state must show a filled colour **and** a check icon **and** bold text, so it never relies on colour alone.
- Tracker ticks: a short spring "pop" when ticked, plus a gentle haptic `navigator.vibrate(10)` where supported.
- Seat demo: smooth needle animation (see §6.6).
- Respect `prefers-reduced-motion`: disable all non-essential motion.
- Toasts: bottom, short, translated.

---

## 3. Technical stack and architecture

- **React + Vite + TypeScript**, Tailwind CSS, shadcn/ui (restyled to the tokens above), React Router.
- **i18next + react-i18next**, with JSON resource files per language: `en`, `kn`, `hi`.
- **IndexedDB through Dexie.js** for all records. This is the only data store. `localStorage` holds only the UI language and demo-mode flag (or put those in Dexie too).
- **vite-plugin-pwa (Workbox)**: precache the app shell, fonts, i18n files, content JSON and card illustrations, and provide an installable manifest (name "PelviSaathi", theme colour `#8CCE68`, background `#FFFDE5`). After first load, the app must work fully offline.
- **Web Speech API (`speechSynthesis`)** for an optional "Read aloud" button on instruction screens. Use it only if a voice for the active language exists; otherwise hide the button. Do not show it as broken.
- **NO backend, NO Supabase, NO authentication, NO cloud database, NO third-party analytics, trackers, error-reporting SDKs or CDN fonts.** The PRD explicitly scopes cloud patient records and sync out of this MVP. Personal records must make no network requests. Do not add Lovable Cloud or Supabase integration even if prompted by defaults.
- **Content separated from UI code** (a maintainability requirement). All clinical and safety content lives in versioned files under `src/content/`:
  - `screening.json` (questions)
  - `warningSigns.json`
  - `routing.json` (the decision table)
  - `seat.json` (setup, positioning, cleaning, inspection, cue explanation, fallback)
  - `cards.json` (picture-card steps)
  - `plan.json` (dose, duration, completion rule)
  - `checkin.json` (fields and escalation rules)
  - `evidence.json` (facts, references)
  - `metrics.json` (metric definitions)
  
  Each file has `{ "contentVersion": "0.1.0", "reviewStatus": "draft" | "approved", "items": … }`. UI strings live in i18n files; clinical text has a translation key per language inside the content files or the i18n files. Pick one approach and keep it consistent.
- **Version stamping:** expose `APP_VERSION` (from package.json) and a combined `CONTENT_VERSION`, and stamp them on every saved visit and check-in record. This is an auditability requirement.
- **Build-time flag** `VITE_ENABLE_DEMO_MODE` (default `true` for this demo build). When it is `false`, the Demo mode entry point and the demo dashboard section are removed entirely. This implements "disable demo mode in production".
- Lazy-load routes. Keep the bundle small. No chart library is needed (the dashboard uses tiles and simple CSS bars).
- Write unit tests (Vitest) for: the routing decision logic, the check-in escalation logic, the metric calculations, the "unanswered ≠ No" rule, the erase-all function, and the i18n completeness checker.

---

## 4. Non-negotiable safety rules (apply to every screen and string)

1. **No diagnosis or severity labels.** The app never says or implies that a woman "has" incontinence, prolapse, weakness or any condition. It never shows a score, severity or type label from the answers. (FR-VIS-06)
2. **Screening is a routing aid.** Show this sentence on the screening screens: "These questions help decide the next step. They do not diagnose any condition."
3. **Unanswered is never "No".** Every question must be explicitly answered. Continue stays disabled until all are answered, and the summary shows "Not answered" where relevant. (FR-VIS-02)
4. **Any warning sign blocks the exercise path.** If one or more warning signs is ticked, there is no button, link, back-door or deep link that reaches seat demonstration, picture cards, plan issue or tracker for that visit. The worker sees referral guidance only. Direct navigation to `/visit/seat` and the steps after it must redirect to `/visit/refer` when the visit is flagged. (FR-VIS-04, FR-PLAN-05)
5. **Approved referral wording** (Appendix A): "A warning sign is present. Do not start the exercise programme; refer to the PHC doctor or locally approved care pathway."
6. **Seat wording:** never "measures strength", "accuracy", "diagnoses", "score" or "reading of muscle". Approved description: "An external training aid that provides a pressure cue intended to help identify bearing down/straining. It is not a diagnostic device." (FR-SEAT-04)
7. **Evidence wording:** "The exercise approach is supported by published guidance and research. PelviSaathi's ability to improve technique or outcomes must be evaluated in a pilot."
8. **Demo data wording:** "Demo figures are fictional and shown for demonstration only. Real entries are displayed separately."
9. **Missed days are never shamed.** Use encouraging "pick up where you left off" language. (FR-PLAN-04)
10. **The red-flag message appears on relevant screens:** the warning-sign step, the referral screen, the check-in, the plan page and every picture card footer. It reads: "If you notice a bulge or lump, pelvic pain or blood in urine — stop and see the PHC doctor."
11. **Content review banner:** if any loaded content file has `reviewStatus: "draft"`, show a slim, non-dismissable `blush` banner on workflow screens: "Clinical content is a draft pending review — for demonstration and training only." It must be translated.

---

## 5. Information architecture and navigation

### 5.1 Routes
| Route | Screen |
|---|---|
| `/` | Home |
| `/visit/start` | Before you begin (purpose, privacy, consent) |
| `/visit/questions` | Three screening questions |
| `/visit/warning-signs` | Warning-sign checklist |
| `/visit/next-step` | Next-step summary |
| `/visit/refer` | Referral guidance (end of flagged path) |
| `/visit/assess` | "Seek assessment" guidance (end of that path) |
| `/visit/seat` | Seat demonstration (in-visit) |
| `/visit/cards` | Picture cards walkthrough (in-visit) |
| `/visit/plan` | Issue 12-week plan and participant code |
| `/visit/done` | Visit complete summary |
| `/seat-demo` | Stand-alone Seat demo and training (outside a visit) |
| `/cards` | Picture card library and print view |
| `/plan` | 12-week plan overview and per-participant tracker |
| `/check-in` | Check-in: choose participant → check-in flow |
| `/dashboard` | Supervisor dashboard |
| `/evidence` | Evidence, limitations and references |
| `/data` | Data and privacy (local-data statement, erase all) |
| `/demo` | Demo mode (3 minutes); only when the flag is on |
| `/about-content` | Content and version status (app version, content versions, review status per file, translation completeness per language) |
| `*` | Friendly 404 with a link back to Home |

### 5.2 Global chrome
- **Header (all screens):** PelviSaathi wordmark (EB Garamond, `rose`) with a small starburst; the **language switcher** as a three-option pill segmented control: `English | ಕನ್ನಡ | हिन्दी`. The active language is visibly filled (FR-LANG-01). Also an "Offline ready" status dot (green when the service worker is active, with a tooltip).
- **Mobile bottom navigation (≤767px):** Home · Visit · Check-in · Plan · More. "More" opens a sheet with Seat demo, Picture cards, Dashboard, Evidence, Data & privacy, Demo mode, Content status.
- **Tablet/desktop:** top navigation with the same destinations. Group "Supervisor" (Dashboard) and "Learn" (Evidence, Seat demo, Picture cards) as menus.
- **During a visit,** hide the bottom nav and show a **visit header**: the step circles (Screen → Show → Practise → Refer as applicable), an "End visit" button (it asks for confirmation, discards in-progress answers, and returns Home), and Back.
- The language can be switched at any point, including mid-visit, without losing answers.

---

## 6. Screens and feature behaviour

### 6.1 Home (`/`)
- Hero on cream with a `blush` blob and the coral line-art face (right side on desktop, top on mobile), the eyebrow "PELVIC-FLOOR EXERCISE SUPPORT", the headline "Bringing pelvic health support closer to every woman." (EB Garamond), and the product description from §1.
- **Language selection in the main content as well as the header** (large buttons with script labels). A brief explainer: "Choose the language the woman is most comfortable with."
- **Primary CTA: "Start a visit"** (`rose-button`, full width on mobile). It goes to `/visit/start`. (FR-VIS-01)
- **Secondary action grid** (2×2 on mobile, 4 across on desktop), each a tile with an icon, title and one-line description: **Seat demo**, **12-week plan**, **Check-in**, **Demo mode (3 minutes)** (the last only if the flag is on).
- Tertiary links: Evidence · Dashboard · Data & privacy.
- If an **unfinished visit draft** exists, show a `blush` banner: "An unfinished visit was found from [relative time]. Resume or Discard". Discard asks for confirmation.
- A short "What PelviSaathi is / is not" strip (twin cards, collapsed to an accordion on mobile):
  - **Is:** a training aid for pelvic-floor exercise; a delivery script for ASHA visits; multilingual, low-literacy support; a referral prompt for warning signs.
  - **Is not:** a diagnostic device; a measure of muscle strength; a treatment or cure for incontinence; clinically validated (yet).
- Footer line: "Data stays on this device. No names, phone numbers or photos are collected." with a link to `/data`.

### 6.2 Visit step 1: Before you begin (`/visit/start`) (FR-VIS-03)
- The worker reads out the purpose (short script, with "Read aloud" if available): what PelviSaathi is, that it is voluntary, that she can stop at any time, and that no name, phone number or photo is recorded.
- **Privacy checklist** (each item must be ticked before continuing): "We are in a private place, or others have stepped away." "I will ask the questions gently and privately."
- **Consent question:** "Does she agree to continue?" with Yes / No pills.
  - **No:** show a respectful closing screen ("Thank her. She can ask for this support at any later visit.") and end the visit. **No record is saved.**
  - **Yes:** create an in-progress visit draft with a UUID (stored in a Dexie `drafts` table so that a refresh doesn't lose it), then continue.
- Show this before any screening question appears.

### 6.3 Visit step 2: Three screening questions (`/visit/questions`) (FR-VIS-02, -06, -07)
Load the questions from `screening.json` (draft wording, adapted from the 3IQ concept, pending clinical review):
1. "Do you leak urine when you cough, sneeze, laugh or lift something heavy?"
2. "Do you leak urine when you feel a sudden, strong urge to pass urine and can't reach the toilet in time?"
3. "Do these symptoms bother you or limit your daily activities?"

- Show one question per card on mobile (with a progress indicator "1 of 3") and all three stacked on tablet/desktop. Each card has large **Yes / No** pills, and "Read aloud" if available.
- Show the "does not diagnose" note from §4.2.
- Continue is disabled until all three are answered. If the worker tries to continue, highlight the unanswered card(s) with a `rust` outline, an icon and the text "Please answer this question".
- Back navigation keeps the answers. Answers persist in the draft until the visit is finished or ended. Changing the language keeps the answers.
- **All question text must be fully translated.** No English labels may appear when Hindi or Kannada is selected (this fixes the observed MVP bug; see §8).

### 6.4 Visit step 3: Warning-sign checklist (`/visit/warning-signs`) (FR-VIS-04)
- Instruction: "Ask gently. Tick any that apply. If any are ticked, do not start exercises — refer to the PHC doctor."
- Load the checklist from `warningSigns.json`. The provisional list, from the deck and PRD, is pending clinical approval of the complete list and urgency:
  - A bulge or lump felt in, or coming out of, the vagina
  - Pain in the pelvic area
  - Blood in the urine
- Show each sign as a large checkbox row with a simple icon. The worker must make an explicit choice: tick one or more signs, **or** tick "None of these signs are present". "None" is mutually exclusive with the signs: ticking a sign clears "None", and ticking "None" clears the signs. Continue is disabled until one of these states is chosen, so a blank checklist is never treated as "none".
- Each sign has an optional `urgency` field in the JSON (`null` for now). If it is set, the referral screen shows the matching urgency text. Leave the mechanism in place but unpopulated.

### 6.5 Visit step 4: Next-step summary (`/visit/next-step`) (FR-VIS-05)
- Shows a recap of the answers (Yes / No / Not answered) and the warning-sign status, followed by **exactly one** outcome card:
  - **Stop and refer** (`rust` border, alert icon). This happens if any warning sign is ticked. Its only action is "View referral guidance" → `/visit/refer`.
  - **Proceed with exercise education** (`leaf` card). Its action is "Continue to demonstration" → `/visit/seat`.
  - **Seek assessment** (`blush` card with a `teal` border). Its action is "View guidance" → `/visit/assess`.
- **The outcome comes from a data-driven decision table in `routing.json`, not from logic hard-coded in components.** Implement a pure function `decideNextStep(answers, warningSigns, routingTable) → "refer" | "proceed" | "assess"`. Warning signs always take priority and return `refer`; this rule is hard-coded as a safety invariant in addition to the table.
- **Provisional default table** (mark it `reviewStatus: "draft"`; the product team must confirm it, see §12):
  - any warning sign → `refer`
  - Q1 = Yes (with or without Q2) and no warning sign → `proceed`
  - Q1 = No, Q2 = Yes, no warning sign → `assess` (because the PRD says not every type of leakage is suitable for the same exercise programme)
  - Q1 = No, Q2 = No → `assess`, with guidance text "No exercise programme is started from this screen. Share general information and ask again at a later visit." This text is a draft.
  - Q3 is recorded but does not change the route in the provisional table.
- The outcome card never names a condition.

### 6.6 Referral and assessment endpoints
**`/visit/refer`:**
- Large `rust`-accented card with the approved referral wording (§4.5) and a list of the warning signs that were ticked (as plain text: "Reported: pelvic pain").
- Guidance placeholder fields from content: "Where to refer: PHC doctor or locally approved care pathway."
- A "Finish visit" button saves the record (outcome `refer`) and goes to `/visit/done`.
- There is **no** button to the seat, cards or plan.

**`/visit/assess`:**
- The guidance text from `routing.json`, then "Finish visit", which saves the record (outcome `assess`).

### 6.7 Visit step 5: Seat demonstration (`/visit/seat`, and stand-alone `/seat-demo`) (FR-SEAT-01 to -05)
Shared component `SeatDemo`:
- **Intro:** the approved seat description (§4.6) plus "Training aid only. Not validated against physiotherapist assessment."
- **Interactive gauge simulation:** an SVG round dial (cream face, `teal` ticks, coral needle) next to a stylised cushion pill. Two big buttons:
  - **"Show correct lift ↑":** the needle stays steady, with a tiny natural wobble.
  - **"Show bearing down ↓":** the needle jumps clockwise, then settles back.
  
  Caption the two states "Correct lift — needle stays steady" and "Bearing down / straining — needle moves, pressure rises". A persistent label reads "Simulation for training. Prototype cue — clinician review required before field use." (FR-SEAT-02)
- **Accordion sections** loaded from `seat.json`. Mark each "Draft — pending clinical review" until approved:
  - **Setup:** what's in the kit; "External use only"; the starting pressure shows as "To be confirmed by clinical partner".
  - **Positioning:** draft text.
  - **Hygiene and cleaning:** use the external washable cover; clean between users following the approved procedure; record that it was cleaned (a checkbox in the visit flow: "Cover cleaned before use").
  - **Inspection:** check the cushion, tubing and dial for damage before use; if damaged, don't use it and use the fallback.
- **"Seat not available" toggle** (FR-SEAT-05): switches to the clinician-approved **verbal/visual fallback**, which shows the picture-card steps plus the "Lift up and in — don't push down" cue illustration. The visit continues normally without the seat, and the record stores `seatUsed: "yes" | "unavailable"`.
- In the visit, the actions are "Continue to picture cards". In `/seat-demo`, they are "Back" and "Open picture cards".

### 6.8 Visit step 6: Picture cards (`/visit/cards`, and library `/cards`)
- A swipeable carousel (with arrow buttons and keyboard support) of illustrated cards from `cards.json`. Each card has a large original illustration (simple, flat, culturally neutral, modest figures; no photos), a short step title, one or two lines of plain-language text, and the red-flag footer (§4.10).
- **Draft steps (pending clinical review):**
  1. Sit or lie comfortably.
  2. Breathe normally; don't hold your breath.
  3. Gently squeeze and lift up and in, as if holding in wind and urine.
  4. Hold briefly, then fully relax. Use the hold time "as advised by the health worker"; do not invent seconds.
  5. Don't push down, squeeze your buttocks or thighs, or hold your breath.
  6. Repeat 8 times, 3 times a day.
- **Print view** (`/cards?print=1` or a "Print cards" button): a print-ready A5/A4 layout using `@media print`, one card per page in the selected language, with high contrast and no UI chrome. The printed cards must use the same wording as the app (the PRD requires printed and app wording to be aligned).
- In the visit: "Continue to plan".

### 6.9 Visit step 7: Issue 12-week plan (`/visit/plan`) (FR-PLAN-01, -02)
- Explains the plan from `plan.json`: **8 contractions, 3 times a day, for 12 weeks**, with the label "Dose subject to clinical sign-off". There is no personalisation of the dose.
- Generates a **non-identifying participant code**, for example `PS-` + 4 characters from an unambiguous alphabet (no 0/O/1/I), such as `PS-7KXQ`. Check it against existing codes in Dexie to avoid collisions. Show it in huge type with the instruction "Write this code on her paper tracker. Do not write her name in the app."
- Plan start date: defaults to today, with an option to edit it to a past date.
- Buttons:
  - "Print paper tracker": a print layout with a 12-week × 7-day grid, 3 tick boxes per day, the code and start date, and the red-flag footer.
  - "Finish visit": saves the visit (outcome `proceed`, `educationCompleted: true`) and creates the participant record.
- The record contains **no free-text fields**, anywhere in the app, so that names cannot be typed in.

### 6.10 Visit complete (`/visit/done`)
- Summary: the outcome; the participant code if one was issued; "Saved on this device"; "Next: check in at the next visit". Buttons: "Start another visit" and "Home".
- The draft is deleted. Saving is idempotent by visit UUID, so a double-tap or refresh never creates duplicates.

### 6.11 12-week plan and tracker (`/plan`) (FR-PLAN-02, -04)
- The top section explains the plan (the same content as §6.9).
- **Choose a participant:** a searchable list of local participant codes (status chips: Active, Completed, Referred, Stopped) plus "Enter code". Filters: All / Active / Completed / Referred.
- **Tracker view for a code:**
  - A 12-week accordion or grid with a week selector; the current week opens by default.
  - Each day shows 3 large tick targets (Morning / Afternoon / Evening), labelled with icons as well as text.
  - Ticking saves immediately to Dexie.
  - Show a week progress bar and an overall "x of 252 sessions".
  - Future days are disabled.
- **Non-punitive copy:** missed days show a neutral empty state, not red. If there have been 2 or more missed days in a row, show the banner "It's okay to miss a day. Pick up again today."
- No account is needed. The participant or the worker can tick days.
- The red-flag reminder is shown on this page.
- Action: "Start check-in for this participant".

### 6.12 Check-in (`/check-in`) (FR-PLAN-03, -05)
**Step 1, choose participant:** the same picker as in `/plan`. Show the participant's start date, current week and tracker adherence so far (self-reported).

**Step 2, review the tracker:**
- If the paper tracker was used, the worker enters "Days practised since last check-in" with a stepper control (0–7 per week, by week). If the app tracker was used, show the summary instead.
- Encouraging copy throughout.

**Step 3, safety re-check (required):**
- The warning-sign checklist component again, with the same explicit "None of these" rule.
- "Since starting, are her symptoms: Better / About the same / Worse / Not sure?" (pills; required).
- **Optional "Anything to note?" multi-select** for pilot safety monitoring: Discomfort during practice / Symptoms worse / Problem with the seat / Other concern. This is a fixed list with no free text.

**Step 4, outcome** (decided by a pure function from `checkin.json`; provisional, pending protocol approval):
- Any new warning sign → **Stop and refer**. Use the referral wording, and set the participant status to `referred`. The tracker becomes read-only and shows "Referred: exercises paused".
- Symptoms "Worse" → **Refer**. Never advise simply continuing.
- Symptoms "About the same" at or after a configurable `noChangeReferralWeek` (the value is unset and pending protocol; while unset, show the referral prompt as a recommendation the worker confirms) → **Refer for review**.
- Otherwise → **Continue the plan**, with encouragement.
- When week 12 has been reached, evaluate the completion rule (§9.3) and set the status to `completed` if it is met.

**Step 5:** save the check-in record (stamped with versions) and show a summary.

### 6.13 Dashboard (`/dashboard`) (FR-DASH-01 to -03)
- **Section A, "Demo data — fictional":** visible only when Demo mode is enabled in Settings and the build flag allows it.
  - A striped `blush` container with a persistent `DEMO DATA` badge on every tile.
  - Four `leaf` KPI tiles with large serif numbers: **48 women screened, 6 referred to PHC, 39 started exercises, 17 completed 12 weeks.**
  - The caption is the approved demo wording (§4.8).
  - These numbers come from a hard-coded `demoData.ts`. They are **never** written to Dexie and **never** combined with real counts.
- **Section B, "Real entries on this device":** four tiles calculated live from Dexie (screened, referred, started, completed) plus **tracker adherence %**.
  - Each tile has an ⓘ button that opens the metric definition and caveat from `metrics.json` (§9.3).
  - When there are zero real records, show a proper **empty state** (line-art illustration, "No real entries yet. Start a visit to record one.") with zeros. Sample data must **never** be shown in its place.
- Optional simple filters for Section B: date range (Last 7 days / 30 days / All time). Counts recalculate when the filter changes.
- Footer note: "Operational counts are not clinical outcomes."
- **Demo mode toggle** (only if the build flag is on): "Show demo data on dashboard", default **off**. The toggle is stored in settings.

### 6.14 Evidence (`/evidence`)
An editorial layout in deck style: eyebrow labels, serif headlines, `leaf` and `blush` blocks. The content comes from `evidence.json`.
- **The problem:**
  - "21.8% of 3,000 women (656) in a hospital-based survey in Lucknow reported urinary incontinence." (Singh U et al., Indian J Urol, 2013, a hospital-based sample, not a national prevalence estimate.)
  - "Only ~20% of 220 affected women in Chandigarh had consulted any health service." (Singh A, Jain V, Kumari S, Indian J Med Sci, 2008.)
- **The missing link:** "Only 49% performed a correct contraction after brief verbal instruction; 25% used a technique that could worsen leakage." (Bump RC et al., Am J Obstet Gynecol, 1991.)
- **Guideline dose:** "8 contractions, 3 times a day, for 12 weeks" (from the plan, referencing NICE NG123, 2019) and the Cochrane review (Dumoulin et al., 2018) supporting pelvic-floor muscle training for stress urinary incontinence. Include the approved evidence wording (§4.7).
- **Limitations:** the Saathi Seat is not validated against physiotherapist assessment and is a training aid only; screening is not diagnosis; the MVP simulates the workflow; outcome improvement is not yet claimed and the pilot is designed to test it.
- **What PelviSaathi is / is not:** the twin cards.
- **Validation plan:** four cards (bench testing; clinical and ethics review; seat vs physiotherapist; pilot outcomes) and the core hypothesis line.
- **References list** (all from the PRD): Singh et al. (Indian Journal of Urology, 2013); Singh et al. (Indian Journal of Medical Sciences, 2008); Mandge and Dehmubed (International Journal of Community Medicine and Public Health); Garg et al. (BMC Urology, 2024); Dumoulin et al. (Cochrane Review, 2018); NICE NG123 (2019); Bump et al. (American Journal of Obstetrics and Gynecology, 1991); Brown et al. (Annals of Internal Medicine, 2006); Avery et al. (Neurourology and Urodynamics, 2004); MoHFW Home Based Newborn Care progress reporting (FY 2023–24).
- Do not add statistics that are not listed here.

### 6.15 Data and privacy (`/data`) (FR-DATA-01 to -03)
- Plain statement: "Data stays on this device. No names, phone numbers or photos are collected. Nothing is sent over the internet."
- **What is stored:** a table listing each Dexie table and its fields in plain language. This is generated from the schema, so it stays accurate.
- **Storage notes:** data is kept in this browser on this device; clearing browser data, uninstalling, or using another browser or device will remove or hide it; there is no backup in this version; anyone using this device and browser can open these records, so end visits when finished.
- Record counts per table.
- **"Erase all data"** (`rust` destructive button):
  1. The first dialog lists exactly what will be erased: all visits, participants, tracker ticks, check-ins, unfinished drafts and settings (language and demo toggle).
  2. A second confirmation step follows: "Yes, erase everything".
  3. On confirmation, delete the Dexie database, clear the `localStorage` keys used by the app, and reset state.
  4. Show the toast "All data on this device has been erased".
  5. Navigate to Home. The dashboard must immediately show zeros and the empty state.
  
  Write a test that verifies every store is empty afterwards. Erasing does not unregister the service worker or the cached app shell, which contain no personal data. Say so in the dialog.

### 6.16 Demo mode, 3 minutes (`/demo`)
- A guided, timed walkthrough for pitch and training audiences, with a visible 3:00 countdown and a progress bar. It steps automatically (with Next/Previous/Pause controls) through: Home → language switch → a simulated visit with a fictional woman "Demo participant" answering the questions → warning-sign check → next step (proceed) → seat simulation → a picture card → plan issue → tracker ticks → a simulated check-in → dashboard demo section → then a second short branch showing a warning sign being ticked and the referral stop.
- **Everything happens in an isolated in-memory sandbox. Nothing is written to Dexie and real counts are never touched.** A persistent `DEMO MODE` ribbon is shown throughout. "Exit demo" returns Home.
- The exact sequence is the product team's call (see §12). Build it from a step array in `demoScript.ts` so it is easy to reorder.

### 6.17 Content status (`/about-content`)
- App version; content version and `reviewStatus` per content file; and per language the **translation completeness %** plus a list of keys that are missing or not reviewed, with safety-critical keys flagged. This makes FR-LANG-04 and auditability visible.

---

## 7. User journeys (must work end to end)

1. **Routine home visit, no warning signs:** Home → choose language → Start a visit → privacy checklist and consent Yes → 3 answers (Q1 Yes) → warning signs "None" → next step "Proceed" → seat demo (or "Seat not available" fallback) → picture cards → plan issued with code PS-XXXX → Finish → the visit is saved; the dashboard real "screened" and "started" counts each increase by 1.
2. **Warning sign present:** … → warning signs: tick "Pelvic pain" → next step "Stop and refer" → referral guidance → Finish → saved. The real "referred" count increases by 1 and "started" does not. Trying to open `/visit/seat` directly redirects to `/visit/refer`.
3. **Consent declined:** Start a visit → consent No → closing screen → nothing is saved and the counts don't change.
4. **Interrupted visit:** answer 2 questions → refresh the browser → Home shows the "Resume unfinished visit" banner → resume with the answers intact → or discard with confirmation.
5. **Follow-up check-in:** Check-in → pick PS-XXXX → review the tracker → safety re-check "None", symptoms "Better" → outcome "Continue" → saved. Repeat with "Worse" → outcome "Refer" and the status becomes Referred.
6. **Tracker use:** Plan → pick a code → tick the sessions for today → progress updates → reload → the ticks persist.
7. **Supervisor:** Dashboard → the real-entries section shows calculated counts with ⓘ definitions → toggle the demo data on → a separate fictional section appears, labelled DEMO DATA.
8. **Erase:** Data & privacy → Erase all data → two-step confirm → everything returns to the empty state.
9. **Language:** switching to ಕನ್ನಡ or हिन्दी at any step translates every visible string, including errors, dialogs, toasts, the referral text and print views. If a string is untranslated, it is visibly marked (§8).
10. **Offline:** load once online → turn on airplane mode → reload → every journey above still works.

---

## 8. Language and localisation (FR-LANG-01 to -04)

- Every user-facing string goes through i18next. That includes labels, errors, empty states, dialogs, toasts, aria-labels, print views and the PWA manifest description. There must be no hard-coded English in components.
- Provide complete `en` strings. Provide `kn` and `hi` translations for **all** keys. Mark every Kannada and Hindi string as machine-drafted and unreviewed, using a parallel `*.meta.json` with `{ key: { reviewed: false, safetyCritical: true|false } }`.
- **Safety-critical keys** are those for consent, privacy, screening questions, warning signs, referral, the seat disclaimer, the "not a diagnosis" text, erase-data text and the demo-data label. Tag them as such.
- **Incomplete or unreviewed translation must be visible, never silent.**
  - If a key is missing in `kn`/`hi`, render the English text inside a dotted-underline span with a small "EN" badge and a tooltip "Translation pending".
  - When `kn` or `hi` is active and contains unreviewed strings, show a slim banner: "Draft translation — not yet reviewed by a clinical translator."
- Add `npm run i18n:check`. It fails (exit 1) if any safety-critical key is missing in a language listed in `RELEASED_LANGUAGES`, and prints a report of missing and unreviewed keys. Show the same data on `/about-content`.
- Set `lang` on `<html>` per language, so screen readers and Indic font selection work correctly.
- Use plain language: short sentences, one instruction per line, and icons next to key actions for users with low literacy.

---

## 9. Data, storage and privacy model

### 9.1 Rules
- **Local only.** IndexedDB (Dexie) on the device. No network transmission of any record. Verify this by checking that the build contains no `fetch`/XHR calls other than the service worker's precache. (FR-DATA-01)
- **No names, phone numbers, photos, addresses, ages, dates of birth or free-text fields** anywhere in the app. (FR-DATA-02)
- Collect only what the visit flow, follow-up and the defined metrics need.

### 9.2 Dexie schema (version 1)
```
settings:      key (pk), value                       // language, demoDashboardEnabled
drafts:        id (pk, uuid), step, data(json), updatedAt
participants:  code (pk, e.g. "PS-7KXQ"), createdAt, planStartDate, status ("active"|"completed"|"referred"|"stopped"), firstVisitId
visits:        id (pk, uuid), type ("initial"), createdAt, completedAt,
               consent (true), answers {q1,q2,q3: "yes"|"no"},
               warningSigns: string[] (ids) , warningNone: boolean,
               outcome ("proceed"|"assess"|"refer"),
               seatUsed ("yes"|"unavailable"|null), coverCleaned (bool|null),
               cardsShown (bool), educationCompleted (bool),
               participantCode (string|null),
               appVersion, contentVersion
trackerTicks:  [participantCode+date+session] (compound pk), participantCode, date (YYYY-MM-DD), session (1|2|3), tickedAt
checkins:      id (pk, uuid), participantCode, createdAt, weekNumber,
               daysPractisedReported (number|null), symptomChange ("better"|"same"|"worse"|"unsure"),
               warningSigns: string[], warningNone: boolean, notes: string[] (fixed enum ids only),
               outcome ("continue"|"refer"|"refer_review"), appVersion, contentVersion
```
- Declined-consent visits are not stored.
- Write each visit and its participant creation in a single Dexie transaction. Use `put` keyed by UUID so retries are idempotent. (Reliability: refresh or interruption must not corrupt or duplicate records.)

### 9.3 Metric definitions (put these in `metrics.json` and show them in the ⓘ popovers; provisional, pending pilot-owner approval)
| Metric | Calculation | Caveat shown |
|---|---|---|
| Women screened | Count of saved `visits` with type `initial` (consent given, all 3 answered, warning-sign step completed) | Repeat visits: counted only as initial visits; check-ins are not counted. Pending decision. |
| Referred to PHC | Count of distinct participants or visits where the outcome is `refer` (initial visits with `refer` + participants whose check-in outcome is `refer`/`refer_review`) | "Referral is not a confirmed diagnosis." |
| Started exercises | Count of initial visits with outcome `proceed` and `educationCompleted = true` | Participants with warning signs who were referred are never counted. |
| Completed 12 weeks | Count of participants whose plan has reached day 84 **and** whose tracker adherence is ≥ `completionThreshold` from `plan.json` (provisional default `0.8`, clearly labelled as provisional) | "Minimum completion threshold to be defined by the pilot owner." |
| Tracker adherence | Ticked sessions ÷ expected sessions (3 per elapsed day since plan start, up to 84 days), across active and completed participants | "Self-reported." |

---

## 10. Non-functional requirements

- **Offline:** the visit, education, tracker and check-in flows work offline after first load. Show the offline status in the header.
- **Performance:** primary screens are interactive quickly on entry-level Android. Lazy-load routes, compress illustrations as SVG, and keep the initial JS small. Suggested target: Lighthouse mobile Performance ≥ 85, Accessibility ≥ 95, PWA installable.
- **Accessibility:** WCAG 2.1 AA contrast; touch targets ≥48px; visible focus; full keyboard navigation; semantic headings; `aria-live` announcements for step changes and validation errors; form controls with labels; state never conveyed by colour alone; support for text zoom up to 200% without horizontal scroll.
- **Responsiveness:** test at 360, 412, 768, 1024 and 1440 widths. Workflow screens stay single-column and centred on large screens. The dashboard shows a 2-column grid on mobile and 4 columns on desktop.
- **Security:** no third-party scripts or trackers; minimal dependencies; Content-Security-Policy meta restricting `connect-src` to `'self'`; no data in URLs (participant codes are passed in router state, not query strings).
- **Maintainability:** clinical content lives in `src/content/*.json`, not in components. Pure decision functions live in `src/logic/` with tests.
- **Auditability:** every visit and check-in record stores `appVersion` and `contentVersion`.
- **Portability:** the print views (cards and paper tracker) produce clean output on their own, so the programme works without the app.

---

## 11. Acceptance criteria (the build is done when all of these pass)

**Language**
- [ ] The EN/ಕನ್ನಡ/हिन्दी switcher is in the header on every screen and on Home; the active language is visibly selected; switching mid-visit keeps all answers. (FR-LANG-01)
- [ ] With `kn` or `hi` active, no English text appears unmarked. Every missing string shows the "EN · Translation pending" marker. The unreviewed-translation banner shows. `npm run i18n:check` reports safety-critical gaps. (FR-LANG-02, -04)

**Visit and screening**
- [ ] "Start a visit" opens the privacy and consent step, which comes before any screening question. (FR-VIS-01, -03)
- [ ] Declining consent saves nothing.
- [ ] Continue stays disabled until all 3 questions are answered, and unanswered questions are flagged, never treated as No. (FR-VIS-02)
- [ ] The warning-sign step requires either ticked signs or an explicit "None of these". (FR-VIS-04)
- [ ] Any warning sign leads only to the referral screen. Seat, cards and plan are unreachable for that visit, including by URL. (FR-VIS-04)
- [ ] The next-step screen shows exactly one of Proceed / Seek assessment / Stop and refer, generated from `routing.json`. (FR-VIS-05)
- [ ] No screen shows a diagnosis, severity or score. (FR-VIS-06)
- [ ] Back navigation and page refresh keep the answers; the resume and discard draft options work. (FR-VIS-07)

**Seat and education**
- [ ] The seat demo shows interactive steady vs jump needle states, labelled as a prototype training cue. (FR-SEAT-01, -02)
- [ ] Setup, positioning, cleaning and inspection sections exist and are loaded from content. (FR-SEAT-03)
- [ ] No copy anywhere uses "measure strength", "accuracy" or "diagnose" about the seat. (FR-SEAT-04)
- [ ] The "Seat not available" fallback lets the visit complete. (FR-SEAT-05)
- [ ] The picture cards carousel and the print view work in all 3 languages.

**Plan and check-in**
- [ ] The plan shows 8 × 3 daily × 12 weeks with the "subject to clinical sign-off" label, and no personalisation. (FR-PLAN-01)
- [ ] The tracker ticks persist without an account; the paper tracker prints. (FR-PLAN-02)
- [ ] The check-in records the approved fields; new warning signs or worsening lead to referral, never to "continue". (FR-PLAN-03, -05)
- [ ] Missed-day copy is encouraging, with no red or shaming states. (FR-PLAN-04)

**Dashboard and data**
- [ ] Real counts follow the `metrics.json` definitions, each with an ⓘ definition. (FR-DASH-01)
- [ ] Demo figures (48/6/39/17) appear only in a separate section labelled DEMO DATA, when enabled, and are never merged with real counts. (FR-DASH-02)
- [ ] Zero real entries show an empty state, never sample data. (FR-DASH-03)
- [ ] No network requests are made with records, and there is no Supabase, auth or analytics. (FR-DATA-01)
- [ ] No name, phone, photo or free-text field exists. (FR-DATA-02)
- [ ] Erase all data uses a two-step confirmation, empties every Dexie table and the app's localStorage keys, and the dashboard shows zeros immediately. (FR-DATA-03)
- [ ] `/data` documents what is stored, browser-clearing behaviour and shared-device risk. (Supports FR-DATA-04.)

**Platform**
- [ ] The app installs as a PWA, all 10 journeys in §7 work offline after first load, and the fonts are self-hosted.
- [ ] Demo mode runs ~3 minutes in an isolated sandbox with nothing persisted; `VITE_ENABLE_DEMO_MODE=false` removes it and the demo dashboard section.
- [ ] Every draft clinical content file shows the "Draft — pending clinical review" banner or chip; `/about-content` lists versions, review status and translation completeness.
- [ ] The UI matches §2: cream background, leaf/blush blocks, coral EB Garamond headings, DM Sans body, original blob, line-art and blossom SVGs, numbered coral step circles, AA contrast, and responsive layouts from 360px to 1440px.
- [ ] The Vitest suite passes for the routing, check-in escalation, metrics, unanswered-handling, erase and i18n-check logic.

---

## 12. Explicitly out of scope (do not build)
- Cloud sync, any backend, FastAPI/PostgreSQL, Supabase, user accounts or login, or a cloud patient-record platform.
- Automated diagnosis, AI-generated treatment plans, personalised dosing, or severity scoring.
- Any claim of validated seat accuracy or of measuring muscle strength.
- The digital Saathi Seat v2 (ESP32 sensor / Web Serial / Bluetooth logging), pilot analytics (ICIQ-UI, bladder diary, Cohen's kappa), and analytics export. These are future items. Do not stub them in the UI.
- Third-party analytics or trackers.

## 13. Open decisions — implemented as provisional, config-driven defaults (do not hard-code; keep them editable in `src/content/`)
The PRD leaves these for the product and clinical team. Build the mechanism and label each default as provisional:
1. The complete warning-sign list and the referral urgency per sign. Current list: bulge/lump, pelvic pain, blood in urine; urgency unset.
2. The next-step routing table (the provisional table in §6.5).
3. The check-in fields and the "no change" referral timing (`noChangeReferralWeek`, unset).
4. The completion threshold for "Completed 12 weeks" (provisional 0.8) and whether repeat visits count as screened.
5. The final wording of the seat setup, positioning, starting pressure, cleaning and inspection steps, and of the picture-card steps.
6. Approval of the Kannada and Hindi clinical translations (all currently marked unreviewed).
7. The exact Demo mode sequence (it is editable in `demoScript.ts`).
8. Shared-device access and session-ending policy beyond "End visit". No PIN or lock is built, because the PRD has not decided on one.
9. Data retention period and backup policy (none is implemented, and `/data` says so).