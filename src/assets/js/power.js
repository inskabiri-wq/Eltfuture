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
  const MAX = 3;
  const task = form.querySelector("[data-pp-task]");
  const level = form.querySelector("[data-pp-level]");
  const ticks = [...form.querySelectorAll(".pp-ticks input")];
  const preview = form.querySelector("[data-pp-preview]");
  const copy = form.querySelector("[data-pp-copy]");
  const count = form.querySelector("[data-pp-count]");

  const update = () => {
    const on = ticks.filter((t) => t.checked);
    ticks.forEach((t) => { t.disabled = !t.checked && on.length >= MAX; });
    count.textContent = `${on.length} of ${MAX}`;
    const text = [task.value, ...on.map((t) => t.value)].join(" ").replace(/\{level\}/g, level.value);
    preview.textContent = text;
    copy.dataset.copy = text;
  };
  form.addEventListener("change", update);
  update();
})();
