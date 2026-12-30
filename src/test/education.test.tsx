import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";

import { renderApp } from "./renderApp";
import {
  PelviSaathiDB,
  __setDbForTests,
  createVisitDraft,
  db,
  ensureDraftPlan,
  updateDraft,
} from "@/db";
import { setLanguage } from "@/i18n";
import { uuid } from "@/lib/ids";
import { addDays, todayLocal } from "@/lib/dates";
import { REST_ANGLE, BEAR_DOWN_ANGLE } from "@/components/education/SeatGauge";
import { cards } from "@/content";
import en from "@/locales/en.json";
import hi from "@/locales/hi.json";

let testDb: PelviSaathiDB;
const print = vi.fn();

beforeEach(async () => {
  testDb = new PelviSaathiDB(`test-${uuid()}`);
  await testDb.open();
  __setDbForTests(testDb);
  print.mockClear();
  window.print = print;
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
type Router = Awaited<ReturnType<typeof renderApp>>;
const waitForPath = (router: Router, path: string) =>
  waitFor(() => expect(router.state.location.pathname).toBe(path));

/** A draft that has reached the exercise path (Q1 Yes, no warning sign). */
async function proceedDraft(patch: Parameters<typeof updateDraft>[1]["data"] = {}) {
  const draft = await createVisitDraft(["private", "gentle"]);
  await updateDraft(draft.id, {
    data: { answers: { q1: "yes", q2: "no", q3: "no" }, warningNone: true, ...patch },
  });
  return draft;
}

describe("seat demo (FR-SEAT-01 to -05)", () => {
  it("shows steady vs moving needle states labelled as a prototype training cue", async () => {
    await renderApp("/seat-demo");
    await screen.findByRole("heading", { level: 1, name: en.pages.seatDemo });
    expect(screen.getByText(en.content.seat.description)).toBeInTheDocument();
    expect(screen.getByText(en.content.seat.trainingOnly)).toBeInTheDocument();
    expect(screen.getByText(en.content.seat.simulation)).toBeInTheDocument();
    const dial = screen.getByTestId("seat-dial");

    await click(screen.getByRole("button", { name: en.content.seat.lift.button }));
    expect(screen.getByTestId("seat-caption")).toHaveTextContent(en.content.seat.lift.caption);
    expect(dial).toHaveAttribute("data-angle", String(REST_ANGLE));

    await click(screen.getByRole("button", { name: en.content.seat.bearDown.button }));
    expect(screen.getByTestId("seat-caption")).toHaveTextContent(en.content.seat.bearDown.caption);
    expect(dial).toHaveAttribute("data-angle", String(BEAR_DOWN_ANGLE));
    // …then settles back.
    await waitFor(() => expect(dial).toHaveAttribute("data-angle", String(REST_ANGLE)), {
      timeout: 3000,
    });
  });

  it("has setup, positioning, cleaning and inspection sections from content, each marked draft", async () => {
    await renderApp("/seat-demo");
    await screen.findByRole("heading", { level: 1, name: en.pages.seatDemo });
    for (const title of [
      en.content.seat.setup.title,
      en.content.seat.positioning.title,
      en.content.seat.hygiene.title,
      en.content.seat.inspection.title,
    ]) {
      await click(screen.getByRole("button", { name: title }));
    }
    expect(screen.getByText(en.content.seat.setup.startingPressure)).toBeInTheDocument();
    expect(screen.getByText(en.content.seat.setup.externalOnly)).toBeInTheDocument();
    expect(screen.getByText(en.content.seat.inspection.damaged)).toBeInTheDocument();
    expect(screen.getAllByText(en.common.draftChip).length).toBeGreaterThanOrEqual(4);
  });

  it("Seat not available switches to the verbal/visual fallback", async () => {
    await renderApp("/seat-demo");
    await screen.findByRole("heading", { level: 1, name: en.pages.seatDemo });
    await click(screen.getByRole("switch"));
    const fallback = await screen.findByTestId("seat-fallback");
    expect(within(fallback).getAllByText(en.content.seat.fallback.cue).length).toBeGreaterThan(0);
    for (const card of cards.items) {
      const key = card.titleKey.split(".").slice(2, 3)[0] as keyof typeof en.content.cards;
      expect(within(fallback).getByText(en.content.cards[key].title)).toBeInTheDocument();
    }
    expect(screen.queryByTestId("seat-dial")).toBeNull();
  });
});

describe("picture cards (SPEC §6.8)", () => {
  it("the carousel moves with buttons, dots and arrow keys; every card has the red-flag footer", async () => {
    await renderApp("/cards");
    await screen.findByRole("heading", { level: 1, name: en.pages.cards });
    const carousel = screen.getByRole("region", { name: en.cards.carouselLabel });
    expect(within(carousel).getByText("Card 1 of 6")).toBeInTheDocument();
    await click(within(carousel).getByRole("button", { name: en.cards.next }));
    expect(within(carousel).getByText("Card 2 of 6")).toBeInTheDocument();
    await act(async () => {
      fireEvent.keyDown(carousel, { key: "ArrowRight" });
    });
    expect(within(carousel).getByText("Card 3 of 6")).toBeInTheDocument();
    await act(async () => {
      fireEvent.keyDown(carousel, { key: "ArrowLeft" });
    });
    expect(within(carousel).getByText("Card 2 of 6")).toBeInTheDocument();
    await click(within(carousel).getByRole("button", { name: "Go to card 6" }));
    expect(within(carousel).getByText("Card 6 of 6")).toBeInTheDocument();
    expect(within(carousel).getByText("Repeat 8 times, 3 times a day.")).toBeInTheDocument();
    expect(within(carousel).getAllByText(en.content.warningSigns.redFlag)).toHaveLength(6);
  });

  it("Print cards prints one page per card, with the app's wording", async () => {
    await renderApp("/cards");
    await screen.findByRole("heading", { level: 1, name: en.pages.cards });
    await click(screen.getByRole("button", { name: en.cards.print }));
    expect(print).toHaveBeenCalledTimes(1);
    const printable = screen.getByTestId("printable-cards");
    expect(printable.querySelectorAll(".print-page")).toHaveLength(6);
    expect(within(printable).getAllByText(en.content.warningSigns.redFlag)).toHaveLength(6);
    expect(within(printable).getByText(en.content.cards.lift.body)).toBeInTheDocument();
  });

  it("the print view works in Hindi (and every language)", async () => {
    await act(() => setLanguage("hi"));
    await renderApp("/cards?print=1");
    await screen.findByRole("heading", { level: 1, name: hi.cards.printPreview });
    const printable = screen.getByTestId("printable-cards");
    expect(within(printable).getByText(hi.content.cards.lift.title)).toBeInTheDocument();
    expect(within(printable).getAllByText(hi.content.warningSigns.redFlag)).toHaveLength(6);
    expect(within(printable).queryByText(en.content.cards.lift.title)).toBeNull();
    expect(document.querySelector("[data-i18n-missing]")).toBeNull();
  });
});

describe("participant code issue", () => {
  it("is issued once per visit, even when requested concurrently", async () => {
    const draft = await proceedDraft({ seatUsed: "yes", cardsShown: true });
    const [a, b] = await Promise.all([
      ensureDraftPlan(draft.id, "2026-11-20"),
      ensureDraftPlan(draft.id, "2026-11-20"),
    ]);
    expect(a?.data.participantCode).toMatch(/^PS-[2-9A-HJ-NP-Z]{4}$/);
    expect(b?.data.participantCode).toBe(a?.data.participantCode);
    expect((await ensureDraftPlan(draft.id, "2030-01-01"))?.data.planStartDate).toBe("2026-11-20");
  });
});

describe("exercise path order", () => {
  it("cards need the seat step and the plan needs the cards step", async () => {
    await proceedDraft();
    const router = await renderApp("/visit/plan");
    await waitForPath(router, "/visit/seat");
    await act(() => router.navigate({ to: "/visit/cards" }));
    await waitForPath(router, "/visit/seat");
  });
});

describe("journey 1: routine visit with no warning signs", () => {
  it("seat (not available) → cards → plan with a code → Finish saves visit and participant", async () => {
    await proceedDraft();
    const router = await renderApp("/visit/seat");
    await screen.findByRole("heading", { level: 1, name: en.pages.visitSeat });
    await click(screen.getByRole("switch"));
    await screen.findByTestId("seat-fallback");
    await click(screen.getByRole("button", { name: en.seatDemo.continue }));
    await waitForPath(router, "/visit/cards");

    await screen.findByRole("heading", { level: 1, name: en.pages.visitCards });
    await click(screen.getByRole("button", { name: en.cards.continue }));
    await waitForPath(router, "/visit/plan");

    await screen.findByRole("heading", { level: 1, name: en.pages.visitPlan });
    expect(screen.getByText("8 contractions, 3 times a day, for 12 weeks")).toBeInTheDocument();
    expect(screen.getByText(en.content.plan.signOff)).toBeInTheDocument();
    expect(screen.getByText(en.plan.codeInstruction)).toBeInTheDocument();
    expect(screen.getByText(en.content.warningSigns.redFlag)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("participant-code").textContent).toMatch(/^PS-/));
    const code = screen.getByTestId("participant-code").textContent!;
    expect(screen.queryByRole("textbox")).toBeNull(); // no free-text field

    // A refresh keeps the same code.
    cleanup();
    await renderApp("/visit/plan");
    await waitFor(() => expect(screen.getByTestId("participant-code")).toHaveTextContent(code));

    // A future start date is not accepted; an earlier one is.
    const date = screen.getByLabelText(en.plan.startDate) as HTMLInputElement;
    expect(date.value).toBe(todayLocal());
    expect(date.max).toBe(todayLocal());
    await act(async () => {
      fireEvent.change(date, { target: { value: addDays(todayLocal(), -3) } });
    });
    await waitFor(() => expect(date.value).toBe(addDays(todayLocal(), -3)));

    // The paper tracker prints: 12 weeks × 7 days × 3 boxes, code, start date, red flag.
    await click(screen.getByRole("button", { name: en.plan.printTracker }));
    expect(print).toHaveBeenCalled();
    const tracker = screen.getByTestId("paper-tracker");
    expect(within(tracker).getByText(`Code: ${code}`)).toBeInTheDocument();
    expect(tracker.querySelectorAll("tbody tr")).toHaveLength(12);
    expect(tracker.querySelectorAll("tbody td")).toHaveLength(84);
    expect(within(tracker).getByText(en.content.warningSigns.redFlag)).toBeInTheDocument();

    await click(screen.getByRole("button", { name: en.visit.finish }));
    await waitFor(async () => expect(await db().visits.count()).toBe(1));
    const visit = (await db().visits.toArray())[0]!;
    expect(visit).toMatchObject({
      outcome: "proceed",
      educationCompleted: true,
      seatUsed: "unavailable",
      coverCleaned: null,
      cardsShown: true,
      participantCode: code,
    });
    expect(await db().participants.get(code)).toMatchObject({
      status: "active",
      planStartDate: addDays(todayLocal(), -3),
      firstVisitId: visit.id,
    });
    expect(await db().drafts.count()).toBe(0);
    expect(await screen.findByText(en.visit.done.saved)).toBeInTheDocument();
    expect(screen.getByText(code)).toBeInTheDocument();
  });

  it("with the seat available, records seatUsed yes and the cover-cleaned tick", async () => {
    const draft = await proceedDraft();
    const router = await renderApp("/visit/seat");
    await screen.findByRole("heading", { level: 1, name: en.pages.visitSeat });
    await click(screen.getByLabelText(en.content.seat.hygiene.coverCleaned));
    await waitFor(async () =>
      expect((await db().drafts.get(draft.id))?.data.coverCleaned).toBe(true),
    );
    await click(screen.getByRole("button", { name: en.seatDemo.continue }));
    await waitForPath(router, "/visit/cards");
    expect((await db().drafts.get(draft.id))?.data).toMatchObject({
      seatUsed: "yes",
      coverCleaned: true,
    });
  });
});
