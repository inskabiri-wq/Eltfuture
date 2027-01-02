// Opens every page in a real browser, on a computer and on two phone sizes, signed out and with the signed-in look.
// It looks for script errors, things that the protection refuses, missing files, pages that are too wide and pop-ups that do not work.
// Nothing leaves this computer: every outside address is blocked, and nobody really signs in.
// Run: npm test   (or: node tests/browser.mjs <folder of the built website>)   CHROME_PATH=… uses another Chrome.
import { createReadStream, existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright-core";

const SITE = process.argv[2] || "_site";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".wasm": "application/wasm" };
const answer = (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  const file = join(SITE, path.endsWith("/") ? path + "index.html" : path);
  if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
};
const serve = async () => {
  const s = createServer(answer);
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return [s, `http://127.0.0.1:${s.address().port}/`];
};
const [server, URL0] = await serve();

const files = readdirSync(SITE).filter((f) => f.endsWith(".html") && !/http-equiv="refresh"/.test(readFileSync(join(SITE, f), "utf8")));
const bad = new Set();
let opened = 0, popups = 0;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ["--no-proxy-server"] } : { channel: "chrome" });

async function visit({ width, height, signedIn, dialogs }) {
  const phone = width < 900, name = `${width} ${signedIn ? "signed in" : "signed out"}`;
  const context = await browser.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone, serviceWorkers: "block", reducedMotion: "reduce" });
  // The account script would ask Google whether this person is really signed in, so it stays out of this test.
  await context.route((u) => u.hostname !== "127.0.0.1" || /js\/account/.test(u.pathname), (r) => r.abort());
  await context.addInitScript((inn) => {
    if (inn) localStorage.setItem("prepai-account", "x");
    window.refused = [];
    addEventListener("securitypolicyviolation", (e) => window.refused.push(e.violatedDirective + " " + (e.blockedURI || "").slice(0, 80)));
  }, signedIn);

  const queue = [...files, ...(signedIn ? ["embed/ai-language-hub.html"] : [])]; // signed out, the hub goes back to its page
  await Promise.all([0, 1].map(async () => {
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    let file = "";
    const say = (what) => bad.add(`${file} (${name}): ${what}`);
    page.on("pageerror", (e) => say("script error: " + e.message.slice(0, 120)));
    page.on("response", (r) => { if (r.status() >= 400) say(`${r.status()} ${r.url().replace(URL0, "")}`); });
    while (queue.length) {
      file = queue.shift();
      try {
        await page.goto(URL0 + file, { waitUntil: "load" });
        await page.waitForTimeout(100);
        opened++;
        const found = await page.evaluate(() => ({
          refused: window.refused,
          wide: document.documentElement.scrollWidth - innerWidth,
          broken: [...document.images].filter((i) => i.complete && i.getAttribute("src") && !i.naturalWidth).map((i) => i.getAttribute("src")),
          titles: [...document.querySelectorAll("h1")].filter((h) => h.getClientRects().length).length,
        }));
        found.refused.forEach((r) => say("refused by the protection: " + r));
        found.broken.forEach((r) => say("broken picture: " + r));
        if (found.wide > 0) say(`the page is ${found.wide}px too wide`);
        // My learning shows its title after the account script, which stays out of this test.
        if (found.titles !== 1 && !file.startsWith("embed/") && !(file === "account.html" && signedIn)) say(`${found.titles} main titles are visible, not one`);
        if (!dialogs) continue;
        // Every different pop-up of the page: it opens, it fits on the screen and it closes again.
        const list = await page.evaluate(() => {
          const seen = new Set();
          return [...document.querySelectorAll("[data-dialog]")].filter((b) => b.getClientRects().length && !seen.has(b.dataset.dialog) && seen.add(b.dataset.dialog)).map((b, i) => ((b.dataset.test = i), { i, id: b.dataset.dialog }));
        });
        for (const { i, id } of list) {
          await page.locator(`[data-test="${i}"]`).click();
          const box = page.locator("dialog#" + id);
          if (!(await box.isVisible())) { say(`the pop-up "${id}" does not open`); continue; }
          const r = await box.evaluate((d) => { const q = d.getBoundingClientRect(); return q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight; });
          if (r) say(`the pop-up "${id}" is bigger than the screen`);
          await box.locator("[data-dialog-close]").first().click();
          if (await box.isVisible()) say(`the pop-up "${id}" does not close`);
          popups++;
        }
      } catch (e) { say("could not be checked: " + e.message.split("\n")[0].slice(0, 160)); }
    }
  }));
  await context.close();
}

// The app: pages and pictures that somebody has opened must also open without internet.
async function app() {
  const say = (what) => bad.add(`the app without internet: ${what}`);
  const [own, url] = await serve();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await context.route((u) => u.hostname !== "127.0.0.1", (r) => r.abort());
  const page = await context.newPage();
  try {
    await page.goto(url);
    await page.evaluate(async () => { await navigator.serviceWorker.register("sw.js"); await navigator.serviceWorker.ready; });
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    const pages = ["projects.html", "events.html", "articles.html"], pictures = {};
    const look = async (f) => {
      await page.goto(url + f, { waitUntil: "load" });
      await page.evaluate(async () => { document.querySelectorAll("img").forEach((i) => { i.loading = "eager"; }); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
      return page.evaluate(() => [...document.images].filter((i) => i.naturalWidth).length);
    };
    for (const f of pages) pictures[f] = await look(f);
    await page.waitForTimeout(500);
    const saved = await page.evaluate(async () => (await (await caches.open("runtime-v1")).keys()).map((r) => new URL(r.url).pathname.slice(1)));
    pages.filter((f) => !saved.includes(f)).forEach((f) => say(`${f} was not saved`));
    own.closeAllConnections();
    await new Promise((ok) => own.close(ok));
    for (const f of pages) {
      const now = await look(f);
      if (now < pictures[f]) say(`${f} shows ${now} of ${pictures[f]} pictures`);
    }
    // These were not opened before; the app stores them when it installs.
    for (const f of ["index.html", "start-here.html", "privacy.html", "news.html", "courses.html"]) {
      await page.goto(url + f);
      if (await page.locator("[data-reload]").count()) say(`${f} does not open`);
    }
  } catch (e) { say("could not be checked: " + e.message.split("\n")[0].slice(0, 160)); }
  own.close();
  await context.close();
}

await Promise.all([
  app(),
  visit({ width: 1280, height: 850, signedIn: true, dialogs: true }),
  visit({ width: 390, height: 844, signedIn: false, dialogs: true }),
  visit({ width: 320, height: 640, signedIn: true, dialogs: false }),
]);
await browser.close();
server.close();

console.log(`Browser: ${opened} page visits, ${popups} pop-ups, ${bad.size} problems`);
[...bad].sort().forEach((b) => console.log("  - " + b));
process.exit(bad.size ? 1 : 0);
