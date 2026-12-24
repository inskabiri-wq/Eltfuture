/* Workshops: moves finished ones to "Past workshops" and draws the month calendar from the page. */
(() => {
  const root = document.querySelector("[data-ws]");
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const pad = (n) => String(n).padStart(2, "0");
  const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const now = new Date();
  const today = key(now.getFullYear(), now.getMonth(), now.getDate());

  // One entry per block of days: "2026-11-06/2026-11-08", or several single days split by spaces.
  const items = [...root.querySelectorAll("[data-ws-past]")].flatMap((row) => {
    const card = $(`[data-ws-item="${row.dataset.wsPast}"]`);
    const blocks = row.dataset.days.split(" ").map((b) => { const [from, to = from] = b.split("/"); return { from, to }; });
    const past = !card || blocks.at(-1).to < today;
    row.hidden = !past;
    if (card) card.hidden = past;
    const el = past ? row : card;
    return blocks.map((b) => ({ ...b, el, past, title: el.querySelector("h3").textContent }));
  });
  $("[data-ws-empty]").hidden = items.some((i) => !i.past);
  if (!items.length) return;

  const cal = $("[data-ws-cal]"), days = $("[data-ws-days]"), months = $("[data-ws-months]");
  const name = (y, m, o) => new Date(y, m, 1).toLocaleDateString("en-GB", o);
  const thisMonth = now.getFullYear() * 12 + now.getMonth();
  const monthOf = (d) => +d.slice(0, 4) * 12 + (+d.slice(5, 7) - 1);
  const coming = [...new Set(items.filter((i) => i.to >= today).flatMap((i) => [monthOf(i.from), monthOf(i.to)]))].filter((m) => m >= thisMonth).sort((a, b) => a - b);
  const first = Math.min(thisMonth, ...items.map((i) => monthOf(i.from)));
  const last = Math.max(thisMonth + 11, ...coming);
  let shown = coming[0] ?? thisMonth;

  const show = (it) => {
    root.querySelectorAll(".is-on").forEach((e) => e.classList.remove("is-on"));
    it.el.classList.add("is-on");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    it.el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  };

  const draw = () => {
    const y = Math.floor(shown / 12), m = shown % 12;
    $("[data-ws-month]").textContent = name(y, m, { month: "long", year: "numeric" });
    $("[data-ws-prev]").disabled = shown <= first;
    $("[data-ws-next]").disabled = shown >= last;
    days.replaceChildren();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7, count = new Date(y, m + 1, 0).getDate();
    for (let i = 0; i < lead; i++) days.append(document.createElement("span"));
    for (let d = 1; d <= count; d++) {
      const k = key(y, m, d), it = items.find((i) => i.from <= k && k <= i.to);
      const el = document.createElement(it ? "button" : "span");
      el.textContent = d;
      el.className = "ws-day" + (it ? " has-ws" : "") + (it && it.to < today ? " is-past" : "") + (k === today ? " is-today" : "") + (it && k > it.from ? " has-prev" : "") + (it && k < it.to ? " has-next" : "");
      if (it) {
        el.type = "button";
        el.setAttribute("aria-label", `${d} ${name(y, m, { month: "long" })}: ${it.title}${it.to < today ? " (past)" : ""}`);
        el.addEventListener("click", () => show(it));
      }
      days.append(el);
    }
    [...months.children].forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.m === shown)));
  };

  coming.forEach((mm) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "ws-month"; b.dataset.m = mm;
    b.textContent = name(Math.floor(mm / 12), mm % 12, { month: "short" });
    b.setAttribute("aria-label", name(Math.floor(mm / 12), mm % 12, { month: "long", year: "numeric" }));
    b.addEventListener("click", () => { shown = mm; draw(); });
    months.append(b);
  });
  $("[data-ws-prev]").addEventListener("click", () => { shown--; draw(); });
  $("[data-ws-next]").addEventListener("click", () => { shown++; draw(); });
  draw();
  cal.hidden = false;
})();
