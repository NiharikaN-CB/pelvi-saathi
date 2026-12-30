import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";

import { renderApp } from "./renderApp";
import { PelviSaathiDB, __setDbForTests, countRecords, TABLE_NAMES } from "@/db";
import i18n, { setLanguage } from "@/i18n";
import { uuid } from "@/lib/ids";
import { APP_VERSION } from "@/lib/version";
import { CONTENT_VERSION, contentFileNames } from "@/content";
import { DEMO_SCRIPT, DEMO_TOTAL_SECONDS, demoPosition } from "@/content/demoScript";
import en from "@/locales/en.json";
import kn from "@/locales/kn.json";

let testDb: PelviSaathiDB;

beforeEach(async () => {
  testDb = new PelviSaathiDB(`test-${uuid()}`);
  await testDb.open();
  __setDbForTests(testDb);
});

afterEach(async () => {
  toast.dismiss();
  cleanup();
  await act(() => setLanguage("en"));
  window.localStorage.clear();
  await testDb.delete();
  __setDbForTests(null);
  vi.unstubAllEnvs();
});

const click = async (el: HTMLElement) => {
  await act(async () => {
    fireEvent.click(el);
  });
};

describe("evidence page (SPEC §6.14)", () => {
  it("shows only the listed figures, the approved wording, limitations, validation plan and all references", async () => {
    await renderApp("/evidence");
    await screen.findByRole("heading", { level: 1, name: en.pages.evidence });
    const main = document.querySelector("#main")!;
    const text = main.textContent ?? "";
    expect(text).toContain(
      "21.8% of 3,000 women (656) in a hospital-based survey in Lucknow reported urinary incontinence.",
    );
    expect(text).toContain(
      "Only ~20% of 220 affected women in Chandigarh had consulted any health service.",
    );
    expect(text).toContain(
      "Only 49% performed a correct contraction after brief verbal instruction; 25% used a technique that could worsen leakage.",
    );
    expect(text).toContain(en.content.evidence.problem.lucknow.note);
    expect(text).toContain("8 contractions, 3 times a day, for 12 weeks");
    expect(screen.getAllByText(en.content.evidence.statement).length).toBeGreaterThan(0);
    for (const k of Object.values(en.content.evidence.limitations).slice(2))
      expect(text).toContain(k);
    for (const c of ["bench", "review", "comparison", "pilot"] as const) {
      expect(screen.getByText(en.content.evidence.validation[c].title)).toBeInTheDocument();
    }
    expect(text).toContain(en.content.evidence.validation.hypothesis);
    expect(screen.getByText(en.content.evidence.positioning.isNot.diagnostic)).toBeInTheDocument();
    expect(main.querySelectorAll("[id^=ref-]")).toHaveLength(10);

    // No statistics beyond those listed in SPEC §6.14.
    const percents = new Set(text.match(/\d+(\.\d+)?%/g));
    expect([...percents].sort()).toEqual(["20%", "21.8%", "25%", "49%"]);
  });
});

describe("content status (SPEC §6.17, FR-LANG-04)", () => {
  it("lists versions, review status per file, and translation completeness per language", async () => {
    await renderApp("/about-content");
    expect(await screen.findByTestId("app-version")).toHaveTextContent(APP_VERSION);
    expect(screen.getByTestId("content-version")).toHaveTextContent(CONTENT_VERSION);
    for (const name of contentFileNames) {
      const row = screen.getByTestId(`file-${name}`);
      expect(row).toHaveTextContent(`${name}.json`);
      expect(row).toHaveTextContent(en.aboutContent.draft);
    }
    for (const lng of ["en", "kn", "hi"]) {
      expect(await screen.findByTestId(`complete-${lng}`)).toHaveTextContent("100% translated");
    }
    expect(screen.getByTestId("release-gate")).toHaveTextContent(en.aboutContent.gateOk);
    const knCard = screen.getByTestId("lang-kn");
    await click(within(knCard).getByText(/^Not reviewed \(/));
    expect(within(knCard).getAllByText(en.aboutContent.safetyCritical).length).toBeGreaterThan(0);
    expect(within(knCard).getByText("content.screening.q1")).toBeInTheDocument();
  });
});

describe("demo mode (SPEC §6.16)", () => {
  it("the script is about 3 minutes and positions map elapsed time to steps", () => {
    expect(DEMO_TOTAL_SECONDS).toBe(180);
    expect(DEMO_SCRIPT.map((s) => s.id)).toEqual([
      "home",
      "language",
      "consent",
      "questions",
      "warning",
      "nextStep",
      "seat",
      "card",
      "plan",
      "tracker",
      "checkin",
      "dashboard",
      "referral",
    ]);
    expect(demoPosition(0)).toEqual({ index: 0, within: 0, finished: false });
    expect(demoPosition(11).index).toBe(1);
    expect(demoPosition(180).finished).toBe(true);
  });

  it("runs every step in an isolated sandbox: nothing is written to Dexie or localStorage", async () => {
    window.localStorage.clear();
    const router = await renderApp("/demo");
    expect(await screen.findByTestId("demo-ribbon")).toHaveTextContent(en.content.demo.ribbon);
    await click(screen.getByRole("button", { name: en.demoMode.start }));
    expect(screen.getByTestId("demo-remaining")).toHaveTextContent("3:00 left");
    expect(screen.getByTestId("demo-caption")).toHaveTextContent(en.demoMode.steps.home);

    // Pause stops the clock.
    await click(screen.getByRole("button", { name: en.demoMode.pause }));
    expect(screen.getByRole("button", { name: en.demoMode.play })).toBeInTheDocument();

    for (let i = 0; i < DEMO_SCRIPT.length; i++) {
      const step = DEMO_SCRIPT[i]!;
      expect(screen.getByTestId(`demo-scene-${step.id}`)).toBeInTheDocument();
      expect(screen.getByTestId("demo-step")).toHaveTextContent(
        `Step ${i + 1} of ${DEMO_SCRIPT.length}`,
      );
      if (step.id === "nextStep")
        expect(screen.getByTestId("demo-outcome")).toHaveAttribute("data-outcome", "proceed");
      if (step.id === "checkin")
        expect(screen.getByTestId("demo-checkin")).toHaveAttribute("data-outcome", "continue");
      if (step.id === "referral") {
        expect(screen.getByTestId("demo-referral")).toHaveAttribute("data-outcome", "refer");
        expect(screen.getByTestId("demo-referral")).toHaveTextContent(
          en.content.warningSigns.referral,
        );
      }
      if (step.id === "dashboard")
        expect(screen.getAllByText(en.content.demo.badge)).toHaveLength(4);
      expect(screen.getByTestId("demo-ribbon")).toBeInTheDocument();
      await click(screen.getByRole("button", { name: en.demoMode.next }));
    }
    expect(await screen.findByText(en.demoMode.finished)).toBeInTheDocument();

    const counts = await countRecords();
    for (const t of TABLE_NAMES) expect(counts[t], t).toBe(0);
    expect(window.localStorage.length).toBe(0);
    expect(i18n.language).toBe("en");

    await click(screen.getAllByRole("button", { name: en.demoMode.exit })[0]!);
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });
});

describe("VITE_ENABLE_DEMO_MODE=false", () => {
  it("removes the demo route, its entry points and the demo dashboard section", async () => {
    vi.stubEnv("VITE_ENABLE_DEMO_MODE", "false");
    vi.resetModules();
    const { renderApp: render } = await import("./renderApp");
    const { __setDbForTests: setDb } = await import("@/db");
    setDb(testDb);

    await render("/");
    await screen.findByRole("link", { name: en.home.startVisit });
    expect(screen.queryByText(en.home.tiles.demo.title)).toBeNull();
    expect(screen.queryByRole("link", { name: en.nav.demo })).toBeNull();
    cleanup();

    await render("/demo");
    expect(await screen.findByRole("heading", { name: en.notFound.title })).toBeInTheDocument();
    expect(screen.queryByTestId("demo-ribbon")).toBeNull();
    cleanup();

    await render("/dashboard");
    await screen.findByTestId("real-section");
    expect(screen.queryByRole("switch", { name: en.dashboard.demoToggle })).toBeNull();
    expect(screen.queryByTestId("demo-section")).toBeNull();
    setDb(null);
  });
});

describe("404", () => {
  it("is friendly, translated and links back Home", async () => {
    await act(() => setLanguage("kn"));
    await renderApp("/nowhere");
    expect(await screen.findByRole("heading", { name: kn.notFound.title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: kn.notFound.home })).toHaveAttribute("href", "/");
  });
});
