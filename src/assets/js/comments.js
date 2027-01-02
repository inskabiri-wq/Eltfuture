/* Comments that are on the website: everybody can read them, so no sign-in is needed here.
   One page has one small document in the database. It is loaded when somebody scrolls near the comments. */
(() => {
  const box = document.querySelector("[data-comments]");
  if (!box) return;
  const list = box.querySelector("[data-cm-list]"), none = box.querySelector("[data-cm-none]"), FIRST = 5;
  const NOBODY = "Nobody has written here yet. You can be the first.";
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const month = (day) => /^20\d\d-\d\d-\d\d$/.test(day) ? new Date(day + "T12:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : "";

  const item = (c) => {
    const e = el("figure", "cm-item"), who = el("figcaption");
    who.append(el("b", "", c.name), el("span", "", [c.job, month(c.day)].filter(Boolean).join(" · ")));
    e.append(el("blockquote", "", c.text), who);
    return e;
  };
  const show = (all) => {
    if (!all.length) { none.textContent = NOBODY; return; }
    const items = all.map(item);
    items.slice(FIRST).forEach((e) => { e.hidden = true; });
    list.replaceChildren(...items);
    box.querySelector("[data-cm-report]").hidden = false;
    if (all.length <= FIRST) return;
    const more = el("button", "btn btn-outline", `Show all ${all.length} comments`);
    more.type = "button";
    more.addEventListener("click", () => { items.forEach((e) => { e.hidden = false; }); items[FIRST].tabIndex = -1; items[FIRST].focus({ preventScroll: true }); more.remove(); });
    list.append(more);
  };
  const load = async () => {
    try {
      const res = await fetch(box.dataset.src);
      if (res.status === 404) return show([]); // no comments on this page yet
      if (!res.ok) throw 0;
      const map = (await res.json()).fields?.c?.mapValue?.fields || {};
      show(Object.values(map).map((v) => Object.fromEntries(Object.entries(v.mapValue?.fields || {}).map(([k, x]) => [k, String(x.stringValue ?? "")])))
        .filter((c) => c.name && c.text).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)));
    } catch { none.textContent = navigator.onLine ? "The comments did not open. Please try again later." : "The comments need an internet connection."; }
  };
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: "500px" });
  io.observe(box);
  /* Pages without their own sign-in part: come back to the comments after signing in. */
  box.querySelector("[data-cm-sign]")?.addEventListener("click", () => {
    try { sessionStorage.setItem("prepai-next", box.dataset.comments); } catch {}
  });
})();
