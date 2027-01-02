// Checks the finished website without a browser: links, anchors, pictures, titles, locks and the protection of every page.
// Run: npm test   (or: node tests/files.mjs <folder of the built website>)
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, posix } from "node:path";

const SITE = process.argv[2] || "_site";
const bad = [];
const say = (file, what) => bad.push(`${file}: ${what}`);
const read = (f) => readFileSync(join(SITE, f), "utf8");
const pages = [...readdirSync(SITE), ...readdirSync(join(SITE, "embed")).map((f) => "embed/" + f)].filter((f) => f.endsWith(".html"));
const html = Object.fromEntries(pages.map((f) => [f, read(f)]));

// These addresses open only for the team, so a link to them needs the pop-up "This … is private".
const PRIVATE = /script\.google\.com\/a\/macros|drive\.google\.com|docs\.google\.com/;
const attr = (tag, name) => (tag.match(new RegExp(`\\s${name}="([^"]*)"`)) || [])[1];
let links = 0;

for (const [file, text] of Object.entries(html)) {
  const embed = file.startsWith("embed/"), forward = /http-equiv="refresh"/.test(text);
  const noScript = text.replace(/<script[\s\S]*?<\/script>/g, "");
  const tags = noScript.match(/<[a-z][^>]*>/g) || [];

  // The protection: every page has it, and every script inside the page has its fingerprint in it.
  const csp = (text.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1];
  if (!csp) say(file, "has no Content Security Policy");
  else if (!embed) {
    if (/script-src[^;]*'unsafe-(inline|eval)'/.test(csp)) say(file, "its protection allows every script");
    for (const m of text.matchAll(/<script>([\s\S]*?)<\/script>/g))
      if (!csp.includes(createHash("sha256").update(m[1]).digest("base64"))) say(file, "a script inside the page is not allowed");
    for (const t of tags) if (/\son[a-z]+="/.test(t)) say(file, "a script inside a tag does not run: " + t.slice(0, 80));
  }
  if (embed || forward) continue;

  if (!/<title>[^<]{3,}<\/title>/.test(text)) say(file, "has no title");
  if (!/<meta name="description" content="[^"]{10,}"/.test(text)) say(file, "has no description");
  if (!/<h1[\s>]/.test(noScript)) say(file, "has no main title (h1)");
  if (/\{\{|\{%|\[object Object\]|>\s*undefined\s*</.test(noScript)) say(file, "shows code instead of text");
  if (/localhost/.test(text)) say(file, "has a link to localhost");

  const ids = tags.map((t) => attr(t, "id")).filter(Boolean);
  for (const id of new Set(ids)) if (ids.indexOf(id) !== ids.lastIndexOf(id)) say(file, `the id "${id}" is used twice`);

  for (const t of tags) {
    if (t.startsWith("<img") && !/\salt=/.test(t)) say(file, "a picture has no alt text: " + t.slice(0, 90));
    const to = attr(t, "href") ?? attr(t, "src");
    if (!to) continue;
    if (PRIVATE.test(to) && !/data-dialog=/.test(t)) say(file, "a private link has no pop-up: " + to.slice(0, 60));
    if (/^([a-z]+:|\/\/)/i.test(to)) continue;
    links++;
    const [path, id] = to.split("#");
    const clean = path.split("?")[0].replace(/^\//, "");
    const target = clean === "" || clean === "./" ? (path ? "index.html" : file) : posix.normalize(clean);
    if (!existsSync(join(SITE, target))) say(file, "a link goes nowhere: " + to);
    else if (id && html[target] && !new RegExp(`\\sid="${id}"`).test(html[target]) && !ANCHORS_BY_SCRIPT(target, id)) say(file, "there is no place with this name: " + to);
  }
}

// Places that a script makes when the page opens.
function ANCHORS_BY_SCRIPT(target, id) {
  return (target === "account.html" && /^(settings|accounts)$/.test(id)) || target === "workshops.html" || /-start\.html$/.test(target) || (/^(short-course|ai-ethics|quizzes-with-ai)\.html$/.test(target));
}

for (const f of ["search-index.json", "manifest.webmanifest"]) {
  try { JSON.parse(read(f)); } catch (e) { say(f, "cannot be read: " + e.message); }
}
for (const m of read("sitemap.xml").matchAll(/<loc>https:\/\/[^/]+\/([^<]*)<\/loc>/g))
  if (!existsSync(join(SITE, m[1] || "index.html"))) say("sitemap.xml", "this page does not exist: " + m[1]);
for (const f of ["sw.js", "robots.txt", "CNAME", "404.html", "offline.html"]) if (!existsSync(join(SITE, f))) say(f, "is missing");

console.log(`Files: ${pages.length} pages, ${links} links, ${bad.length} problems`);
bad.forEach((b) => console.log("  - " + b));
process.exit(bad.length ? 1 : 0);
