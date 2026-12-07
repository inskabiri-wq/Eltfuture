/* Prep AI service worker – build mxd8nf36 */
const VERSION = "mxd8nf36";
const CORE = `core-${VERSION}`;
const RUNTIME = "runtime-v1";
const FONTS = "fonts-v1";
const PRECACHE = [
  "./", "offline.html", "manifest.webmanifest", "search-index.json",
  "assets/css/main.css?v=mxd8nf36", "assets/js/site.js?v=mxd8nf36",
  "assets/img/logo.webp", "assets/icons/icon-192.png?v=2", "favicon.ico?v=2",
  "projects.html",
  "lingualab.html",
  "ai-language-hub.html",
  "embed/ai-language-hub.html",
  "claude-power-vocabulary.html",
  "ai-lesson-plans.html",
  "classroom-companion-chatbot.html",
  "needs-analysis.html",
  "result-analysis.html",
  "online-report-calculator.html",
  "feedback-dashboard.html",
  "lab-appointment-system.html",
  "eap-dashboard.html",
  "exam-assignment-tool.html",
  "resources.html",
  "mdu.html",
  "handbook.html",
  "ai-roadmap.html",
  "mdu-roadmap.html",
  "cpd-roadmap.html",
  "sasu-roadmap.html",
  "testing-roadmap.html",
  "updates.html",
  "news.html",
  "events.html",
  "articles.html",
  "about-us.html",
  "keep-in-touch.html",
  "assets/img/robot-d.webp", "assets/img/robot-m.webp",
  "assets/img/ali-reza-kabiri-320.webp"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CORE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith("core-") && k !== CORE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const putCopy = (cacheName, req, res) => {
  if (res && (res.ok || res.type === "opaque")) caches.open(cacheName).then((c) => c.put(req, res.clone()));
  return res;
};

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Fonts: cache-first
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => putCopy(FONTS, req, res))));
    return;
  }
  // CDN libraries used by the embedded tools (React, Tailwind, jsPDF …): stale-while-revalidate
  if (/^(unpkg\.com|cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|prod\.spline\.design)$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => putCopy(RUNTIME, req, res)).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;

  // Pages: network-first, fall back to cache, then offline page
  if (req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html")) {
    e.respondWith((async () => {
      try {
        // Always ask the server for the latest page (GitHub Pages otherwise lets browsers reuse it for 10 minutes)
        const res = await fetch(req.url, { cache: "no-cache", credentials: "same-origin" });
        putCopy(RUNTIME, req, res);
        return res;
      } catch {
        return (await caches.match(req, { ignoreSearch: true })) || (await caches.match("offline.html"));
      }
    })());
    return;
  }
  // Assets: cache-first, refreshed in the background
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((res) => putCopy(RUNTIME, req, res)).catch(() => hit);
    return hit || net;
  }));
});
