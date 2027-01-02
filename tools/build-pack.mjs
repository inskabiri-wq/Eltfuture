// Makes the PDF from private/pack.yml. The folder private/ is not in Git and not on the website.
// Then the owner puts it into the database: eltfuture.com/account.html, All accounts, Files. Needs Playwright with Chromium.
// Run after every change in private/pack.yml (new titles also go into src/_data/pack.yml):  node tools/build-pack.mjs
import fs from "node:fs";
import { createRequire } from "node:module";
import yaml from "js-yaml";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL("../", import.meta.url).pathname;
const read = (f) => fs.readFileSync(root + "src/" + f);
const pack = yaml.load(fs.readFileSync(root + "private/pack.yml", "utf8"));
const site = JSON.parse(read("_data/site.json"));
const uri = (f, type) => `data:${type};base64,${read("assets/" + f).toString("base64")}`;
const font = (start) => uri("fonts/" + fs.readdirSync(root + "src/assets/fonts").find((f) => f.startsWith(start)), "font/woff2");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const s = site.sharing;
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(pack.title)}</title><style>
@font-face{font-family:InstrumentSerif;src:url(${font("instrument-serif-normal-latin-")})}
@font-face{font-family:Sans;src:url(${font("inter-tight-normal-latin-")});font-weight:400 900}
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{font:13.5pt/1.5 Sans;color:#0D1B2A;-webkit-print-color-adjust:exact}
.p{position:relative;width:210mm;height:297mm;padding:22mm 22mm 20mm;break-after:page;overflow:hidden}.p:last-child{break-after:auto}
h1,h2,h3{font-family:InstrumentSerif;font-weight:400;line-height:1.05}
.cover{background:#0D1B2A;color:#fff;display:flex;flex-direction:column}
.cover img{width:15mm;border-radius:24%}.cover h1{font-size:74pt;margin-top:46mm;line-height:.98}.cover p{max-width:120mm;text-wrap:balance;margin-top:9mm;font-size:15pt;color:#C3CEDC}
.cover .new{max-width:112mm;padding:4mm 5mm;border:.3mm solid #5EC5E5;border-radius:4mm;font-size:12pt;color:#fff}
.cover footer{margin-top:auto;color:#C3CEDC;font-size:10.5pt}.cover a{color:#5EC5E5}
.two{font-size:12pt}.two h2{font-size:38pt;margin-bottom:7mm}.two ol{list-style:none;display:grid;gap:4mm}.two li{text-wrap:balance;padding:5mm 6mm;border-radius:4mm;background:#E3F7FB}
.two h2+table{width:100%;border-collapse:collapse}.two td{padding:2.6mm 0;border-top:.3mm solid #DCE3EC}.two td:first-child{width:10mm;color:#0B5A80;font-weight:650}.two td:last-child{text-align:right;color:#536378}
.two table+h2,.two ol+h2{margin-top:10mm}
.n{font:400 78pt/0.8 InstrumentSerif;color:#0B5A80}.act h2{font-size:46pt;margin:6mm 0 3mm}.meta{color:#536378;font-weight:600}
.act p,.act li span{text-wrap:pretty}.act h3{font-size:24pt;margin:9mm 0 3mm}.pr{padding:6mm 7mm;border-radius:5mm;background:#E3F7FB}
.act ol{list-style:none;display:grid;gap:3mm}.act li{display:grid;grid-template-columns:9mm 1fr}.act li b{color:#0B5A80}
.foot{position:absolute;left:22mm;right:22mm;bottom:12mm;display:flex;justify-content:space-between;font-size:9.5pt;color:#536378}
</style>
<section class="p cover"><img src="${uri("img/logo.webp", "image/webp")}" alt=""><h1>${esc(pack.title)}</h1><p>${esc(pack.intro)}</p><p class="new">${esc(pack.status)}</p>
<footer>By ${esc(s.author)}, with AI<br>Updated ${esc(s.updated)} · <a href="${site.url}">eltfuture.com</a><br>Free to use, change and share with credit, not for sale: <a href="${s.href}">${esc(s.licence)}</a></footer></section>
<section class="p two"><h2>Before you start</h2><ol>${pack.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ol><h2>The activities</h2><table>${pack.activities.map((a, i) => `<tr><td>${i + 1}</td><td>${esc(a.title)}</td><td>${esc(a.skill)}, ${a.minutes} minutes</td></tr>`).join("")}</table></section>
${pack.activities.map((a, i) => `<section class="p act"><div class="n">${i + 1}</div><h2>${esc(a.title)}</h2><p class="meta">${esc(a.skill)} · ${esc(a.level)} · ${a.minutes} minutes</p>
<h3>You need</h3><p>${esc(a.need)}</p><h3>The prompt</h3><p class="pr">${esc(a.prompt)}</p><h3>In class</h3><ol>${a.steps.map((x, k) => `<li><b>${k + 1}</b><span>${esc(x)}</span></li>`).join("")}</ol><h3>Change it</h3><p>${esc(a.more)}</p>
<div class="foot"><span>${esc(pack.title)}</span><span>eltfuture.com</span></div></section>`).join("")}</html>`;
const b = await chromium.launch();
const page = await b.newPage();
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const long = await page.evaluate(() => [...document.querySelectorAll(".p")].flatMap((p, i) => (p.scrollHeight > p.clientHeight + 1 ? [`page ${i + 1}: ${p.scrollHeight - p.clientHeight}px too long`] : [])));
if (long.length) throw new Error(long.join(", "));
fs.mkdirSync(root + "src/assets/files", { recursive: true });
fs.mkdirSync(root + "private", { recursive: true });
await page.pdf({ path: root + "private/" + pack.file, preferCSSPageSize: true, printBackground: true, tagged: true });
await b.close();
console.log("Made private/" + pack.file, fs.statSync(root + "private/" + pack.file).size, "bytes");
