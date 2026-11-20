/**
 * Real-browser verification of the built app (SPEC §10, §11). Run after
 * `bun run build`:  bun run verify:browser
 *
 * Starts a static server for dist/client, drives headless Chrome over the
 * DevTools protocol and checks, at 360/412/768/1024/1440 px: no horizontal
 * scroll (also at 200% text), axe-core WCAG 2.1 A/AA (real CSS, so colour
 * contrast is included), no console/CSP errors, no requests to other origins;
 * then installs the service worker, goes offline and runs journeys 1, 2, 6,
 * 7, 8 and 9. Screenshots and report.json go to .verify/. Exits 1 on failure.
 * Set CHROME_PATH if Chrome is not in a default location.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { startServer } from "./serve-static.mjs";

const CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);
const chromePath = CANDIDATES.find((p) => existsSync(p));
if (!chromePath) throw new Error("Chrome not found; set CHROME_PATH");
if (!existsSync("dist/client/index.html")) throw new Error("Run bun run build first");
const server = startServer("dist/client", 4199);
const base = "http://127.0.0.1:4199";
const out = ".verify";
const axePath = "node_modules/axe-core/axe.min.js";
mkdirSync(join(out, "shots"), { recursive: true });
const PORT = 9333;
const chrome = spawn(chromePath, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${resolve(out, "profile-" + Date.now())}`,
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-gpu",
  "--disable-extensions",
  "about:blank",
]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { overflow: [], axe: {}, console: [], external: [], offline: [], journey: [] };

async function getPageWs() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error("no chrome page");
}

const ws = new WebSocket(await getPageWs());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
const listeners = [];
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
  } else if (msg.method) {
    for (const l of listeners) l(msg);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails)
    throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (expression, timeout = 8000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try {
      if (await evaluate(expression)) return true;
    } catch {}
    await sleep(150);
  }
  throw new Error(`timeout waiting for: ${expression}`);
};

let currentLabel = "";
listeners.push((m) => {
  if (
    m.method === "Runtime.consoleAPICalled" &&
    (m.params.type === "error" || m.params.type === "warning")
  ) {
    report.console.push(
      `[${currentLabel}] console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(" ")}`,
    );
  }
  if (
    m.method === "Log.entryAdded" &&
    (m.params.entry.level === "error" || m.params.entry.source === "security")
  ) {
    report.console.push(
      `[${currentLabel}] log ${m.params.entry.source}/${m.params.entry.level}: ${m.params.entry.text}`,
    );
  }
  if (m.method === "Runtime.exceptionThrown") {
    report.console.push(
      `[${currentLabel}] exception: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`,
    );
  }
  if (m.method === "Network.requestWillBeSent") {
    const url = m.params.request.url;
    if (
      !url.startsWith(base) &&
      !url.startsWith("data:") &&
      !url.startsWith("blob:") &&
      !url.startsWith("chrome")
    ) {
      report.external.push(`[${currentLabel}] ${url}`);
    }
  }
});
await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");
await send("Network.enable");

async function go(path, width, height = 800) {
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 768,
  });
  currentLabel = `${path} @${width}`;
  await send("Page.navigate", { url: base + path });
  await waitFor("document.readyState === 'complete' && !!document.querySelector('#main')", 15000);
  await sleep(700);
}

const ROUTES = [
  "/",
  "/visit/start",
  "/check-in",
  "/plan",
  "/seat-demo",
  "/cards",
  "/cards?print=1",
  "/dashboard",
  "/evidence",
  "/data",
  "/demo",
  "/about-content",
  "/nope",
];
const WIDTHS = [360, 412, 768, 1024, 1440];

// 1. Horizontal overflow at every width, screenshots at 360 and 1440.
for (const width of process.env.ONLY_JOURNEYS ? [] : WIDTHS) {
  for (const path of ROUTES) {
    await go(path, width);
    const o = await evaluate(`(() => {
      const w = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth <= w + 1) return null;
      const bad = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > w + 1; })
        .slice(0, 5).map(e => e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 60) + ' right=' + Math.round(e.getBoundingClientRect().right));
      return { scrollWidth: document.documentElement.scrollWidth, clientWidth: w, bad };
    })()`);
    if (o) report.overflow.push({ path, width, ...o });
    if (width === 360 || width === 1440) {
      const shot = await send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
      });
      writeFileSync(
        join(out, "shots", `${width}${path.replace(/[/?=]/g, "_") || "_home"}.png`),
        Buffer.from(shot.data, "base64"),
      );
    }
  }
}

// 1b. 200% text zoom at 360: root font size doubled must not cause horizontal scroll.
for (const path of process.env.ONLY_JOURNEYS ? [] : ["/", "/visit/start", "/plan", "/dashboard"]) {
  await go(path, 360);
  const o =
    await evaluate(`(async () => { document.documentElement.style.fontSize = '34px'; await new Promise(r => setTimeout(r, 300));
    return document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 ? document.documentElement.scrollWidth : null; })()`);
  if (o) report.overflow.push({ path, width: "360 @200% text", scrollWidth: o });
}

// 2. axe-core (real CSS, so colour contrast is checked) at 412px.
const axeSource = readFileSync(axePath, "utf8");
for (const path of process.env.ONLY_JOURNEYS ? [] : ROUTES) {
  await go(path, 412);
  await evaluate(axeSource + ";true");
  const v =
    await evaluate(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] } })
    .then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes.slice(0,3).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary||'').split('\\n').slice(1,2).join('')) })))`);
  if (v.length) report.axe[path] = v;
}

// 3. Offline: load once online, wait for the service worker, then go offline.
await go("/", 412);
await waitFor("!!navigator.serviceWorker.controller", 20000);
await sleep(1500); // let precaching finish
report.offline.push(
  `controller: ${await evaluate("navigator.serviceWorker.controller?.scriptURL")}`,
);
report.offline.push(
  `offline dot: ${await evaluate("document.body.innerText.includes('Offline ready') || [...document.querySelectorAll('[aria-label]')].some(e => e.getAttribute('aria-label').startsWith('Offline ready'))")}`,
);
await send("Network.emulateNetworkConditions", {
  offline: true,
  latency: 0,
  downloadThroughput: -1,
  uploadThroughput: -1,
});
for (const path of [
  "/",
  "/visit/start",
  "/cards",
  "/plan",
  "/check-in",
  "/dashboard",
  "/evidence",
  "/data",
  "/seat-demo",
]) {
  try {
    await go(path, 412);
    const h1 = await evaluate("document.querySelector('#main h1')?.textContent ?? '(no h1)'");
    report.offline.push(`OK offline ${path}: ${h1}`);
  } catch (e) {
    report.offline.push(`FAIL offline ${path}: ${e.message}`);
  }
}

// 4. Journey 1 + 2 offline, in a real browser with real IndexedDB.
const click = async (text, scope = "document") => {
  const exists = `!![...(${scope}).querySelectorAll("button, a, [role=radio], [role=switch], label")].find(e => e.textContent.trim() === ${JSON.stringify(text)} || e.getAttribute("aria-label") === ${JSON.stringify(text)})`;
  await waitFor(exists, 8000).catch(() => {});
  return clickNow(text, scope);
};
const clickNow = (text, scope = "document") =>
  evaluate(
    `(() => { const el = [...${scope}.querySelectorAll('button, a, [role=radio], [role=switch], label')].find(e => e.textContent.trim() === ${JSON.stringify(text)} || e.getAttribute('aria-label') === ${JSON.stringify(text)}); if (!el) throw new Error('not found: ' + ${JSON.stringify(text)}); el.click(); return true; })()`,
  );
const step = async (name, fn) => {
  try {
    await fn();
    report.journey.push(`OK ${name}`);
  } catch (e) {
    const where = await evaluate(
      "location.pathname + ' | ' + document.body.innerText.slice(0, 400).replace(/\s+/g, ' ')",
    ).catch(() => "?");
    report.journey.push(`FAIL ${name}: ${e.message} @ ${where}`);
    throw e;
  }
};
async function visit(q1, sign) {
  await go("/visit/start", 412);
  await click("We are in a private place, or others have stepped away.");
  await click("I will ask the questions gently and privately.");
  await click("Yes");
  await click("Continue to the questions");
  await waitFor(
    "location.pathname === '/visit/questions' && !!document.querySelector('[data-testid=question-q1]')",
  );
  for (const [q, a] of [
    ["q1", q1],
    ["q2", "No"],
    ["q3", "No"],
  ]) {
    await click(a, `document.querySelector('[data-testid=question-${q}]')`);
    await waitFor(
      `document.querySelector('[data-testid=question-${q}] [aria-checked=true]')?.textContent.includes(${JSON.stringify(a)})`,
    );
  }
  await click("Continue to warning signs");
  await waitFor("location.pathname === '/visit/warning-signs'");
  await click(sign);
  await waitFor("[...document.querySelectorAll('input[type=checkbox]')].some(i => i.checked)");
  await click("Continue to next step");
  await waitFor("!!document.querySelector('[data-testid=outcome-card]')");
}
try {
  await step("journey 1 offline: proceed → seat fallback → cards → plan → saved", async () => {
    await visit("Yes", "None of these signs are present");
    await click("Continue to demonstration");
    await waitFor("location.pathname === '/visit/seat'");
    await click("Show bearing down ↓");
    await click("Continue to picture cards");
    await waitFor("location.pathname === '/visit/cards'");
    await click("Continue to plan");
    await waitFor(
      "/^PS-/.test(document.querySelector('[data-testid=participant-code]')?.textContent ?? '')",
    );
    await click("Finish visit");
    await waitFor(
      "location.pathname === '/visit/done' && document.body.innerText.includes('Saved on this device')",
    );
  });
  await step(
    "journey 2 offline: pelvic pain → refer; /visit/seat redirects to /visit/refer",
    async () => {
      await visit("Yes", "Pain in the pelvic area");
      await waitFor(
        "document.querySelector('[data-testid=outcome-card]')?.dataset.outcome === 'refer'",
      );
      await go("/visit/seat", 412);
      await waitFor("location.pathname === '/visit/refer'");
      await click("Finish visit");
      await waitFor("location.pathname === '/visit/done'");
    },
  );
  await step("journey 6 offline: tick a session, reload, tick persists", async () => {
    await go("/plan", 412);
    await evaluate(
      "[...document.querySelectorAll('button')].find(b => /^PS-/.test(b.textContent.trim())).click(), true",
    );
    await waitFor("!!document.querySelector('[data-testid=overall-progress]')");
    await evaluate(
      "document.querySelector('[data-testid^=day-] button[aria-pressed=false]:not(:disabled)').click(), true",
    );
    await waitFor(
      "document.querySelector('[data-testid=overall-progress]').textContent.startsWith('1 of 252')",
    );
    await go("/plan", 412);
    await evaluate(
      "[...document.querySelectorAll('button')].find(b => /^PS-/.test(b.textContent.trim())).click(), true",
    );
    await waitFor(
      "document.querySelector('[data-testid=overall-progress]')?.textContent.startsWith('1 of 252')",
    );
  });
  await step(
    "journey 7/1/2 offline: dashboard counts screened 2, referred 1, started 1",
    async () => {
      await go("/dashboard", 412);
      await waitFor(
        "document.querySelector('[data-testid=real-screened-value]')?.textContent === '2'",
      );
      await waitFor(
        "document.querySelector('[data-testid=real-referred-value]')?.textContent === '1'",
      );
      await waitFor(
        "document.querySelector('[data-testid=real-started-value]')?.textContent === '1'",
      );
    },
  );
  await step("journey 9 offline: switch to Hindi, no untranslated markers on Home", async () => {
    await go("/", 412);
    await click("हिन्दी");
    await waitFor("document.documentElement.lang === 'hi'");
    await sleep(300);
    const missing = await evaluate("document.querySelectorAll('[data-i18n-missing]').length");
    if (missing) throw new Error(`${missing} untranslated`);
    await click("English");
  });
  await step("journey 8 offline: erase all data → dashboard zeros", async () => {
    await go("/data", 412);
    await click("Erase all data");
    await waitFor("!!document.querySelector('[role=alertdialog]')");
    await click("Continue", "document.querySelector('[role=alertdialog]')");
    await click("Yes, erase everything", "document.querySelector('[role=alertdialog]')");
    await waitFor("location.pathname === '/'");
    await go("/dashboard", 412);
    await waitFor("!!document.querySelector('[data-testid=empty-state]')");
  });
} catch {}

writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2));
// Benign: haptics need a real tap; bfcache can briefly block the IndexedDB delete.
const BENIGN = /navigator\.vibrate|Dexie\.delete\(.*\) was blocked/;
const problems = [
  ...report.overflow.map((o) => `overflow: ${o.path} @${o.width}`),
  ...Object.entries(report.axe).flatMap(([p, v]) => v.map((x) => `axe ${p}: ${x.id} (${x.n})`)),
  ...report.console.filter((l) => !BENIGN.test(l)),
  ...report.external.map((u) => `external request: ${u}`),
  ...report.offline.filter((l) => l.startsWith("FAIL")),
  ...report.journey.filter((l) => l.startsWith("FAIL")),
];
console.log([...report.offline, ...report.journey].join("\n"));
console.log(
  problems.length
    ? `\n${problems.length} problem(s):\n${problems.join("\n")}`
    : "\nAll browser checks passed. Screenshots in .verify/shots",
);
ws.close();
chrome.kill();
server.close();
process.exit(problems.length ? 1 : 0);
