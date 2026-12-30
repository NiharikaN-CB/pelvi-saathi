import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";

import { renderApp } from "./renderApp";
import { PelviSaathiDB, __setDbForTests, db, setTick, type ParticipantRecord } from "@/db";
import { setLanguage } from "@/i18n";
import { uuid } from "@/lib/ids";
import { addDays, todayLocal } from "@/lib/dates";
import { APP_VERSION } from "@/lib/version";
import { CONTENT_VERSION } from "@/content";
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

async function seed(
  code: string,
  startOffsetDays: number,
  status: ParticipantRecord["status"] = "active",
) {
  await db().participants.put({
    code,
    createdAt: Date.now(),
    planStartDate: addDays(todayLocal(), -startOffsetDays),
    status,
    firstVisitId: uuid(),
  });
}

async function pick(code: string) {
  await click(await screen.findByRole("button", { name: new RegExp(code) }));
}

/** Runs a check-in for `code` with the given safety answers; returns at the outcome step. */
async function checkIn(code: string, opts: { sign?: string; symptom: string }) {
  await renderApp("/check-in");
  await pick(code);
  await click(await screen.findByRole("button", { name: en.common.continue }));
  await click(await screen.findByRole("radio", { name: en.checkinPage.source.app }));
  await click(screen.getByRole("button", { name: en.common.continue }));
  await screen.findByText(en.checkinPage.safetyIntro);
  await click(screen.getByLabelText(opts.sign ?? en.content.warningSigns.none));
  await click(screen.getByRole("radio", { name: opts.symptom }));
  await click(screen.getByRole("button", { name: en.checkinPage.seeOutcome }));
  return screen.findByTestId("checkin-outcome");
}

describe("journey 6: tracker use (FR-PLAN-02, -04)", () => {
  it("ticks today's sessions, shows progress, and the ticks persist after a reload", async () => {
    await seed("PS-7KXQ", 3);
    await renderApp("/plan");
    expect(screen.getByText("8 contractions, 3 times a day, for 12 weeks")).toBeInTheDocument();
    expect(screen.getByText(en.content.warningSigns.redFlag)).toBeInTheDocument();
    await pick("PS-7KXQ");
    await screen.findByText("Tracker for PS-7KXQ");

    const todayRow = screen.getByTestId(`day-${todayLocal()}`);
    const morning = within(todayRow).getByRole("button", { name: /Morning/ });
    expect(morning).toHaveAttribute("aria-pressed", "false");
    await click(morning);
    await waitFor(() => expect(morning).toHaveAttribute("aria-pressed", "true"));
    await click(within(todayRow).getByRole("button", { name: /Evening/ }));
    await waitFor(() =>
      expect(screen.getByTestId("overall-progress")).toHaveTextContent("2 of 252 sessions"),
    );
    expect(screen.getByTestId("week-progress")).toHaveTextContent("This week: 2 of 21 sessions");

    // Future days are disabled.
    const tomorrow = screen.queryByTestId(`day-${addDays(todayLocal(), 1)}`);
    if (tomorrow) {
      for (const b of within(tomorrow).getAllByRole("button")) expect(b).toBeDisabled();
    }

    // Reload: ticks persist.
    cleanup();
    await renderApp("/plan");
    await pick("PS-7KXQ");
    await waitFor(() =>
      expect(screen.getByTestId("overall-progress")).toHaveTextContent("2 of 252 sessions"),
    );
    expect(
      within(screen.getByTestId(`day-${todayLocal()}`)).getByRole("button", { name: /Morning/ }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("2+ missed days show the encouraging banner, never a red state", async () => {
    await seed("PS-AAAA", 4);
    await setTick("PS-AAAA", addDays(todayLocal(), -4), 1, true);
    await renderApp("/plan");
    await pick("PS-AAAA");
    const banner = await screen.findByText(en.content.plan.missedBanner);
    expect(banner.closest("[role=status]")?.className).not.toMatch(/rust|red/);
  });

  it("filters the participant list by status and finds a typed code", async () => {
    await seed("PS-2222", 1);
    await seed("PS-3333", 1, "referred");
    await seed("PS-4444", 90, "completed");
    await renderApp("/plan");
    await screen.findByRole("button", { name: /PS-2222/ });
    await click(screen.getByRole("radio", { name: en.content.plan.status.referred }));
    expect(screen.queryByRole("button", { name: /PS-2222/ })).toBeNull();
    expect(screen.getByRole("button", { name: /PS-3333/ })).toBeInTheDocument();
    await click(screen.getByRole("radio", { name: en.participants.all }));
    await act(async () => {
      fireEvent.change(screen.getByLabelText(en.participants.search), {
        target: { value: "ps 4444" },
      });
    });
    expect(screen.getByRole("button", { name: /PS-4444/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /PS-2222/ })).toBeNull();
  });

  it("an empty device shows an empty state, not sample participants", async () => {
    await renderApp("/plan");
    expect(await screen.findByText(en.participants.empty)).toBeInTheDocument();
  });
});

describe("journey 5: follow-up check-in", () => {
  it("None + Better → Continue; saved with version stamps; status stays active", async () => {
    await seed("PS-7KXQ", 10);
    const outcome = await checkIn("PS-7KXQ", { symptom: en.content.checkin.symptoms.better });
    expect(outcome).toHaveAttribute("data-outcome", "continue");
    await click(screen.getByRole("button", { name: en.checkinPage.save }));
    expect(await screen.findAllByText(en.checkinPage.saved)).not.toHaveLength(0);
    const saved = await db().checkins.toArray();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      participantCode: "PS-7KXQ",
      weekNumber: 2,
      symptomChange: "better",
      warningNone: true,
      outcome: "continue",
      daysPractisedReported: null,
      appVersion: APP_VERSION,
      contentVersion: CONTENT_VERSION,
    });
    expect((await db().participants.get("PS-7KXQ"))?.status).toBe("active");
  });

  it("Worse → Refer; status becomes Referred and the tracker is read-only", async () => {
    await seed("PS-7KXQ", 10);
    const outcome = await checkIn("PS-7KXQ", { symptom: en.content.checkin.symptoms.worse });
    expect(outcome).toHaveAttribute("data-outcome", "refer");
    expect(within(outcome).getByText(en.content.checkin.outcomes.refer.worse)).toBeInTheDocument();
    expect(screen.queryByText(en.content.checkin.outcomes.continue.title)).toBeNull();
    await click(screen.getByRole("button", { name: en.checkinPage.save }));
    await waitFor(async () =>
      expect((await db().participants.get("PS-7KXQ"))?.status).toBe("referred"),
    );

    await click(await screen.findByRole("link", { name: en.checkinPage.openTracker }));
    expect(await screen.findByText(en.content.plan.referredReadOnly)).toBeInTheDocument();
    for (const b of within(screen.getByTestId(`day-${todayLocal()}`)).getAllByRole("button")) {
      expect(b).toBeDisabled();
    }
  });

  it("a new warning sign → Stop and refer, with the referral wording", async () => {
    await seed("PS-7KXQ", 10);
    const outcome = await checkIn("PS-7KXQ", {
      sign: en.content.warningSigns.blood.label,
      symptom: en.content.checkin.symptoms.better,
    });
    expect(outcome).toHaveAttribute("data-outcome", "refer");
    expect(within(outcome).getByText(en.content.warningSigns.referral)).toBeInTheDocument();
    await click(screen.getByRole("button", { name: en.checkinPage.save }));
    await waitFor(async () =>
      expect((await db().participants.get("PS-7KXQ"))?.status).toBe("referred"),
    );
    expect((await db().checkins.toArray())[0]).toMatchObject({
      warningSigns: ["blood"],
      warningNone: false,
    });
  });

  it("About the same → a referral recommendation the worker confirms before saving", async () => {
    await seed("PS-7KXQ", 10);
    const outcome = await checkIn("PS-7KXQ", { symptom: en.content.checkin.symptoms.same });
    expect(outcome).toHaveAttribute("data-outcome", "refer_review");
    expect(screen.getByText(en.content.checkin.outcomes.referReview.recommend)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: en.checkinPage.save })).toBeDisabled();
    await click(
      screen.getByRole("button", { name: en.content.checkin.outcomes.referReview.confirm }),
    );
    await click(screen.getByRole("button", { name: en.checkinPage.save }));
    await waitFor(async () =>
      expect((await db().participants.get("PS-7KXQ"))?.status).toBe("referred"),
    );
    expect((await db().checkins.toArray())[0]?.outcome).toBe("refer_review");
  });

  it("requires the safety re-check; paper-tracker days are recorded as a number only", async () => {
    await seed("PS-7KXQ", 10);
    await renderApp("/check-in");
    await pick("PS-7KXQ");
    await click(await screen.findByRole("button", { name: en.common.continue }));
    await click(await screen.findByRole("radio", { name: en.checkinPage.source.paper }));
    expect(screen.getByText(en.checkinPage.paperHelp)).toBeInTheDocument();
    expect(screen.getByText("Week 1: days she ticked all 3 sessions")).toBeInTheDocument();
    const plus = screen.getByRole("button", { name: "More days in week 1" });
    for (let i = 0; i < 9; i++) await click(plus); // capped at 7
    expect(screen.getByTestId("days-1-value")).toHaveTextContent("7");
    await click(screen.getByRole("button", { name: "More days in week 2" }));
    await click(screen.getByRole("button", { name: en.common.continue }));

    await click(await screen.findByRole("button", { name: en.checkinPage.seeOutcome }));
    expect(screen.getByText(en.visit.warning.choose)).toBeInTheDocument();
    expect(screen.getByText(en.checkinPage.symptomsRequired)).toBeInTheDocument();
    expect(screen.queryByTestId("checkin-outcome")).toBeNull();

    await click(screen.getByLabelText(en.content.warningSigns.none));
    await click(screen.getByRole("radio", { name: en.content.checkin.symptoms.unsure }));
    await click(screen.getByLabelText(en.content.checkin.notes.seatProblem));
    await click(screen.getByRole("button", { name: en.checkinPage.seeOutcome }));
    await click(await screen.findByRole("button", { name: en.checkinPage.save }));
    await waitFor(async () => expect(await db().checkins.count()).toBe(1));
    expect((await db().checkins.toArray())[0]).toMatchObject({
      daysPractisedReported: 8,
      trackerSource: "paper",
      paperDaysByWeek: [
        { week: 1, days: 7 },
        { week: 2, days: 1 },
      ],
      notes: ["seat_problem"],
      symptomChange: "unsure",
      outcome: "continue",
    });
  });

  it("paper reports count toward adherence (max of app and paper per week) and completion", async () => {
    // Day 85 of the plan; weeks 1–11 already reported on paper at earlier check-ins.
    await seed("PS-9999", 84);
    await db().checkins.put({
      id: "earlier",
      participantCode: "PS-9999",
      createdAt: 1,
      weekNumber: 11,
      daysPractisedReported: 77,
      trackerSource: "paper",
      paperDaysByWeek: Array.from({ length: 11 }, (_, i) => ({ week: i + 1, days: 7 })),
      symptomChange: "better",
      warningSigns: [],
      warningNone: true,
      notes: [],
      outcome: "continue",
      appVersion: "x",
      contentVersion: "x",
    });
    await renderApp("/check-in");
    await pick("PS-9999");
    // Summary adherence already counts the paper weeks: 231 of 252.
    expect(await screen.findByText("92%")).toBeInTheDocument();
    await click(screen.getByRole("button", { name: en.common.continue }));
    await click(await screen.findByRole("radio", { name: en.checkinPage.source.both }));
    // The last reported week is offered again, pre-filled; week 12 is new.
    expect(screen.getByTestId("days-11-value")).toHaveTextContent("7");
    for (let i = 0; i < 7; i++)
      await click(screen.getByRole("button", { name: "More days in week 12" }));
    await click(screen.getByRole("button", { name: en.common.continue }));
    await click(screen.getByLabelText(en.content.warningSigns.none));
    await click(screen.getByRole("radio", { name: en.content.checkin.symptoms.better }));
    await click(screen.getByRole("button", { name: en.checkinPage.seeOutcome }));
    await click(await screen.findByRole("button", { name: en.checkinPage.save }));
    await waitFor(async () =>
      expect((await db().participants.get("PS-9999"))?.status).toBe("completed"),
    );
    expect(screen.getByText(en.checkinPage.completedNote)).toBeInTheDocument();
    const latest = (await db().checkins.toArray()).find((c) => c.id !== "earlier");
    expect(latest).toMatchObject({
      trackerSource: "both",
      paperDaysByWeek: [
        { week: 11, days: 7 },
        { week: 12, days: 7 },
      ],
    });
  });

  it("the tracker shows the paper report and the counted sessions for the week", async () => {
    await seed("PS-8888", 2);
    await setTick("PS-8888", todayLocal(), 1, true);
    await db().checkins.put({
      id: "c",
      participantCode: "PS-8888",
      createdAt: 1,
      weekNumber: 1,
      daysPractisedReported: 2,
      trackerSource: "both",
      paperDaysByWeek: [{ week: 1, days: 2 }],
      symptomChange: "better",
      warningSigns: [],
      warningNone: true,
      notes: [],
      outcome: "continue",
      appVersion: "x",
      contentVersion: "x",
    });
    await renderApp("/plan");
    await pick("PS-8888");
    const note = await screen.findByTestId("week-paper");
    expect(note).toHaveTextContent(
      "Paper tracker: 2 days with all 3 sessions reported for this week.",
    );
    expect(note).toHaveTextContent("Counted this week: 6 of 9 sessions");
    // Overall: max(1 app, 6 paper) = 6 of 252.
    expect(screen.getByTestId("overall-progress")).toHaveTextContent("6 of 252 sessions");
  });
});
