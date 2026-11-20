import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";

import { routeTree } from "@/routeTree.gen";
import { setLanguage, type Language } from "@/i18n";
import en from "@/locales/en.json";

async function renderAt(path: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await act(async () => {
    render(<RouterProvider router={router} />);
    await router.load();
  });
  return router;
}

afterEach(async () => {
  cleanup();
  await act(() => setLanguage("en"));
});

describe("app shell and Home", () => {
  it("renders both the desktop and the mobile navigation outside a visit", async () => {
    await renderAt("/");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getAllByRole("navigation", { name: en.nav.main })).toHaveLength(2);
  });

  it("renders the header, language switcher, Start a visit CTA and is/is-not strip", async () => {
    await renderAt("/");
    expect(
      await screen.findByRole("heading", { level: 1, name: en.home.title }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /PelviSathi/ })[0]).toHaveAttribute("href", "/");
    const start = screen.getByRole("link", { name: en.home.startVisit });
    expect(start).toHaveAttribute("href", "/visit/start");
    const switchers = screen.getAllByRole("group", { name: en.lang.switcherLabel });
    expect(switchers).toHaveLength(2); // header + main content (SPEC §6.1)
    expect(within(switchers[0]!).getByRole("button", { name: "English" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getAllByText(en.content.evidence.positioning.isNot.diagnostic).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(en.home.footer)).toBeInTheDocument();
  });

  it.each(["kn", "hi"] as Language[])(
    "switching to %s translates Home, sets <html lang> and shows the draft-translation banner",
    async (lng) => {
      await renderAt("/");
      await screen.findByRole("heading", { level: 1 });
      const [header] = screen.getAllByRole("group");
      const label = lng === "kn" ? "ಕನ್ನಡ" : "हिन्दी";
      await act(async () => {
        within(header!).getByRole("button", { name: label }).click();
      });
      expect(document.documentElement.lang).toBe(lng);
      expect(screen.queryByRole("heading", { level: 1, name: en.home.title })).toBeNull();
      expect(screen.queryByText(en.home.startVisit)).toBeNull();
      // No untranslated strings on Home.
      expect(document.querySelector("[data-i18n-missing]")).toBeNull();
      expect(await screen.findByRole("note")).toBeInTheDocument();
    },
  );

  it("shows the translated 404 inside the shell for unknown URLs", async () => {
    await renderAt("/no-such-page");
    expect(await screen.findByRole("heading", { name: en.notFound.title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: en.notFound.home })).toHaveAttribute("href", "/");
    // Exactly one header: the shell was not duplicated.
    expect(screen.getAllByRole("banner")).toHaveLength(1);
  });

  it("hides the mobile bottom nav during a visit", async () => {
    await renderAt("/visit/start");
    await screen.findByRole("heading", { level: 1, name: en.pages.visitStart });
    // Only the desktop top nav remains; the mobile bottom nav is not rendered.
    expect(screen.getAllByRole("navigation", { name: en.nav.main })).toHaveLength(1);
  });
});
