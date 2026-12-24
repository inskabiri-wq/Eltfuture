/* Upcoming workshops: hides past dates and draws the month calendar from the cards on the page. */
(() => {
  const root = document.querySelector("[data-ws]");
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const pad = (n) => String(n).padStart(2, "0");
  const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const now = new Date();
  const today = key(now.getFullYear(), now.getMonth(), now.getDate());

  const items = [...root.querySelectorAll(".ws-card")].filter((c) => {
    c.hidden = c.dataset.last < today;
    return !c.hidden;
  }).map((c) => ({ el: c, from: c.dataset.day, to: c.dataset.last, title: c.querySelector("h3").textContent }));
  $("[data-ws-empty]").hidden = items.length > 0;
  if (!items.length) return;

  const cal = $("[data-ws-cal]"), days = $("[data-ws-days]"), months = $("[data-ws-months]");
  const name = (y, m, o) => new Date(y, m, 1).toLocaleDateString("en-GB", o);
  const first = now.getFullYear() * 12 + now.getMonth();
  const monthOf = (d) => +d.slice(0, 4) * 12 + (+d.slice(5, 7) - 1);
  const withEvents = [...new Set(items.flatMap((i) => [monthOf(i.from), monthOf(i.to)]))].filter((m) => m >= first).sort((a, b) => a - b);
  const last = Math.max(first + 11, ...withEvents);
  let shown = withEvents[0] ?? first;

  const show = (it) => {
    items.forEach((i) => i.el.classList.toggle("is-on", i === it));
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
      el.className = "ws-day" + (it ? " has-ws" : "") + (k === today ? " is-today" : "") + (it && k > it.from ? " has-prev" : "") + (it && k < it.to ? " has-next" : "");
      if (it) {
        el.type = "button";
        el.setAttribute("aria-label", `${d} ${name(y, m, { month: "long" })}: ${it.title}`);
        el.addEventListener("click", () => show(it));
      }
      days.append(el);
    }
    [...months.children].forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.m === shown)));
  };

  withEvents.forEach((mm) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "ws-month"; b.dataset.m = mm;
    b.textContent = name(Math.floor(mm / 12), mm % 12, { month: "short", year: "numeric" });
    b.addEventListener("click", () => { shown = mm; draw(); });
    months.append(b);
  });
  $("[data-ws-prev]").addEventListener("click", () => { shown--; draw(); });
  $("[data-ws-next]").addEventListener("click", () => { shown++; draw(); });
  draw();
  cal.hidden = false;
})();
