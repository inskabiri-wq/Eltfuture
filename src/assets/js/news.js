/* AI Daily News – reads the public News API of the "AI Daily News" Apps Script app
   and renders it in the site design. Used on the home page ([data-news-feed]) and news.html ([data-news-app]). */
(() => {
  const API = document.querySelector("[data-news-api]")?.dataset.newsApi;
  if (!API) return;
  const CATS = {
    all: { label: "All", icon: "🌐" },
    "ai-tools": { label: "AI Tools", icon: "🛠️" },
    research: { label: "Research", icon: "🔬" },
    industry: { label: "Industry", icon: "💼" },
    education: { label: "Education AI", icon: "🎓" },
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "");
  const fmtDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d) || d.getFullYear() < 2000) return "";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };
  const url = (cat) => API + (API.includes("?") ? "&" : "?") + "api=1&random=1" + (cat && cat !== "all" ? "&category=" + encodeURIComponent(cat) : "");
  const fetchOne = async (cat) => {
    const res = await fetch(url(cat), { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    return { item: data.item || null, total: data.total || 0 };
  };
  // Several distinct random items (the API returns one at a time)
  const fetchMany = async (n, cat, exclude = []) => {
    const seen = new Set(exclude);
    const out = [];
    let total = 0;
    for (let round = 0; round < 3 && out.length < n; round++) {
      const batch = await Promise.allSettled(Array.from({ length: n - out.length + 1 }, () => fetchOne(cat)));
      for (const r of batch) {
        if (r.status !== "fulfilled" || !r.value.item) continue;
        total = r.value.total;
        const key = r.value.item.title;
        if (!seen.has(key) && out.length < n) { seen.add(key); out.push(r.value.item); }
      }
      if (total && total <= seen.size) break;
    }
    return { items: out, total };
  };
  const catTag = (c) => { const k = CATS[c] || CATS.all; return `<span class="tag tag-cyan">${k.icon} ${esc(k.label)}</span>`; };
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
      const { items, total } = await fetchMany(n, "all");
      el.innerHTML = items.length ? items.map(card).join("") : errorBox("No news right now – check back later.");
      const count = document.querySelector("[data-news-total]");
      if (count && total) count.textContent = total;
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
      ${u ? `<div class="btn-row"><a class="btn btn-cyan" href="${esc(u)}" target="_blank" rel="noopener">🔗 Read Article</a><button class="btn btn-outline" data-copy="${esc(u)}">📋 Copy Link</button></div>` : ""}`;
  };
  const bindCopy = (root) => root.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "✓ Link copied"; } catch { b.textContent = "Copy failed"; }
    setTimeout(() => (b.innerHTML = "📋 Copy Link"), 2000);
  }));
  const showFeatured = (n) => { featured.innerHTML = featuredHtml(n); bindCopy(featured); setPrev(); };
  const loadRandom = async () => {
    featured.innerHTML = `<div class="news-loading"><span class="spinner"></span> Finding something interesting…</div>`;
    try {
      const { item, total } = await fetchOne(cat);
      if (countEl && total) countEl.textContent = `${total} article${total === 1 ? "" : "s"}${cat !== "all" ? " in " + CATS[cat].label : ""}`;
      if (!item) { featured.innerHTML = errorBox(cat !== "all" ? `No articles found in “${CATS[cat].label}”. Try another category!` : "No news items found. Check back later!"); return; }
      history.push(item); showFeatured(item);
    } catch { featured.innerHTML = errorBox("Could not load news. Check your connection and try again."); }
  };
  const loadGrid = async () => {
    grid.innerHTML = skeleton(6);
    try {
      const { items } = await fetchMany(6, cat, history.map((h) => h.title));
      grid.innerHTML = items.length ? items.map(card).join("") : "";
    } catch { grid.innerHTML = ""; }
  };
  app.querySelectorAll("[data-news-cat]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.newsCat === cat));
    b.addEventListener("click", () => {
      cat = b.dataset.newsCat;
      app.querySelectorAll("[data-news-cat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      history.length = 0;
      const q = new URL(location.href); if (cat === "all") q.searchParams.delete("category"); else q.searchParams.set("category", cat);
      window.history.replaceState(null, "", q);
      loadRandom().then(loadGrid);
    });
  });
  app.querySelector("[data-news-random]")?.addEventListener("click", loadRandom);
  app.querySelector("[data-news-more]")?.addEventListener("click", loadGrid);
  prevBtn?.addEventListener("click", () => { if (history.length > 1) { history.pop(); showFeatured(history[history.length - 1]); } });
  loadRandom().then(loadGrid);
})();
