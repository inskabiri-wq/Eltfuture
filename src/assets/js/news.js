/* AI Daily News – reads the site's own news list (news.json, newest first, updated every week)
   and renders it in the site design. Used on the home page ([data-news-feed]) and news.html ([data-news-app]). */
(() => {
  const SRC = document.querySelector("[data-news-src]")?.dataset.newsSrc;
  if (!SRC) return;
  const CATS = {
    all: { label: "All" },
    "ai-tools": { label: "AI Tools" },
    research: { label: "Research" },
    industry: { label: "Industry" },
    education: { label: "Education AI" },
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
  const fmtDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d) || d.getFullYear() < 2000) return "";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };
  let ALL = null;
  const load = async () => {
    if (!ALL) {
      const res = await fetch(SRC);
      if (!res.ok) throw new Error("HTTP " + res.status);
      ALL = await res.json();
    }
    return ALL;
  };
  const inCat = (cat) => (ALL || []).filter((n) => cat === "all" || n.category === cat);
  const catTag = (c) => { const k = CATS[c] || CATS.all; return `<span class="tag tag-cyan">${esc(k.label)}</span>`; };
  const card = (n) => {
    const u = safeUrl(n.url), date = fmtDate(n.date_iso);
    const head = u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n.title || "(Untitled)")}</a>` : esc(n.title || "(Untitled)");
    return `<article class="card news-card">
      <div class="news-meta">${catTag(n.category)}${date ? `<span>${esc(date)}</span>` : ""}</div>
      <h3>${head}</h3>
      ${n.summary ? `<p>${esc(n.summary)}</p>` : ""}
      <div class="news-foot">${n.source ? `<span class="source">${esc(n.source)}</span>` : "<span></span>"}${u ? `<a class="arrow-link" href="${esc(u)}" target="_blank" rel="noopener">Read <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>` : ""}</div>
    </article>`;
  };
  const skeleton = (n) => Array.from({ length: n }, () => `<article class="card news-card is-loading" aria-hidden="true"><span class="sk sk-tag"></span><span class="sk sk-title"></span><span class="sk"></span><span class="sk sk-short"></span></article>`).join("");
  const errorBox = (msg) => `<div class="empty">${esc(msg)}</div>`;

  /* ---------- Home page feed ---------- */
  document.querySelectorAll("[data-news-feed]").forEach(async (el) => {
    const n = +el.dataset.newsFeed || 3;
    el.innerHTML = skeleton(n);
    try {
      const all = await load();
      const items = all.slice(0, n);
      el.innerHTML = items.length ? items.map(card).join("") : errorBox("No news right now – check back later.");
      const count = document.querySelector("[data-news-total]");
      if (count) count.textContent = all.length;
    } catch {
      el.innerHTML = errorBox("News could not be loaded. Open the News page to try again.");
    }
  });

  /* ---------- News page ---------- */
  const app = document.querySelector("[data-news-app]");
  if (!app) return;
  const featured = app.querySelector("[data-news-featured]");
  const grid = app.querySelector("[data-news-grid]");
  const prevBtn = app.querySelector("[data-news-prev]");
  const countEl = app.querySelector("[data-news-count]");
  let cat = new URLSearchParams(location.search).get("category") || "all";
  if (!CATS[cat]) cat = "all";
  const history = [];
  const setPrev = () => { prevBtn.disabled = history.length < 2; };
  const featuredHtml = (n) => {
    const u = safeUrl(n.url), date = fmtDate(n.date_iso);
    return `<div class="news-meta">${catTag(n.category)}${date ? `<span>${esc(date)}</span>` : ""}${n.source ? `<span>· ${esc(n.source)}</span>` : ""}</div>
      <h2>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n.title || "(Untitled)")}</a>` : esc(n.title || "(Untitled)")}</h2>
      ${n.summary ? `<p class="lead">${esc(n.summary)}</p>` : ""}
      ${u ? `<div class="btn-row"><a class="btn btn-cyan" href="${esc(u)}" target="_blank" rel="noopener">Read article →</a><button class="btn btn-outline" data-copy="${esc(u)}">Copy link</button></div>` : ""}`;
  };
  const bindCopy = (root) => root.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Link copied"; } catch { b.textContent = "Copy failed"; }
    setTimeout(() => (b.innerHTML = "Copy link"), 2000);
  }));
  const showFeatured = (n) => { featured.innerHTML = featuredHtml(n); bindCopy(featured); setPrev(); };
  let page = 0;
  let written = cat === "all" && featured.children.length > 0; // the newest stories are already in the page: keep them
  const setCount = (list) => { if (countEl) countEl.textContent = `${list.length} article${list.length === 1 ? "" : "s"}${cat !== "all" ? " in " + CATS[cat].label : ""}`; };
  const showLatest = async () => {
    if (written) {
      written = false;
      bindCopy(featured);
      try { await load(); history.push(ALL[0]); } catch { /* no internet: the stories in the page stay */ }
      return;
    }
    featured.innerHTML = `<div class="news-loading"><span class="spinner"></span> Loading the latest news…</div>`;
    try {
      await load();
      const list = inCat(cat); setCount(list);
      if (!list.length) { featured.innerHTML = errorBox(cat !== "all" ? `No articles in “${CATS[cat].label}” yet. Try another category.` : "No news items yet. Check back soon."); grid.innerHTML = ""; return; }
      history.length = 0; history.push(list[0]); showFeatured(list[0]);
      page = 0; showGrid();
    } catch { featured.innerHTML = errorBox("Could not load news. Check your connection and try again."); }
  };
  const loadRandom = () => {
    const list = inCat(cat).filter((n) => n !== history[history.length - 1]);
    if (!list.length) return;
    const item = list[Math.floor(Math.random() * list.length)];
    history.push(item); showFeatured(item);
  };
  const showGrid = () => {
    if (!ALL) return;
    const rest = inCat(cat).filter((n) => n !== history[0]);
    if (!rest.length) { grid.innerHTML = ""; return; }
    const pages = Math.ceil(rest.length / 6);
    const p = page % pages;
    grid.innerHTML = rest.slice(p * 6, p * 6 + 6).map(card).join("");
  };
  app.querySelectorAll("[data-news-cat]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.newsCat === cat));
    b.addEventListener("click", () => {
      cat = b.dataset.newsCat;
      app.querySelectorAll("[data-news-cat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const q = new URL(location.href); if (cat === "all") q.searchParams.delete("category"); else q.searchParams.set("category", cat);
      window.history.replaceState(null, "", q);
      showLatest();
    });
  });
  app.querySelector("[data-news-random]")?.addEventListener("click", loadRandom);
  app.querySelector("[data-news-more]")?.addEventListener("click", () => { page++; showGrid(); });
  prevBtn?.addEventListener("click", () => { if (history.length > 1) { history.pop(); showFeatured(history[history.length - 1]); } });
  showLatest();
})();
