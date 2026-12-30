import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";

import { renderApp } from "./renderApp";
import {
  PelviSaathiDB,
  __setDbForTests,
  countRecords,
  db,
  eraseAllData,
  saveInitialVisit,
  TABLE_NAMES,
} from "@/db";
import { setLanguage } from "@/i18n";
import { uuid } from "@/lib/ids";
import en from "@/locales/en.json";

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
});

const click = async (el: HTMLElement) => {
  await act(async () => {
    fireEvent.click(el);
  });
};

const value = (id: string) => screen.getByTestId(`real-${id}-value`);

async function saveVisit(outcome: "proceed" | "refer") {
  const id = uuid();
  const code =
    outcome === "proceed"
      ? `PS-${id
          .slice(0, 4)
          .toUpperCase()
          .replace(/[01IO]/g, "Z")}`
      : null;
  await saveInitialVisit({
    visit: {
      id,
      type: "initial",
      createdAt: Date.now(),
      completedAt: Date.now(),
      consent: true,
      answers: { q1: "yes", q2: "no", q3: "no" },
      warningSigns: outcome === "refer" ? ["pain"] : [],
      warningNone: outcome === "proceed",
      outcome,
      seatUsed: outcome === "proceed" ? "yes" : null,
      coverCleaned: null,
      cardsShown: outcome === "proceed",
      educationCompleted: outcome === "proceed",
      participantCode: code,
    },
    ...(code
      ? {
          participant: {
            code,
            createdAt: Date.now(),
            planStartDate: "2026-11-20",
            status: "active" as const,
            firstVisitId: id,
          },
        }
      : {}),
  });
}

describe("dashboard (FR-DASH-01 to -03)", () => {
  it("zero real entries show the empty state with zeros, never sample data; demo is off by default", async () => {
    await renderApp("/dashboard");
    expect(await screen.findByTestId("empty-state")).toHaveTextContent(en.dashboard.empty);
    for (const id of ["screened", "referred", "started", "completed"])
      expect(value(id)).toHaveTextContent("0");
    expect(value("adherence")).toHaveTextContent("0%");
    expect(screen.queryByTestId("demo-section")).toBeNull();
    for (const n of ["48", "39", "17"]) expect(screen.queryByText(n)).toBeNull();
    // The toggle appears once the setting has loaded from IndexedDB.
    expect(await screen.findByRole("switch", { name: en.dashboard.demoToggle })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    expect(screen.getByText(en.dashboard.footer)).toBeInTheDocument();
  });

  it("journey 7: demo figures appear only in a separate DEMO DATA section and never merge with real counts", async () => {
    await saveVisit("proceed");
    await renderApp("/dashboard");
    await waitFor(() => expect(value("screened")).toHaveTextContent("1"));
    const before = await countRecords();

    await click(await screen.findByRole("switch", { name: en.dashboard.demoToggle }));
    const demo = await screen.findByTestId("demo-section");
    expect(within(demo).getByText(en.content.demo.caption)).toBeInTheDocument();
    const tiles = { screened: "48", referred: "6", started: "39", completed: "17" };
    for (const [id, n] of Object.entries(tiles)) {
      const tile = within(demo).getByTestId(`demo-${id}`);
      expect(tile).toHaveTextContent(n);
      expect(within(tile).getByText(en.content.demo.badge)).toBeInTheDocument();
    }

    // Real section unchanged and separate.
    const real = screen.getByTestId("real-section");
    expect(within(real).queryByText(en.content.demo.badge)).toBeNull();
    expect(value("screened")).toHaveTextContent("1");
    expect(value("started")).toHaveTextContent("1");

    // Demo figures are never written to Dexie: only the setting changed.
    const after = await countRecords();
    for (const t of TABLE_NAMES.filter((t) => t !== "settings"))
      expect(after[t], t).toBe(before[t]);
    expect(await db().settings.get("demoDashboardEnabled")).toEqual({
      key: "demoDashboardEnabled",
      value: true,
    });

    // Persisted: still on after a reload.
    cleanup();
    await renderApp("/dashboard");
    expect(await screen.findByTestId("demo-section")).toBeInTheDocument();
  });

  it("real counts follow the definitions, each with an ⓘ definition and caveat", async () => {
    await saveVisit("proceed");
    await saveVisit("refer");
    await renderApp("/dashboard");
    await waitFor(() => expect(value("screened")).toHaveTextContent("2"));
    expect(value("referred")).toHaveTextContent("1");
    expect(value("started")).toHaveTextContent("1");
    expect(value("completed")).toHaveTextContent("0");

    await click(
      screen.getByRole("button", { name: `About “${en.content.metrics.referred.label}”` }),
    );
    const pop = await screen.findByRole("dialog");
    expect(within(pop).getByText(en.content.metrics.referred.definition)).toBeInTheDocument();
    expect(within(pop).getByText(en.content.metrics.referred.caveat)).toBeInTheDocument();
    for (const m of ["screened", "started", "completed", "adherence"] as const) {
      expect(
        screen.getByRole("button", { name: `About “${en.content.metrics[m].label}”` }),
      ).toBeInTheDocument();
    }
  });

  it("the period filter recalculates the counts", async () => {
    await saveVisit("proceed");
    await db().visits.put({
      ...(await db().visits.toArray())[0]!,
      id: "old",
      completedAt: Date.now() - 20 * 86_400_000,
      participantCode: null,
    });
    await renderApp("/dashboard");
    await waitFor(() => expect(value("screened")).toHaveTextContent("2"));
    await click(screen.getByRole("radio", { name: en.dashboard.ranges["7d"] }));
    await waitFor(() => expect(value("screened")).toHaveTextContent("1"));
    await click(screen.getByRole("radio", { name: en.dashboard.ranges["30d"] }));
    await waitFor(() => expect(value("screened")).toHaveTextContent("2"));
  });

  it("journey 8: after Erase all data the dashboard immediately shows zeros and the empty state", async () => {
    await saveVisit("proceed");
    await renderApp("/dashboard");
    await waitFor(() => expect(value("screened")).toHaveTextContent("1"));
    await act(() => eraseAllData());
    expect(await screen.findByTestId("empty-state")).toBeInTheDocument();
    expect(value("screened")).toHaveTextContent("0");
  });
});
