import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";

import { renderApp } from "./renderApp";
import { PelviSaathiDB, __setDbForTests, db } from "@/db";
import { setLanguage } from "@/i18n";
import { uuid } from "@/lib/ids";
import { APP_VERSION } from "@/lib/version";
import { CONTENT_VERSION } from "@/content";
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
});

const click = async (el: HTMLElement) => {
  await act(async () => {
    fireEvent.click(el);
  });
};

async function waitForPath(router: Awaited<ReturnType<typeof renderApp>>, path: string) {
  await waitFor(() => expect(router.state.location.pathname).toBe(path));
}

/** Privacy checks + consent Yes → /visit/questions. */
async function consentYes(router: Awaited<ReturnType<typeof renderApp>>) {
  await screen.findByRole("heading", { level: 1, name: en.pages.visitStart });
  await click(screen.getByLabelText(en.visit.start.privacy.private));
  await click(screen.getByLabelText(en.visit.start.privacy.gentle));
  await click(screen.getByRole("radio", { name: en.common.yes }));
  await click(screen.getByRole("button", { name: en.visit.start.continue }));
  await waitForPath(router, "/visit/questions");
  await screen.findByRole("heading", { level: 1, name: en.pages.visitQuestions });
}

/** Answers one question card (by its id) Yes/No. */
async function answer(q: "q1" | "q2" | "q3", value: "yes" | "no") {
  const card = await screen.findByTestId(`question-${q}`);
  await click(
    within(card).getByRole("radio", { name: value === "yes" ? en.common.yes : en.common.no }),
  );
  await waitFor(() =>
    expect(
      within(screen.getByTestId(`question-${q}`)).getByRole("radio", {
        name: value === "yes" ? en.common.yes : en.common.no,
      }),
    ).toHaveAttribute("aria-checked", "true"),
  );
}

async function toWarningSigns(
  router: Awaited<ReturnType<typeof renderApp>>,
  q1: "yes" | "no",
  q2: "yes" | "no",
  q3: "yes" | "no",
) {
  await answer("q1", q1);
  await answer("q2", q2);
  await answer("q3", q3);
  await click(screen.getByRole("button", { name: en.visit.questions.continue }));
  await waitForPath(router, "/visit/warning-signs");
  await screen.findByRole("heading", { level: 1, name: en.pages.visitWarningSigns });
}

async function tick(label: string) {
  await click(screen.getByLabelText(label));
}

describe("starting a visit (FR-VIS-01, -03)", () => {
  it("Start a visit opens privacy and consent before any screening question", async () => {
    const router = await renderApp("/");
    await click(await screen.findByRole("link", { name: en.home.startVisit }));
    await waitForPath(router, "/visit/start");
    expect(await screen.findByText(en.visit.start.consentQuestion)).toBeInTheDocument();
    expect(screen.queryByText(en.content.screening.q1)).toBeNull();
  });

  it("the questions cannot be opened before consent", async () => {
    const router = await renderApp("/visit/questions");
    await waitForPath(router, "/visit/start");
  });

  it("declining consent shows the closing screen and saves nothing", async () => {
    const router = await renderApp("/visit/start");
    await screen.findByRole("heading", { level: 1, name: en.pages.visitStart });
    await click(screen.getByRole("radio", { name: en.common.no }));
    await click(screen.getByRole("button", { name: en.visit.start.close }));
    expect(await screen.findByText(en.visit.start.declinedBody)).toBeInTheDocument();
    expect(screen.getByText(en.visit.start.declinedSaved)).toBeInTheDocument();
    expect(await db().drafts.count()).toBe(0);
    expect(await db().visits.count()).toBe(0);
    expect(router.state.location.pathname).toBe("/visit/start");
  });

  it("consent Yes requires both privacy checks", async () => {
    await renderApp("/visit/start");
    await screen.findByRole("heading", { level: 1, name: en.pages.visitStart });
    await click(screen.getByRole("radio", { name: en.common.yes }));
    await click(screen.getByRole("button", { name: en.visit.start.continue }));
    expect(await screen.findByText(en.visit.start.needPrivacy)).toBeInTheDocument();
    expect(await db().drafts.count()).toBe(0);
  });
});

describe("screening questions (FR-VIS-02)", () => {
  it("Continue stays inactive and flags every unanswered question; nothing counts as No", async () => {
    const router = await renderApp("/visit/start");
    await consentYes(router);
    const cont = screen.getByRole("button", { name: en.visit.questions.continue });
    expect(cont).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText(en.content.screening.note)).toBeInTheDocument();

    await answer("q1", "no");
    await click(cont);
    expect(router.state.location.pathname).toBe("/visit/questions");
    expect(screen.getByText(en.visit.questions.incomplete)).toBeInTheDocument();
    expect(screen.getByTestId("question-q1")).not.toHaveAttribute("data-flagged");
    expect(screen.getByTestId("question-q2")).toHaveAttribute("data-flagged", "true");
    expect(screen.getByTestId("question-q3")).toHaveAttribute("data-flagged", "true");
    expect(screen.getAllByText(en.visit.questions.pleaseAnswer)).toHaveLength(2);

    const draft = await db().drafts.toCollection().first();
    expect(draft?.data.answers).toEqual({ q1: "no", q2: null, q3: null });
  });

  it("switching language mid-visit keeps the answers and translates the questions", async () => {
    const router = await renderApp("/visit/start");
    await consentYes(router);
    await answer("q1", "yes");
    await act(() => setLanguage("kn"));
    expect(await screen.findByText(kn.content.screening.q1)).toBeInTheDocument();
    expect(screen.queryByText(en.content.screening.q1)).toBeNull();
    expect(
      within(screen.getByTestId("question-q1")).getByRole("radio", { name: kn.common.yes }),
    ).toHaveAttribute("aria-checked", "true");
    expect(document.querySelector("[data-i18n-missing]")).toBeNull();
  });
});

describe("warning signs (FR-VIS-04)", () => {
  it("needs ticked signs or an explicit None; the two are mutually exclusive", async () => {
    const router = await renderApp("/visit/start");
    await consentYes(router);
    await toWarningSigns(router, "yes", "no", "no");
    expect(screen.getByText(en.content.warningSigns.redFlag)).toBeInTheDocument();

    await click(screen.getByRole("button", { name: en.visit.warning.continue }));
    expect(screen.getByText(en.visit.warning.choose)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/visit/warning-signs");

    await tick(en.content.warningSigns.pain.label);
    await waitFor(() =>
      expect(screen.getByLabelText(en.content.warningSigns.pain.label)).toBeChecked(),
    );
    await tick(en.content.warningSigns.none);
    await waitFor(() => expect(screen.getByLabelText(en.content.warningSigns.none)).toBeChecked());
    expect(screen.getByLabelText(en.content.warningSigns.pain.label)).not.toBeChecked();
    await tick(en.content.warningSigns.blood.label);
    await waitFor(() =>
      expect(screen.getByLabelText(en.content.warningSigns.none)).not.toBeChecked(),
    );
  });
});

describe("journey 2: warning sign present", () => {
  it("shows only Stop and refer, blocks the exercise path by URL, and saves a refer visit", async () => {
    const router = await renderApp("/visit/start");
    await consentYes(router);
    await toWarningSigns(router, "yes", "yes", "no");
    await tick(en.content.warningSigns.pain.label);
    await waitFor(() =>
      expect(screen.getByLabelText(en.content.warningSigns.pain.label)).toBeChecked(),
    );
    await click(screen.getByRole("button", { name: en.visit.warning.continue }));
    await waitForPath(router, "/visit/next-step");

    const cards = await screen.findAllByTestId("outcome-card");
    expect(cards).toHaveLength(1);
    expect(cards[0]).toHaveAttribute("data-outcome", "refer");
    expect(screen.queryByText(en.content.routing.proceed.title)).toBeNull();
    expect(screen.queryByText(en.content.routing.assess.title)).toBeNull();
    expect(
      within(cards[0]!).getByRole("link", { name: en.content.routing.refer.action }),
    ).toHaveAttribute("href", "/visit/refer");

    // Typed URLs into the exercise path redirect to the referral screen.
    for (const path of ["/visit/seat", "/visit/cards", "/visit/plan"] as const) {
      await act(() => router.navigate({ to: path }));
      await waitForPath(router, "/visit/refer");
    }
    expect(await screen.findByTestId("referral-card")).toHaveTextContent(
      en.content.warningSigns.referral,
    );
    expect(screen.getByText("Reported: pelvic pain")).toBeInTheDocument();
    expect(screen.getByText(en.content.warningSigns.whereToRefer)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /seat|card|plan/i })).toBeNull();

    await click(screen.getByRole("button", { name: en.visit.finish }));
    await waitForPath(router, "/visit/done");
    expect(await screen.findByText(en.visit.done.saved)).toBeInTheDocument();

    const visits = await db().visits.toArray();
    expect(visits).toHaveLength(1);
    expect(visits[0]).toMatchObject({
      outcome: "refer",
      warningSigns: ["pain"],
      educationCompleted: false,
      participantCode: null,
      appVersion: APP_VERSION,
      contentVersion: CONTENT_VERSION,
    });
    expect(await db().drafts.count()).toBe(0);
    expect(await db().participants.count()).toBe(0);
  });
});

describe("other outcomes", () => {
  it("Q1 Yes with None → Proceed, continuing to the seat demonstration", async () => {
    const router = await renderApp("/visit/start");
    await consentYes(router);
    await toWarningSigns(router, "yes", "no", "yes");
    await tick(en.content.warningSigns.none);
    await waitFor(() => expect(screen.getByLabelText(en.content.warningSigns.none)).toBeChecked());
    await click(screen.getByRole("button", { name: en.visit.warning.continue }));
    const card = await screen.findByTestId("outcome-card");
    expect(card).toHaveAttribute("data-outcome", "proceed");
    await click(within(card).getByRole("link", { name: en.content.routing.proceed.action }));
    await waitForPath(router, "/visit/seat");
  });

  it("Q1 No, Q2 No → Seek assessment with the table's guidance, saved as assess", async () => {
    const router = await renderApp("/visit/start");
    await consentYes(router);
    await toWarningSigns(router, "no", "no", "no");
    await tick(en.content.warningSigns.none);
    await waitFor(() => expect(screen.getByLabelText(en.content.warningSigns.none)).toBeChecked());
    await click(screen.getByRole("button", { name: en.visit.warning.continue }));
    const card = await screen.findByTestId("outcome-card");
    expect(card).toHaveAttribute("data-outcome", "assess");
    await click(within(card).getByRole("link", { name: en.content.routing.assess.action }));
    await waitForPath(router, "/visit/assess");
    expect(await screen.findByText(en.content.routing.guidance.noLeakage)).toBeInTheDocument();
    // The exercise path stays closed for an assess visit too.
    await act(() => router.navigate({ to: "/visit/seat" }));
    await waitForPath(router, "/visit/assess");
    await click(await screen.findByRole("button", { name: en.visit.finish }));
    await waitForPath(router, "/visit/done");
    expect((await db().visits.toArray())[0]?.outcome).toBe("assess");
  });
});

describe("journey 4: interrupted visit (FR-VIS-07)", () => {
  it("after a refresh, Home offers Resume with answers intact, and Discard asks first", async () => {
    let router = await renderApp("/visit/start");
    await consentYes(router);
    await answer("q1", "yes");
    await answer("q2", "no");

    // "Refresh": throw the app away and start it again on Home.
    cleanup();
    router = await renderApp("/");
    expect(await screen.findByText(/An unfinished visit was found from/)).toBeInTheDocument();
    await click(screen.getByRole("button", { name: en.visit.draft.resume }));
    await waitForPath(router, "/visit/questions");
    await waitFor(() =>
      expect(
        within(screen.getByTestId("question-q1")).getByRole("radio", { name: en.common.yes }),
      ).toHaveAttribute("aria-checked", "true"),
    );
    expect(
      within(screen.getByTestId("question-q2")).getByRole("radio", { name: en.common.no }),
    ).toHaveAttribute("aria-checked", "true");

    // Back to Home and discard, with confirmation.
    await act(() => router.navigate({ to: "/" }));
    await click(await screen.findByRole("button", { name: en.visit.draft.discard }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText(en.visit.draft.discardBody)).toBeInTheDocument();
    expect(await db().drafts.count()).toBe(1);
    await click(within(dialog).getByRole("button", { name: en.visit.draft.discardConfirm }));
    await waitFor(async () => expect(await db().drafts.count()).toBe(0));
    await waitFor(() =>
      expect(screen.queryByText(/An unfinished visit was found from/)).toBeNull(),
    );
  });
});

describe("End visit", () => {
  it("asks for confirmation, discards the answers and returns Home", async () => {
    const router = await renderApp("/visit/start");
    await consentYes(router);
    await answer("q1", "yes");
    // The bottom nav is hidden during a visit; the visit header is shown.
    expect(screen.getByRole("list", { name: en.visit.header.progress })).toBeInTheDocument();
    await click(screen.getByRole("button", { name: en.visit.header.endVisit }));
    const dialog = await screen.findByRole("alertdialog");
    await click(within(dialog).getByRole("button", { name: en.visit.end.confirm }));
    await waitForPath(router, "/");
    expect(await db().drafts.count()).toBe(0);
    expect(await db().visits.count()).toBe(0);
  });
});
