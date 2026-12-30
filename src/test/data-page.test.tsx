import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";

import { renderApp } from "./renderApp";
import { PelviSaathiDB, __setDbForTests, countRecords, db, setSetting, TABLE_NAMES } from "@/db";
import { setLanguage } from "@/i18n";
import { uuid } from "@/lib/ids";
import en from "@/locales/en.json";
import { toast } from "sonner";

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

const renderAt = renderApp;

describe("/data page", () => {
  it("documents every table, browser storage and the storage notes", async () => {
    await renderAt("/data");
    expect(
      await screen.findByRole("heading", { level: 1, name: en.pages.data }),
    ).toBeInTheDocument();
    expect(screen.getByText(en.data.statement)).toBeInTheDocument();
    for (const table of TABLE_NAMES) {
      const title = en.data.tables[table].title;
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    }
    expect(screen.getByText(en.data.notes.clearing)).toBeInTheDocument();
    expect(screen.getByText(en.data.notes.backup)).toBeInTheDocument();
    expect(screen.getByText(en.data.notes.shared)).toBeInTheDocument();
  });

  it("erases everything only after the two-step confirmation, then goes Home", async () => {
    await setSetting("demoDashboardEnabled", true);
    await db().drafts.put({ id: "d", step: "questions", data: {} as never, updatedAt: 1 });
    await act(() => setLanguage("en"));
    expect(window.localStorage.getItem("pelvisathi.language")).toBe("en");

    const router = await renderAt("/data");
    await screen.findByRole("heading", { level: 1, name: en.pages.data });

    // Step 1 lists exactly what will be erased.
    fireEvent.click(screen.getByRole("button", { name: en.data.erase.button }));
    const dialog1 = await screen.findByRole("alertdialog");
    for (const label of Object.values(en.data.erase.items)) {
      expect(within(dialog1).getByText(label)).toBeInTheDocument();
    }
    expect(within(dialog1).getByText(en.data.erase.keepsApp)).toBeInTheDocument();
    expect((await countRecords()).drafts).toBe(1); // nothing erased yet

    // Step 2: final confirmation.
    fireEvent.click(within(dialog1).getByRole("button", { name: en.data.erase.continue }));
    const dialog2 = await screen.findByRole("alertdialog");
    expect(within(dialog2).getByText(en.data.erase.step2Title)).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(within(dialog2).getByRole("button", { name: en.data.erase.confirm }));
    });

    await screen.findByText(en.data.erase.done);
    const counts = await countRecords();
    for (const table of TABLE_NAMES) expect(counts[table], table).toBe(0);
    expect(window.localStorage.getItem("pelvisathi.language")).toBeNull();
    expect(router.state.location.pathname).toBe("/");

    // The same session keeps working: come back and the dialog opens again.
    await act(() => router.navigate({ to: "/data" }));
    await screen.findByRole("heading", { level: 1, name: en.pages.data });
    fireEvent.click(screen.getByRole("button", { name: en.data.erase.button }));
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
  });

  it("cancelling at step 1 erases nothing", async () => {
    await db().drafts.put({ id: "d", step: "questions", data: {} as never, updatedAt: 1 });
    await renderAt("/data");
    await screen.findByRole("heading", { level: 1, name: en.pages.data });
    fireEvent.click(screen.getByRole("button", { name: en.data.erase.button }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: en.common.cancel }));
    expect((await countRecords()).drafts).toBe(1);
  });
});
