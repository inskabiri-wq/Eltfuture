/* MDU directory: client-side filter, live counts and active category chip. */
(() => {
  const root = document.querySelector("[data-mdu]");
  if (!root) return;
  const $ = (s, el = root) => el.querySelector(s);
  const $$ = (s, el = root) => [...el.querySelectorAll(s)];
  const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").trim();

  const input = $("[data-mdu-q]");
  const status = $("[data-mdu-status]");
  const empty = $("[data-mdu-empty]");
  const term = $("[data-mdu-term]");
  const sections = $$("[data-mdu-section]");
  const chips = $$("[data-mdu-nav]");
  const total = $$("[data-mdu-item]").length;

  const apply = () => {
    const raw = input.value.trim();
    const words = fold(raw).split(/\s+/).filter(Boolean);
    let shown = 0;
    sections.forEach((sec) => {
      const id = sec.dataset.mduSection;
      let n = 0;
      $$("[data-mdu-item]", sec).forEach((it) => {
        const hay = fold(it.dataset.haystack || it.textContent);
        const ok = words.every((w) => hay.includes(w));
        it.hidden = !ok;
        if (ok) n++;
      });
      sec.hidden = n === 0;
      const count = $(`[data-mdu-count="${id}"]`);
      if (count) count.textContent = n;
      $(`[data-mdu-nav="${id}"]`)?.classList.toggle("is-empty", n === 0);
      shown += n;
    });
    $('[data-mdu-count="all"]').textContent = shown;
    empty.hidden = shown > 0;
    if (term) term.textContent = raw;
    status.textContent = words.length ? `${shown} of ${total} platforms match “${raw}”` : `Showing all ${total} platforms`;
  };

  input.addEventListener("input", apply);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && input.value) { e.stopPropagation(); input.value = ""; apply(); }
  });
  $("[data-mdu-clear]")?.addEventListener("click", () => { input.value = ""; apply(); input.focus(); });

  const setActive = (id) => chips.forEach((c) => {
    if (c.dataset.mduNav === id) c.setAttribute("aria-current", "true");
    else c.removeAttribute("aria-current");
  });
  chips.forEach((c) => c.addEventListener("click", () => setActive(c.dataset.mduNav)));

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.dataset.mduSection); });
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach((s) => io.observe(s));
  }
})();
