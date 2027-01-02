/* Courses: one module at a time, quizzes, final test and certificate.
   Progress is kept in this browser, and account.js keeps a copy in the account. The certificate name is never saved or sent; it is only in the QR code. */
(() => {
  const root = document.querySelector("[data-course]");
  if (!root) return;
  const $ = (s, el = root) => el.querySelector(s);
  const $$ = (s, el = root) => [...el.querySelectorAll(s)];
  const KEY = root.dataset.course; // one place in the browser for each course
  const parts = $$("[data-cr-part]");
  const quizzes = $$("[data-quiz]");
  const modules = quizzes.map((q) => q.dataset.quiz);

  let state = {};
  const read = () => {
    state = {};
    try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
    if (!state || typeof state !== "object" || Array.isArray(state)) state = {};
    state.done = Array.isArray(state.done) ? state.done.filter((id) => modules.includes(id)) : [];
  };
  read();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} dispatchEvent(new Event("prep:progress")); };
  const allDone = () => modules.every((id) => state.done.includes(id));

  const mix = (box, items) => {
    for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    items.forEach((x) => box.append(x));
  };
  const clear = (q) => {
    q.classList.remove("is-answered");
    $$(".cr-opt", q).forEach((b) => { b.disabled = false; b.classList.remove("is-right", "is-wrong"); });
    $(".cr-why", q).textContent = "";
    mix($(".cr-opts", q), $$(".cr-opt", q));
  };
  const showRight = (q) => {
    q.classList.add("is-answered");
    $$(".cr-opt", q).forEach((b) => { b.disabled = true; if ("ok" in b.dataset) b.classList.add("is-right"); });
  };

  /* ---------- Menu and progress ---------- */
  const menu = $(".cr-menu");
  const wide = matchMedia("(min-width: 960px)");
  const fitMenu = () => { menu.open = wide.matches; };
  wide.addEventListener("change", fitMenu);
  fitMenu();
  const progress = () => {
    $$("[data-cr-link]").forEach((a) => {
      const id = a.dataset.crLink, label = $("[data-cr-state]", a);
      const ok = id === "final-test" ? !!state.passed : state.done.includes(id);
      a.classList.toggle("is-done", ok);
      if (label) label.textContent = ok ? (id === "final-test" ? "Passed" : "Done") : "";
    });
    const n = state.done.length + (state.passed ? 1 : 0);
    $("[data-cr-bar]").style.width = (100 * n) / (modules.length + 1) + "%";
  };

  /* ---------- One part at a time ---------- */
  const open = (id, move) => {
    const part = parts.find((p) => p.id === id);
    if (!part) return;
    parts.forEach((p) => { p.hidden = p !== part; });
    $$("[data-cr-link]").forEach((a) => (a.dataset.crLink === id ? a.setAttribute("aria-current", "step") : a.removeAttribute("aria-current")));
    $("[data-cr-now]").textContent = part.dataset.title;
    if (id === "final-test") prepareFinal();
    if (!move) return;
    fitMenu();
    part.focus({ preventScroll: true });
    root.scrollIntoView({ block: "start" });
  };
  const fromHash = () => parts.find((p) => p.id === location.hash.slice(1));
  addEventListener("hashchange", () => { const p = fromHash(); if (p) open(p.id, true); });
  // A second click on the module that is already in the address bar.
  root.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute("href") === location.hash) { e.preventDefault(); open(location.hash.slice(1), true); }
  });

  /* ---------- Module quizzes: try until it is right ---------- */
  quizzes.forEach((quiz) => {
    const questions = $$("[data-q]", quiz);
    questions.forEach((q) => {
      clear(q);
      q.addEventListener("click", (e) => {
        const b = e.target.closest(".cr-opt");
        if (!b || b.disabled) return;
        const why = $(".cr-why", q);
        if (!("ok" in b.dataset)) {
          b.disabled = true;
          b.classList.add("is-wrong");
          why.textContent = "Not this one. Try again.";
          return;
        }
        showRight(q);
        why.textContent = "Right. " + why.dataset.why;
        if (questions.every((x) => x.classList.contains("is-answered")) && !state.done.includes(quiz.dataset.quiz)) {
          state.done.push(quiz.dataset.quiz);
          save();
          progress();
        }
      });
    });
  });

  /* ---------- Final test: ten questions, one try each ---------- */
  const fin = $("[data-final]");
  const maxWrong = +fin.dataset.maxWrong;
  const list = $("[data-final-questions]");
  const el = { locked: $("[data-final-locked]"), status: $("[data-final-status]"), actions: $("[data-final-actions]"), next: $("[data-final-next]"), result: $("[data-final-result]"), title: $("[data-final-title]"), text: $("[data-final-text]"), form: $("[data-cert-form]"), cert: $("[data-cert]"), print: $("[data-cert-print]") };
  let turn = null;
  const total = $$("[data-q]", list).length;
  const status = () => { el.status.textContent = `Question ${turn.at + 1} of ${total} · Mistakes: ${turn.wrong} of ${maxWrong} allowed`; };
  const step = () => {
    turn.order.forEach((q, i) => { q.hidden = i !== turn.at; });
    el.actions.hidden = true;
    status();
  };
  const start = () => {
    const order = $$("[data-q]", list);
    mix(list, order);
    order.forEach(clear);
    turn = { order, at: 0, wrong: 0, right: 0 };
    list.hidden = false; el.status.hidden = false; el.result.hidden = true; el.cert.hidden = true; el.print.hidden = true;
    step();
  };
  const finish = () => {
    const ok = turn.wrong <= maxWrong;
    list.hidden = true; el.status.hidden = true; el.actions.hidden = true; el.result.hidden = false;
    el.title.textContent = ok ? "You passed. Well done!" : "Not passed yet";
    el.text.textContent = ok ? `You answered ${turn.right} of ${total} questions right.` : `You made ${turn.wrong} mistakes. Read the modules again, then try once more. You can do this as often as you like.`;
    el.form.hidden = !ok;
    if (ok) loadQr().catch(() => {}); // ready before the name is typed
    if (ok) { state.passed = { right: turn.right, total, day: new Date().toLocaleDateString("en-CA") }; save(); progress(); }
    turn = null;
    el.title.focus({ preventScroll: true });
  };
  const passedView = () => {
    const p = state.passed;
    loadQr().catch(() => {});
    list.hidden = true; el.status.hidden = true; el.actions.hidden = true; el.result.hidden = false; el.form.hidden = false;
    el.title.textContent = "You passed. Well done!";
    el.text.textContent = `You answered ${p.right} of ${p.total} questions right.`;
  };
  function prepareFinal() {
    if (turn || !el.result.hidden) return;
    const missing = modules.filter((id) => !state.done.includes(id)).map((id) => modules.indexOf(id) + 1);
    el.locked.hidden = allDone();
    if (!allDone()) {
      list.hidden = true; el.status.hidden = true;
      el.locked.textContent = `The test opens when you finish "Check yourself" in every module. Still open: module ${missing.join(", ")}.`;
    } else if (state.passed) passedView();
    else start();
  }
  list.addEventListener("click", (e) => {
    const b = e.target.closest(".cr-opt");
    if (!b || b.disabled || !turn) return;
    const q = turn.order[turn.at], ok = "ok" in b.dataset, why = $(".cr-why", q);
    ok ? turn.right++ : turn.wrong++;
    showRight(q);
    if (!ok) b.classList.add("is-wrong");
    why.textContent = (ok ? "Right. " : "Not this one. ") + why.dataset.why;
    status();
    el.next.textContent = turn.at === total - 1 || turn.wrong > maxWrong ? "See the result" : "Next question";
    el.actions.hidden = false;
  });
  el.next.addEventListener("click", () => {
    if (turn.at === total - 1 || turn.wrong > maxWrong) return finish();
    turn.at++;
    step();
    $("button", turn.order[turn.at]).focus({ preventScroll: true });
    el.status.scrollIntoView({ block: "center" });
  });
  $("[data-final-again]").addEventListener("click", start);

  /* ---------- Certificate ---------- */
  const loadQr = () => window.qrcode ? Promise.resolve() : new Promise((ok, no) => {
    const tag = document.createElement("script");
    tag.src = el.cert.dataset.qrSrc; tag.onload = ok; tag.onerror = no;
    document.head.append(tag);
  });
  // One SVG path, so the code stays sharp on paper. Four empty squares around it, as scanners need.
  const drawQr = (box, text) => {
    const qr = window.qrcode(0, "M");
    qr.addData(text); qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    box.innerHTML = `<svg viewBox="-4 -4 ${n + 8} ${n + 8}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M-4-4h${n + 8}v${n + 8}h-${n + 8}z"/><path d="${d}"/></svg>`;
  };
  const pictureButton = $("[data-cert-picture]");
  let picture = null;
  pictureButton.addEventListener("click", async () => {
    // iPhone and iPad save pictures from the share menu. Everywhere else it is a normal download.
    const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (apple && navigator.canShare?.({ files: [picture] })) {
      try { return await navigator.share({ files: [picture] }); } catch (err) { if (err.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(picture); a.download = picture.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  });
  const note = $("[data-cert-note]");
  let noteText = note.textContent;
  el.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const cert = window.PrepCertificate, p = state.passed, name = cert.cleanName($("#cr-name").value);
    if (!name || !p) return;
    const ok = cert.nameOk(name);
    note.textContent = ok ? noteText : "Please use only letters, spaces and these signs: - ' .";
    note.classList.toggle("is-error", !ok);
    if (!ok) return;
    const made = await cert.make({ name, right: p.right, total: p.total, day: p.day, course: el.cert.dataset.courseId });
    const size = [...name].length;
    $("[data-cert-name]").textContent = name;
    $("[data-cert-name]").dataset.size = size > 38 ? "s" : size > 22 ? "m" : "l";
    $("[data-cert-score]").textContent = `${p.right} of ${p.total}`;
    $("[data-cert-date]").textContent = cert.longDate(p.day);
    $("[data-cert-no]").textContent = made.no;
    const box = $("[data-cert-qr]"), foot = $(".cr-cert-foot");
    box.href = `${el.cert.dataset.checkUrl}#${made.link}`;
    // Without the internet the code may not load: then the certificate has only its number.
    try { await loadQr(); drawQr(box, box.href); foot.classList.remove("no-qr"); } catch { foot.classList.add("no-qr"); }
    el.cert.querySelectorAll("img").forEach((i) => { i.loading = "eager"; });
    el.cert.hidden = false; el.print.hidden = false;
    el.cert.scrollIntoView({ block: "center" });
    // The button comes when the picture is ready. Without a picture, printing still works.
    picture = null; pictureButton.hidden = true;
    try {
      const blob = await cert.picture(el.cert);
      picture = new File([blob], `ELT Future certificate ${made.no}.png`, { type: "image/png" });
      pictureButton.hidden = false;
    } catch {}
  });
  $("[data-print]").addEventListener("click", () => {
    const html = document.documentElement;
    html.classList.add("print-cert"); el.cert.classList.add("is-a4");
    addEventListener("afterprint", () => { html.classList.remove("print-cert"); el.cert.classList.remove("is-a4"); }, { once: true });
    print();
  });

  /* ---------- "Before you start": every time somebody comes from the landing page, which clears the mark
     below, and in every new visit. Not again after a reload in the middle of the course. ---------- */
  const notice = document.querySelector("[data-notice]");
  let seen = false;
  try { seen = sessionStorage.getItem(KEY + "-notice") === "1"; } catch {}
  const showNotice = () => {
    if (seen || !notice.showModal) return;
    notice.showModal();
    notice.addEventListener("cancel", (e) => e.preventDefault()); // Esc does not skip it
    notice.addEventListener("keydown", (e) => { if (e.key === "Escape") e.preventDefault(); });
    notice.querySelector("[data-notice-ok]").addEventListener("click", () => {
      try { sessionStorage.setItem(KEY + "-notice", "1"); } catch {}
      notice.close();
    });
  };
  // Before somebody signs in, the course is hidden and the window waits.
  if (document.querySelector("[data-ac-gate]") && !document.documentElement.classList.contains("is-in")) addEventListener("prep:unlocked", () => { root.scrollIntoView({ block: "start" }); showNotice(); }, { once: true });
  else showNotice();

  const next = () => parts.find((p) => modules.includes(p.id) && !state.done.includes(p.id)) || parts.find((p) => p.id === "final-test");
  progress();
  open((fromHash() || next()).id, !!fromHash());

  /* ---------- With an account: progress from another device arrives a moment after the page ---------- */
  let touched = false;
  root.addEventListener("pointerdown", () => { touched = true; }, { once: true });
  root.addEventListener("keydown", () => { touched = true; }, { once: true });
  addEventListener("prep:account", (e) => {
    read();
    progress();
    const input = $("#cr-name");
    if (e.detail.name && !input.value) {
      input.value = e.detail.name;
      note.textContent = noteText = "This is the name in your account. You can change it here for this certificate.";
    }
    if (touched) return;
    if (turn && !turn.right && !turn.wrong) turn = null; // the test has only just opened
    open((fromHash() || next()).id, false);
  });
})();
