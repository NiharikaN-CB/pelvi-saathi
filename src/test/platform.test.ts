import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { clearFinishingVisit, finishVisit, isFinishingVisit } from "@/components/visit/finishVisit";
import { emptyDraftData, PelviSaathiDB, __setDbForTests, type DraftRecord } from "@/db";
import { uuid } from "@/lib/ids";

const ROOT = resolve(__dirname, "../..");
const SRC = resolve(ROOT, "src");

function files(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name !== "test") files(path, out);
    } else if (/\.(ts|tsx)$/.test(name) && name !== "routeTree.gen.ts") {
      out.push(path);
    }
  }
  return out;
}
const sources = files(SRC).map((path) => ({
  path: path.slice(SRC.length + 1),
  text: readFileSync(path, "utf8"),
}));

describe("no network layer for records (SPEC §3, §9.1, FR-DATA-01)", () => {
  it("app source makes no fetch / XHR / beacon / websocket / event-source calls", () => {
    for (const { path, text } of sources) {
      expect(text, path).not.toMatch(
        /\bfetch\s*\(|XMLHttpRequest|sendBeacon|new\s+WebSocket|new\s+EventSource/,
      );
    }
  });

  it("has no Supabase, auth, analytics or CDN font code", () => {
    const pkg = readFileSync(resolve(ROOT, "package.json"), "utf8");
    expect(pkg).not.toMatch(
      /supabase|firebase|posthog|sentry|mixpanel|amplitude|google-analytics|gtag|@auth\//i,
    );
    for (const { path, text } of sources) {
      expect(text, path).not.toMatch(
        /supabase|gtag\(|googletagmanager|fonts\.googleapis|https?:\/\/(?!www\.w3\.org)/i,
      );
    }
  });

  it("restricts connect-src to 'self' in the Content-Security-Policy", () => {
    const root = readFileSync(resolve(SRC, "routes/__root.tsx"), "utf8");
    expect(root).toContain(`"connect-src 'self'"`);
    expect(root).toContain(`"default-src 'self'"`);
    expect(root).toContain("Content-Security-Policy");
  });
});

describe("no free-text fields anywhere (FR-DATA-02)", () => {
  it("has no textarea, text/tel/email inputs or contenteditable", () => {
    for (const { path, text } of sources) {
      expect(text, path).not.toMatch(
        /<textarea|type="(text|tel|email|url|number)"|contentEditable/,
      );
    }
  });

  it("the only inputs are checkboxes, the plan date and the code search (never stored)", () => {
    const inputs = sources.flatMap(({ path, text }) =>
      [...text.matchAll(/<input[\s\S]*?type="([a-z]+)"/g)].map((m) => `${path}:${m[1]}`),
    );
    for (const i of inputs) expect(i).toMatch(/:(checkbox|date|search)$/);
  });
});

describe("PWA manifest (SPEC §3)", () => {
  it("is named PelviSaathi with the brand theme and background colours and installable icons", () => {
    const cfg = readFileSync(resolve(ROOT, "vite.config.ts"), "utf8");
    expect(cfg).toContain(`name: "PelviSaathi"`);
    expect(cfg).toContain(`theme_color: "#8CCE68"`);
    expect(cfg).toContain(`background_color: "#FFFDE5"`);
    expect(cfg).toMatch(/icon-192\.png[\s\S]*icon-512\.png[\s\S]*maskable/);
    expect(cfg).toContain(`navigateFallback: "/index.html"`);
  });
});

describe("finishing a visit", () => {
  it("holds the step guard while saving and releases it on the done screen or on failure", async () => {
    const db = new PelviSaathiDB(`test-${uuid()}`);
    await db.open();
    __setDbForTests(db);
    const draft: DraftRecord = {
      id: uuid(),
      step: "refer",
      updatedAt: 1,
      data: {
        ...emptyDraftData(1),
        answers: { q1: "yes", q2: "no", q3: "no" },
        warningSigns: ["pain"],
        warningNone: false,
      },
    };
    await db.drafts.put(draft);
    expect(isFinishingVisit()).toBe(false);
    await finishVisit(draft, "refer");
    expect(isFinishingVisit()).toBe(true);
    clearFinishingVisit();
    expect(isFinishingVisit()).toBe(false);

    // A wrong-path finish throws before anything is saved and leaves the guard released.
    await expect(finishVisit(draft, "proceed")).rejects.toThrow();
    expect(isFinishingVisit()).toBe(false);
    await db.delete();
    __setDbForTests(null);
  });
});
