<div align="center">

# PelviSaathi

### Bringing pelvic health support closer to every woman.

*An affordable, community-led pelvic-floor exercise support system for ASHA home visits.*

<img width="900" height="600" alt="PelviSaathi banner" src="https://github.com/user-attachments/assets/da8aa514-2ea7-4f0b-b2eb-7b84978b8bc6" />


[![Live Demo](https://img.shields.io/badge/demo-live-80C060?style=for-the-badge&logo=vercel&logoColor=white)](https://pelvi-saathi.vercel.app/)
![Status](https://img.shields.io/badge/status-MVP-E06070?style=for-the-badge)
![Stage](https://img.shields.io/badge/clinical%20validation-pending-F0A0A0?style=for-the-badge)

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white)
![i18next](https://img.shields.io/badge/i18next-26A69A?style=flat-square&logo=i18next&logoColor=white)
![Workbox](https://img.shields.io/badge/Workbox-planned-FF6F00?style=flat-square&logo=google&logoColor=white)
![ESP32](https://img.shields.io/badge/ESP32-future-E7352C?style=flat-square&logo=espressif&logoColor=white)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20ಕನ್ನಡ%20%7C%20हिन्दी-80C060?style=flat-square)

**Team TrueNorth** · Komal · Niharika · Abhijna · *STEM2CONNECT AI Hackathon*

</div>

---

## 📑 Table of Contents
1. [Overview](#-overview)
2. [Problem Statement](#-problem-statement)
3. [Goals & Non-Goals](#-goals--non-goals)
4. [Target Users & Personas](#-target-users--personas)
5. [Solution: The PelviSaathi Kit](#-solution-the-pelvisaathi-kit)
6. [User Journey](#-user-journey)
7. [Functional Requirements](#-functional-requirements)
8. [Non-Functional Requirements](#-non-functional-requirements)
9. [System Architecture](#-system-architecture)
10. [Data Model](#-data-model)
11. [Tech Stack](#-tech-stack)
12. [Safety & Responsible Innovation](#-safety--responsible-innovation)
13. [Success Metrics](#-success-metrics)
14. [Validation Plan & Roadmap](#-validation-plan--roadmap)
15. [Cost & Business Model](#-cost--business-model)
16. [Risks & Mitigations](#-risks--mitigations)
17. [Getting Started](#-getting-started)
18. [References](#-references)

---

## Overview

**PelviSaathi** gives women correct, guided pelvic-floor exercise support at home, through the ASHA (Accredited Social Health Activist) visits that already happen. It has three parts:

| Component | Description |
|---|---|
| 🪑 **Saathi Seat** | A soft air cushion with an analog pressure dial that gives a visual technique cue. |
| 🃏 **Picture cards** | Illustrated, low-literacy exercise steps in Kannada, Hindi and English. |
| 📅 **12-week tracker** | A tick-box calendar for 8 contractions, 3 times a day (subject to clinical review). |
| 📱 **ASHA web app** | A multilingual web app that guides each visit: screen, show, practise, check in and refer. |

> ✅ No insertion · 🔋 No battery · 📵 No smartphone required for the woman

---

## Problem Statement

A common women's health concern often goes unspoken.

- 📊 **21.8%** of 3,000 women in a hospital-based survey in Lucknow reported urinary incontinence *(Singh U et al., 2013; not a national estimate).*
- 🏥 Only **~20%** of 220 affected women in Chandigarh had consulted any health service *(Singh A et al., 2008).*
- 🎯 Only **49%** performed a correct contraction after brief verbal instruction, and **25%** used a technique that could worsen leakage *(Bump RC et al., 1991).*

| Barrier | Impact |
|---|---|
| 😔 Confidence | Leakage affects daily routine, outings and quality of life |
| 🤐 Silence | Embarrassment and low awareness delay help-seeking |
| 🔄 Normalised | Often seen as "normal" after childbirth or with age |
| 🚪 Access | Appropriate guidance is not always easy to reach |

**The core gap:** knowing about the exercise is not the same as doing it correctly. Instruction is brief, technique gets no feedback, and practice isn't followed up.

---

## Goals & Non-Goals

### Goals
- 🎓 Improve **instruction quality** through a standardised ASHA delivery script.
- 👁️ Improve **technique awareness** with a visible, analog feedback cue.
- 🔁 Improve **continuity** of the 12-week routine with tracking and check-ins.
- 🚨 Ensure **safe referral** whenever warning signs appear.
- 🌐 Support **low-literacy, multilingual** use.

### Non-Goals
- ❌ Diagnosing any condition
- ❌ Measuring muscle strength
- ❌ Treating or curing incontinence
- ❌ Replacing physiotherapists or clinicians

---

## Target Users & Personas

| Persona | Role | Needs |
|---|---|---|
| 👩‍⚕️ **ASHA worker** | Primary app user; runs home visits | A simple guided script, language switching, quick tracking |
| 🤱 **Postnatal mother** | End beneficiary | Clear, private, judgement-free guidance in her own language |
| 🧑‍💼 **Supervisor (ANM / PHC)** | Oversees ASHAs | Visibility of visits, adherence and referrals |
| 🏛️ **Institutional buyer** | NHM, CSR, hospitals | A low-cost kit that can be rolled out at scale |

---

## Solution: The PelviSaathi Kit

### How the Saathi Seat works

```mermaid
flowchart LR
    W([Woman sits on the Saathi Seat]) --> A{Action}
    A -->|Correct lift ↑| S[Needle stays steady]
    A -->|Bearing down / straining ↓| M[Needle moves: pressure rises]
    S --> G([Positive cue: keep going])
    M --> C([Corrective cue: ASHA re-demonstrates])
```

**Build:** BP-cuff bladder + aneroid pressure gauge + silicone tubing. External use only.

> This is a training-aid concept. The feedback mechanism has not yet been checked against physiotherapist assessment.

---

## User Journey

```mermaid
flowchart LR
    A[1 · Screen<br/>3 yes/no questions<br/>+ warning-sign check] --> B{Warning signs?}
    B -->|Yes| R[5 · Refer<br/>Approved referral pathway]
    B -->|No| C[2 · Show<br/>Seat + picture cards]
    C --> D[3 · Practise<br/>8 contractions × 3/day]
    D --> E[4 · Check in<br/>Review tracker + technique]
    E -->|Progress| D
    E -->|Bulge / pain / bleeding / no progress| R
```

```mermaid
sequenceDiagram
    autonumber
    participant ASHA as 👩‍⚕️ ASHA (App)
    participant W as 🤱 Woman
    participant Seat as 🪑 Saathi Seat
    participant PHC as 🏥 PHC / Referral
    ASHA->>W: Choose language (EN / KN / HI)
    ASHA->>W: Three-question screening + warning signs
    alt Warning sign present
        ASHA->>PHC: Refer via approved pathway
    else No warning signs
        ASHA->>Seat: Demonstrate correct lift
        W->>Seat: Practise contraction
        Seat-->>W: Needle cue (steady / moving)
        ASHA->>W: Hand over picture cards + 12-week tracker
        Note over W: 8 contractions, 3×/day
        ASHA->>W: Follow-up check-in
    end
```

---

## Functional Requirements

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-01 | Switch between English, Kannada and Hindi on every screen | P0 | ✅ Built |
| FR-02 | Guided three-question screening | P0 | ✅ Built |
| FR-03 | Warning-sign checklist that triggers a referral prompt | P0 | ✅ Built |
| FR-04 | Seat Demo: practise showing the seat and its cue | P0 | ✅ Built |
| FR-05 | 12-week plan tracker to tick off sessions | P0 | ✅ Built |
| FR-06 | Check-in flow to follow up with a woman on her plan | P0 | ✅ Built |
| FR-07 | 3-minute Demo Mode with fictional data | P1 | ✅ Built |
| FR-08 | Dashboard that keeps fictional demo stats separate from real on-device entries | P1 | ✅ Built |
| FR-09 | Evidence page with references and limitations | P1 | ✅ Built |
| FR-10 | Works offline, syncs when back online | P0 | 🟡 Proposed |
| FR-11 | Supervisor view of visits and referrals | P1 | 🟡 Proposed |
| FR-12 | Digital seat over BLE (ESP32 + pressure sensor) | P2 | 🔵 Future |

---

## Non-Functional Requirements

| Category | Requirement |
|---|---|
| 📶 **Offline-first** | Core flows work without a network connection |
| 📱 **Low-end devices** | Usable on budget Android phones and small screens |
| 🔤 **Low literacy** | Icon-led, picture-first layouts with short text |
| 🔐 **Privacy** | Minimal personal data, stored on the device; demo data kept separate from real data |
| ♿ **Accessibility** | Large tap targets, high contrast, WCAG 2.1 AA as the target |
| 🌐 **Localisation** | All strings in i18next resource files; no hard-coded text |
| ⚡ **Performance** | First load under 3 s on 3G; installable as an app (PWA) |

---

## System Architecture

```mermaid
flowchart TB
    subgraph Device["📱 ASHA Device (PWA)"]
        UI[React UI<br/>Visit · Seat Demo · Plan · Check-in · Demo]
        I18N[i18next<br/>EN · KN · HI]
        SW[Service Worker<br/>Workbox]
        DB[(IndexedDB<br/>Local records)]
        UI --> I18N
        UI <--> DB
        SW --> UI
    end

    subgraph Physical["🧰 Physical Kit (Analog)"]
        SEAT[Saathi Seat<br/>Air cushion + dial]
        CARDS[Picture Cards]
        TRACK[12-week Paper Tracker]
    end

    subgraph Future["🔮 Future Components"]
        ESP[ESP32 + Pressure Sensor]
        SYNC[Sync API]
        ANALYTICS[Pilot Analytics<br/>Python + pandas]
        SUP[Supervisor Dashboard]
    end

    HOST[[☁️ Vercel Hosting<br/>Static assets]] --> SW
    ESP -. BLE .-> UI
    DB -. background sync .-> SYNC
    SYNC --> ANALYTICS
    SYNC --> SUP
    UI -. guides use of .-> SEAT
    UI -. references .-> CARDS
    UI -. mirrors .-> TRACK
```

### Layered view

```text
┌────────────────────────────────────────────────────────┐
│  Presentation   React components · picture-first UI    │
├────────────────────────────────────────────────────────┤
│  Localisation   i18next (English · ಕನ್ನಡ · हिन्दी)        │
├────────────────────────────────────────────────────────┤
│  Domain logic   Screening · Warning signs · Plan rules │
├────────────────────────────────────────────────────────┤
│  Persistence    IndexedDB (on device) · demo data apart │
├────────────────────────────────────────────────────────┤
│  Offline        Workbox service worker (planned)       │
├────────────────────────────────────────────────────────┤
│  Hardware       Analog seat today · ESP32 seat (future)│
└────────────────────────────────────────────────────────┘
```

---

## Data Model

```mermaid
erDiagram
    ASHA ||--o{ WOMAN : supports
    WOMAN ||--o{ VISIT : receives
    WOMAN ||--|| PLAN : follows
    PLAN ||--o{ SESSION : contains
    VISIT ||--o| SCREENING : includes
    SCREENING ||--o| REFERRAL : may_trigger
    VISIT ||--o{ CHECKIN : includes

    ASHA { string id string name string language }
    WOMAN { string id string alias string preferredLanguage boolean isDemo }
    VISIT { string id date visitDate string type }
    SCREENING { string id boolean q1 boolean q2 boolean q3 boolean warningSign }
    REFERRAL { string id string reason date referredOn }
    PLAN { string id date startDate int weeks }
    SESSION { string id date day int slot boolean done }
    CHECKIN { string id date date string techniqueNote }
```

---

## Tech Stack

| Layer | Technology | Status |
|---|---|---|
| ⚛️ Frontend | React + Vite (PWA) | ✅ |
| 🌐 i18n | i18next | ✅ |
| 📴 Offline | Workbox + IndexedDB | 🟡 Planned |
| 🎨 Print design | Figma (picture cards) | ✅ |
| 🧊 Seat casing | Fusion 360 + 3D printing | 🟡 Prototype |
| 🔌 Future seat | ESP32 + pressure sensor | 🔵 Future |
| 📈 Pilot data | Python + pandas | 🔵 Future |
| ☁️ Hosting | Vercel | ✅ |

---

## Safety & Responsible Innovation

| ✅ PelviSaathi **is** | ❌ PelviSaathi **is not** |
|---|---|
| A training aid for pelvic-floor exercise | A diagnostic device |
| A delivery script for ASHA visits | A measure of muscle strength |
| Multilingual, low-literacy support | A treatment or cure for incontinence |
| A referral prompt for warning signs | Clinically validated (yet) |

> **Safety first:** women with warning signs (bulge, pain, bleeding, no progress) are referred. They are never sent straight into exercise.

---

## Success Metrics

| Metric | Definition | How it's measured |
|---|---|---|
| 🎯 Technique accuracy | Share of women doing a correct contraction | Seat cue checked against physio assessment |
| 🔁 Adherence | Share of planned sessions completed over 12 weeks | Tracker + check-ins |
| 🚨 Referral rate | Share of screened women correctly referred | Screening logs |
| 🙂 Usability | ASHA ease of use | SUS score + interviews |
| 💬 Symptoms | Change in symptoms | Validated symptom questionnaires (pilot) |

*Targets will be set with clinical partners before the pilot.*

---

## Validation Plan & Roadmap

```mermaid
timeline
    title PelviSaathi roadmap (all phases are future plans)
    Phase 1 : Refine prototype : Bench testing
    Phase 2 : Clinical guidance : Ethics approval
    Phase 3 : Seat vs physiotherapist agreement
    Phase 4 : Pilot ~25 ASHAs : ~200 mothers : 1 PHC
    Phase 5 : Evaluate usability, adherence, referrals
    Phase 6 : Explore district integration
```

**Core hypothesis:** Saathi Seat readings agree with a physiotherapist's assessment of a correct contraction.

| Stage | Focus |
|---|---|
| Bench testing | Pressure response, repeatability, durability, hygiene |
| Clinical & ethics review | Expert review of the routine and screening; formal ethics approval |
| Seat vs physiotherapist | Agreement between seat cues and physio assessment |
| Pilot outcomes | Usability, technique, adherence, referral patterns, symptom measures |

---

## Cost & Business Model

| Item | Estimated cost |
|---|---|
| Prototype kit (current build) | ~₹1,000 |
| Proposed seat at scale | ₹250–350 |
| Printed cards per woman | ~₹20 |

*All figures are team estimates, not manufacturing quotes.*

```mermaid
flowchart LR
    NHM[🏛️ NHM / State Health] --> PROC[Programme procurement]
    CSR[🤝 CSR & NGOs] --> PROC
    HOSP[🏥 Hospitals & Maternity Centres] --> PROC
    PROC --> KIT[🧰 Shared kits]
    KIT --> ASHA[👩‍⚕️ ASHAs rotate seats]
    ASHA --> W[🤱 Women: free at point of care]
```

**Scale path:** one PHC, then a district, then a state. It rides on the existing ASHA network.

---

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Seat cue doesn't match correct technique | Physio agreement study before any field pilot |
| Hygiene of shared seats | Wipeable covers and a cleaning protocol, tested on the bench |
| A woman is exercised when she should be referred | Required warning-sign screening that blocks exercise |
| Low device connectivity | Offline-first PWA with local storage |
| Stigma and privacy concerns | A private home setting, a trusted ASHA, minimal data |
| Demo data mixed with real data | Demo data flagged and stored separately |

---

## Getting Started

```bash
# Clone
git clone https://github.com/NiharikaN-CB/pelvi-saathi.git
cd pelvi-saathi

# Install
npm install

# Run locally
npm run dev

# Production build
npm run build && npm run preview
```

### Project structure (suggested)

```text
pelvi-saathi/
├── public/              # icons, manifest, static assets
├── src/
│   ├── components/      # shared UI
│   ├── pages/           # Home, Visit, SeatDemo, Plan, CheckIn, Demo
│   ├── locales/         # en / kn / hi JSON resources
│   ├── lib/             # screening rules, plan logic, storage
│   └── main.tsx
└── README.md
```

🔗 **Live demo:** https://pelvi-saathi.vercel.app/

---

## 📚 References

1. Singh U, et al. *Prevalence and risk factors of urinary incontinence in Indian women: a hospital-based survey.* Indian J Urol, 2013.
2. Singh A, Jain V, Kumari S. *Urinary incontinence among women in Chandigarh.* Indian J Med Sci, 2008.
3. Bump RC, et al. *Assessment of Kegel pelvic muscle exercise performance after brief verbal instruction.* Am J Obstet Gynecol, 1991.

---

<div align="center">

### The exercise already works. We help women do it right, through someone they already trust.

**Our ask:** mentorship · clinical partners · pilot support

Made with 🌸 by **Team TrueNorth**

</div>
