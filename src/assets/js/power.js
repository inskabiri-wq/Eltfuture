/* Claude Power Vocabulary: "Copied" feedback + prompt builder.
   Copying itself is done by site.js ([data-copy]); this only adds the label swap. */
(() => {
  const root = document.querySelector(".pp");
  if (!root) return;

  /* ---------- "Copied" label on any copy button ---------- */
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    const label = b && b.querySelector("[data-copy-label]");
    if (!label) return;
    const was = label.dataset.was || (label.dataset.was = label.textContent);
    label.textContent = "Copied";
    b.classList.add("is-copied");
    clearTimeout(b._t);
    b._t = setTimeout(() => { label.textContent = was; b.classList.remove("is-copied"); }, 1500);
  });

  /* ---------- Prompt builder ---------- */
  const form = root.querySelector("[data-pp-builder]");
  if (!form) return;
  form.addEventListener("submit", (e) => e.preventDefault());
  const MAX = 3;
  const ticks = [...form.querySelectorAll(".pp-ticks input")];
  const topic = form.querySelector("[data-pp-topic]");
  const preview = form.querySelector("[data-pp-preview]");
  const copy = form.querySelector("[data-pp-copy]");
  const open = form.querySelector("[data-pp-open]");
  const count = form.querySelector("[data-pp-count]");
  const val = (n) => (form.querySelector(`input[name="${n}"]:checked`) || {}).value || "";

  const update = () => {
    const on = ticks.filter((t) => t.checked);
    ticks.forEach((t) => { t.disabled = !t.checked && on.length >= MAX; });
    count.textContent = `${on.length} of ${MAX}`;
    const lv = val("pp-level"), tp = topic.value.trim() || "[topic]";
    const text = [val("pp-task"), ...on.map((t) => t.value)].join(" ").replace(/\{level\}/g, lv).replace(/\{topic\}/g, tp).replace(/\[topic\]/g, tp);
    preview.textContent = text;
    copy.dataset.copy = text;
    open.href = "https://claude.ai/new?q=" + encodeURIComponent(text);
  };
  topic.addEventListener("input", update);
  form.addEventListener("change", update);
  update();
})();
