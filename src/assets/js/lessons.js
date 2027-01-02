/* AI Lesson Plans: each list ([data-lessons]: tested, not tested) can have a filter by level, skill and time. */
(() => {
  const boxes = [...document.querySelectorAll("[data-lessons]")];
  if (!boxes.length) return;
  const all = [];
  boxes.forEach((box) => {
  const items = [...box.querySelectorAll(".lp")];
  all.push(...items.map((el) => ({ el, box })));
  const form = box.querySelector("[data-lp-filter]");
  if (!form) return;
  const count = box.querySelector("[data-lp-count]");
  const clear = box.querySelector("[data-lp-clear]");
  const empty = box.querySelector("[data-lp-empty]");
  const apply = () => {
    const level = form.elements.level.value, skill = form.elements.skill.value, time = form.elements.time.value;
    const [from, to] = time ? time.split("-").map(Number) : [0, Infinity];
    let n = 0;
    items.forEach((el) => {
      const ok = (!level || el.dataset.level === level) && (!skill || el.dataset.skill === skill) && +el.dataset.minutes >= from && +el.dataset.minutes <= to;
      el.hidden = !ok;
      if (ok) n++;
    });
    count.textContent = n === items.length ? "All lesson plans" : `${n} lesson plan${n === 1 ? "" : "s"}`;
    clear.hidden = !(level || skill || time);
    empty.hidden = n > 0;
  };
  form.addEventListener("change", apply);
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("reset", () => setTimeout(apply));
  apply();
  });
  /* a link such as ai-lesson-plans.html#noisy-cafe opens that plan */
  const open = () => {
    const hit = all.find((x) => "#" + x.el.id === location.hash);
    if (!hit) return;
    hit.box.querySelector("[data-lp-filter]")?.reset();
    hit.el.open = true;
    setTimeout(() => hit.el.scrollIntoView({ block: "start" }), 50);
  };
  addEventListener("hashchange", open);
  addEventListener("prep:unlocked", open); // after signing in on this page
  open();
})();
