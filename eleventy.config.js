import yaml from "js-yaml";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

// [hidden] in a text: a blurred word. The real name is nowhere in the page, only the word "Organisation".
const HIDDEN = '<span class="blur-name"><span aria-hidden="true">Organisation</span><span class="sr-only">(name hidden)</span></span>';

// Content Security Policy: the only addresses that a page may load from or send to. The browser refuses everything else.
// A new outside service (a video, a form, a font) must be added here first, or it will not work on the website.
const ALLOWED = {
  "default-src": "'self'",
  "script-src": "'self' 'wasm-unsafe-eval' https://apis.google.com", // the robot (wasm), Google sign-in
  "style-src": "'self' 'unsafe-inline'",
  "img-src": "'self' data: blob: https://app.spline.design",
  "media-src": "'self' data: blob:", // the eyes of the robot are a small video
  "font-src": "'self' data:",
  "worker-src": "'self' blob:",
  // the robot, account and comments, contact form
  "connect-src": "'self' data: blob: https://prod.spline.design https://*.googleapis.com https://apis.google.com https://script.google.com https://script.googleusercontent.com",
  "frame-src": "'self' https://prep-ai-82e04.firebaseapp.com https://apis.google.com https://accounts.google.com", // the hub, Google sign-in
  "form-action": "'self' https://*.substack.com https://substack.com", // the weekly email
  "object-src": "'none'",
  "base-uri": "'self'",
};
// Scripts written inside a page are allowed by their fingerprint, so a script that somebody adds later does not run.
const policy = (html) => {
  const prints = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`);
  return Object.entries(ALLOWED).map(([k, v]) => [k, v, ...(k === "script-src" ? new Set(prints) : [])].join(" ")).join("; ");
};

export default function (eleventyConfig) {
  eleventyConfig.addTransform("protection", function (html) {
    if (!String(this.page.outputPath || "").endsWith(".html")) return html;
    if (!/<meta charset="utf-8">/i.test(html)) throw new Error(this.page.outputPath + ' needs <meta charset="utf-8">');
    return html.replace(/<meta charset="utf-8">/i, (m) => `${m}\n  <meta http-equiv="Content-Security-Policy" content="${policy(html)}">`);
  });
  eleventyConfig.addDataExtension("yml,yaml", (contents) => yaml.load(contents));

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/embed": "embed" });
  eleventyConfig.addPassthroughCopy({ "src/CNAME": "CNAME" });
  eleventyConfig.addPassthroughCopy({ "src/favicon.ico": "favicon.ico" });
  eleventyConfig.addPassthroughCopy({ "src/.nojekyll": ".nojekyll" });

  // Nunjucks has no working selectattr('x','equalto',y): use these instead.
  eleventyConfig.addFilter("where", (list, key, value) => (list || []).filter((x) => x[key] === value));
  eleventyConfig.addFilter("whereNot", (list, key, value) => (list || []).filter((x) => x[key] !== value));
  // Menus and lists show only top pages. A page with a "parent" in site.json (the five roadmaps) is reached through that page.
  eleventyConfig.addFilter("topPages", (list) => (list || []).filter((x) => !x.parent));
  eleventyConfig.addFilter("findBy", (list, key, value) => (list || []).find((x) => x[key] === value));
  eleventyConfig.addFilter("pageHref", (p) => p.href || p.file);
  eleventyConfig.addFilter("isExternal", (href) => /^(https?:|mailto:|tel:)/.test(href || ""));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  eleventyConfig.addFilter("titlesById", (list) => Object.fromEntries(list.map((x) => [x.id, x.title])));
  // Course files: **bold**, [text](https://…) and [text](page.html); the rest is escaped, so the text can never add its own HTML.
  eleventyConfig.addFilter("inlineText", (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\[([^\]]+)\]\(([\w-]+\.html)\)/g, '<a href="$2">$1</a>')
    .replace(/\[hidden\]/g, HIDDEN));
  eleventyConfig.addFilter("hideNames", (t) => String(t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\[hidden\]/g, HIDDEN));
  // Width and height of a .webp picture, so that the page keeps its place free while it loads.
  eleventyConfig.addFilter("webpSize", (file) => {
    const b = readFileSync("src/" + file), kind = b.toString("latin1", 12, 16);
    if (kind === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (kind === "VP8L") { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
    throw new Error(file + " is not a .webp picture");
  });
  eleventyConfig.addFilter("isWeb", (href) => /^https?:\/\//i.test(href || ""));
  eleventyConfig.addFilter("shortDate", (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }));
  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  eleventyConfig.addFilter("host", (href) => { try { return new URL(href).hostname.replace(/^www\./, ""); } catch { return ""; } });

  // Dates on workshops.html: "11–13" and "March 2027".
  eleventyConfig.addFilter("dayRange", (from, to) => (to && to !== from ? `${+from.slice(8)}–${+to.slice(8)}` : String(+from.slice(8))));
  eleventyConfig.addFilter("monthYear", (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }));

  // Workshops: the day of the build in Istanbul decides which ones are already past (the page checks again by itself).
  const buildDay = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });
  eleventyConfig.addFilter("isPast", (w) => (w.lastDay || w.day) < buildDay);
  eleventyConfig.addFilter("soonestFirst", (list) => [...list].sort((a, b) => a.day.localeCompare(b.day)));
  // What the calendar needs to know: id, title and blocks of days [[from, to], …].
  eleventyConfig.addFilter("calendarData", (list) => list.map((w) => ({ id: w.id, title: w.title, days: (w.dates || [w]).map((d) => [d.day, d.lastDay || d.day]) })));
  eleventyConfig.addFilter("newestFirst", (list) => [...list].sort((a, b) => b.day.localeCompare(a.day)));

  // Pages with comments: [id, title]. The id is also the name in the database.
  eleventyConfig.addFilter("commentPages", (pages) => pages.filter((p) => p.comments).map((p) => [p.file.replace(".html", ""), p.title]));
  // What the optional account needs to know about the courses.
  eleventyConfig.addFilter("accountCourses", (list) => list.map((c) => ({ id: c.id, title: c.title, storage: c.storage, file: c.file, start: c.start, modules: c.modules.map((m) => [m.id, m.title]) })));

  eleventyConfig.addFilter("lessonNames", (list) => Object.fromEntries(list.map((l) => [l.id, [l.title, `${l.skill} · ${l.level} · ${l.minutes} minutes`]])));

  // One build id per build: used for the service worker cache and asset cache-busting.
  const buildId = Date.now().toString(36);
  eleventyConfig.addGlobalData("buildId", buildId);

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
    templateFormats: ["njk", "11ty.js", "md"],
  };
}
