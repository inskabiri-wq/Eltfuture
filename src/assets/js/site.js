/* ELT Future – site behaviours (no dependencies) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Toast ---------- */
  const toastEl = $(".toast");
  let toastTimer;
  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toastEl.hidden = true), 2600);
  };

  /* ---------- Desktop dropdowns (click/keyboard; hover is CSS) ---------- */
  const closeDropdowns = (except) => $$(".nav-item.is-open").forEach((li) => {
    if (li === except) return;
    li.classList.remove("is-open");
    $(".nav-toggle", li)?.setAttribute("aria-expanded", "false");
  });
  $$(".nav-toggle").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const li = btn.closest(".nav-item");
      const open = !li.classList.contains("is-open");
      closeDropdowns(li);
      li.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      if (open) $(".dd-link", li)?.focus();
    });
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".nav-item")) closeDropdowns(); });
  $$(".nav-item").forEach((li) => li.addEventListener("focusout", (e) => { if (!li.contains(e.relatedTarget)) closeDropdowns(); }));

  /* ---------- Measure the mobile tab bar so full-height apps fit exactly above it ---------- */
  const tabbar = $(".tabbar");
  const appBar = $(".app-bar");
  const setTabH = () => {
    document.documentElement.style.setProperty("--tabh", (tabbar && tabbar.offsetHeight ? tabbar.offsetHeight : 0) + "px");
    const hdr = $(".site-header");
    const bar = appBar && appBar.offsetHeight ? appBar : hdr;
    if (appBar && bar) document.documentElement.style.setProperty("--fbh", bar.offsetHeight + "px");
  };
  setTabH(); addEventListener("resize", setTabH);

  /* ---------- Phone menu: a sheet that slides up from the tab bar ---------- */
  const menu = $("#mobile-menu");
  const menuBtn = $("[data-menu-toggle]");
  const behind = $$("main, .site-header, .site-footer");
  let menuTimer, menuFrom = null;
  const menuOpen = () => !!menu && menu.classList.contains("is-open");
  const setMenu = (open, { type = false, instant = false } = {}) => {
    if (!menu || open === menuOpen()) { if (open && type) $("[data-mm-input]", menu).focus({ preventScroll: true }); return; }
    clearTimeout(menuTimer);
    const sheet = $(".mm-sheet", menu);
    sheet.style.transform = "";
    if (open) {
      menuFrom = document.activeElement;
      menuSearch("");
      menu.hidden = false;
      menu.offsetWidth; // start the slide from below
      menu.classList.add("is-open");
      (type ? $("[data-mm-input]", menu) : sheet).focus({ preventScroll: true });
    } else {
      menu.classList.remove("is-open");
      const done = () => { menu.hidden = true; };
      if (instant) done(); else menuTimer = setTimeout(done, 380);
    }
    menuBtn?.setAttribute("aria-expanded", String(open));
    behind.forEach((el) => (el.inert = open));
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (!open && !instant) menuFrom?.focus?.({ preventScroll: true });
  };
  /* typing in the sheet searches the whole site; an empty field shows the page lists again */
  const menuSearch = async (q) => {
    const field = $("[data-mm-input]", menu), out = $("[data-mm-results]", menu);
    if (field.value !== q) field.value = q;
    const on = !!q.trim();
    $$("[data-mm-browse]", menu).forEach((el) => (el.hidden = on));
    if (!on) { out.innerHTML = ""; return; }
    await loadIndex();
    if (field.value === q) { out.innerHTML = resultList(q); $(".mm-list", menu).scrollTop = 0; }
  };
  if (menu) {
    menuBtn?.addEventListener("click", () => setMenu(!menuOpen()));
    $$("[data-menu-search]").forEach((b) => b.addEventListener("click", () => setMenu(true, { type: true })));
    $("[data-menu-close]", menu).addEventListener("click", () => setMenu(false));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
    $("[data-mm-input]", menu).addEventListener("input", (e) => menuSearch(e.target.value));
    $("[data-mm-input]", menu).addEventListener("keydown", (e) => { if (e.key === "Enter") $("[data-mm-results] a", menu)?.click(); });
    $$("[data-mm-seg]", menu).forEach((b) => b.addEventListener("click", () => {
      $$("[data-mm-seg]", menu).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      $$("[data-mm-sec]", menu).forEach((s) => (s.hidden = s.dataset.mmSec !== b.dataset.mmSeg));
      $(".mm-list", menu).scrollTop = 0;
    }));
    /* pull the sheet down to close it */
    const sheet = $(".mm-sheet", menu), grip = $("[data-menu-drag]", menu);
    let y0 = null, dy = 0;
    grip.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" && innerHeight > 560) { y0 = e.clientY; dy = 0; } });
    grip.addEventListener("pointermove", (e) => {
      if (y0 === null) return;
      dy = Math.max(0, e.clientY - y0);
      if (dy > 8 && !sheet.classList.contains("is-dragged")) { sheet.classList.add("is-dragged"); grip.setPointerCapture(e.pointerId); }
      if (sheet.classList.contains("is-dragged")) sheet.style.transform = `translateY(${dy}px)`;
    });
    const drop = () => {
      if (y0 === null) return;
      y0 = null;
      sheet.classList.remove("is-dragged");
      sheet.offsetWidth;
      if (dy > 90) setMenu(false); else sheet.style.transform = "";
    };
    grip.addEventListener("pointerup", drop);
    grip.addEventListener("pointercancel", drop);
    /* keep the last results above the phone's keyboard */
    const vv = window.visualViewport;
    vv?.addEventListener("resize", () => menu.style.setProperty("--kb", Math.max(0, Math.round(innerHeight - vv.height * vv.scale)) + "px"));
    addEventListener("pagehide", () => setMenu(false, { instant: true }));
    matchMedia("(min-width: 1021px)").addEventListener("change", (e) => { if (e.matches) setMenu(false, { instant: true }); });
  }

  /* ---------- Search ---------- */
  const search = $("[data-search]");
  const input = $("#search-input");
  const results = $("[data-search] .search-results");
  let index = null, sel = 0, lastFocus = null;
  const fold = (s) => (s || "").toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const highlight = (text, terms) => {
    let out = esc(text);
    terms.forEach((t) => {
      if (!t) return;
      const f = fold(text); const i = f.indexOf(t);
      if (i > -1 && f.length === text.length) {
        const raw = text.slice(i, i + t.length);
        out = out.replace(esc(raw), `<mark>${esc(raw)}</mark>`);
      }
    });
    return out;
  };
  const loadIndex = async () => {
    if (index) return index;
    try { index = await (await fetch("search-index.json")).json(); } catch { index = []; }
    index.forEach((d) => { d._t = fold(d.title); d._a = fold([d.title, d.section, d.text, (d.tags || []).join(" ")].join(" ")); });
    return index;
  };
  const icons = { page: "M6 3h8l4 4v14H6Z M14 3v4h4", tool: "M12 3v4M12 17v4M3 12h4M17 12h4 M12 8l1.4 2.6L16 12l-2.6 1.4L12 16l-1.4-2.6L8 12l2.6-1.4Z", app: "M3 4h18v16H3Z M3 9h18", link: "M14 4h6v6 M20 4 11 13 M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" };
  const resultList = (q) => {
    const terms = fold(q).split(/\s+/).filter(Boolean);
    if (!terms.length) return "";
    const hits = index.map((d) => {
      if (!terms.every((t) => d._a.includes(t))) return null;
      let s = 0; terms.forEach((t) => { if (d._t.startsWith(t)) s += 6; else if (d._t.includes(t)) s += 3; });
      s += d.kind === "page" || d.kind === "tool" || d.kind === "app" ? 2 : 0;
      return [s, d];
    }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 12).map((x) => x[1]);
    const open = document.documentElement.matches(".is-in, .all-open"); // signed in: the real address and no lock
    return hits.length ? hits.map((d, i) => {
      const url = (open && d.in) || d.url, ext = /^https?:/.test(url);
      const lock = d.members ? "Team only" : d.lock && !open ? "Sign in to open" : "";
      return `<li><a href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ""} role="option" aria-selected="${i === 0}">
        <span class="dd-ico"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[d.kind] || icons.page}"/></svg></span>
        <span><b>${highlight(d.title, terms)}${ext ? " ↗" : ""}</b><small>${lock ? `<span class="sr-lock"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10.5h12v10H6Z M8 10.5v-3a4 4 0 0 1 8 0v3"/></svg>${lock}</span> · ` : ""}${esc(d.section || "")}${d.text ? " · " + esc(d.text) : ""}</small></span></a></li>`;
    }).join("") : `<li class="none">No results for “${esc(q)}”.</li>`;
  };
  const render = (q) => { sel = 0; results.innerHTML = resultList(q); };
  const move = (d) => {
    const links = $$("a", results); if (!links.length) return;
    links[sel]?.setAttribute("aria-selected", "false");
    sel = (sel + d + links.length) % links.length;
    links[sel].setAttribute("aria-selected", "true");
    links[sel].scrollIntoView({ block: "nearest" });
  };
  const openSearch = async () => {
    if (!search) return;
    lastFocus = document.activeElement;
    search.hidden = false;
    document.documentElement.style.overflow = "hidden";
    input.value = ""; results.innerHTML = "";
    input.focus();
    await loadIndex();
  };
  const closeSearch = () => {
    if (!search || search.hidden) return;
    search.hidden = true;
    document.documentElement.style.overflow = "";
    lastFocus?.focus?.();
  };
  $$("[data-search-open]").forEach((b) => b.addEventListener("click", openSearch));
  $$("[data-search-close]").forEach((b) => b.addEventListener("click", closeSearch));
  input?.addEventListener("input", async () => { await loadIndex(); render(input.value); });
  input?.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { const a = $$("a", results)[sel]; if (a) { e.preventDefault(); a.click(); closeSearch(); } }
  });
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) { e.preventDefault(); openSearch(); }
    else if (e.key === "Escape") { closeSearch(); closeDropdowns(); setMenu(false); }
  });

  /* ---------- Chip filters + text filter on lists ---------- */
  $$("[data-filter-scope]").forEach((scope) => {
    const items = $$("[data-tags]", scope);
    const chips = $$("[data-filter]", scope);
    const box = $("[data-filter-text]", scope);
    const empty = $("[data-filter-empty]", scope);
    let active = "all";
    const apply = () => {
      const q = fold(box?.value || "");
      let shown = 0;
      items.forEach((it) => {
        const okTag = active === "all" || it.dataset.tags.split(" ").includes(active);
        const okText = !q || fold(it.textContent).includes(q);
        it.hidden = !(okTag && okText);
        if (!it.hidden) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    };
    chips.forEach((c) => c.addEventListener("click", () => {
      active = c.dataset.filter;
      chips.forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
      apply();
    }));
    box?.addEventListener("input", apply);
  });

  /* ---------- Copy + share ---------- */
  $$("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); toast("Copied to clipboard"); } catch { toast("Copy failed – select and copy manually"); }
  }));
  /* ---------- Share: native share sheet on phones, our own menu everywhere else ---------- */
  let shareMenu = null;
  const closeShare = () => { if (shareMenu) { shareMenu.remove(); shareMenu = null; } };
  const openShareMenu = (b, data) => {
    closeShare();
    const u = encodeURIComponent(data.url), t = encodeURIComponent(data.title);
    const m = document.createElement("div");
    m.className = "share-menu"; m.setAttribute("role", "menu");
    m.innerHTML = `
      <button type="button" role="menuitem" data-act="copy">Copy link</button>
      <a role="menuitem" href="https://wa.me/?text=${encodeURIComponent(data.title + " " + data.url)}" target="_blank" rel="noopener">WhatsApp</a>
      <a role="menuitem" href="mailto:?subject=${t}&body=${encodeURIComponent((data.text ? data.text + "\n" : "") + data.url)}">Email</a>
      <a role="menuitem" href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener">LinkedIn</a>`;
    document.body.appendChild(m);
    const r = b.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.left + r.width / 2 - m.offsetWidth / 2), innerWidth - m.offsetWidth - 8);
    const below = r.bottom + 8 + m.offsetHeight < innerHeight;
    m.style.left = left + "px";
    m.style.top = (below ? r.bottom + 8 : r.top - m.offsetHeight - 8) + "px";
    m.querySelector('[data-act="copy"]').addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(data.url); toast("Link copied"); }
      catch { const i = document.createElement("input"); i.value = data.url; document.body.appendChild(i); i.select(); try { document.execCommand("copy"); toast("Link copied"); } catch { toast(data.url); } i.remove(); }
      closeShare();
    });
    m.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setTimeout(closeShare, 50)));
    shareMenu = m; shareY = scrollY;
    m.querySelector("button, a").focus({ preventScroll: true });
  };
  document.addEventListener("click", (e) => { if (shareMenu && !e.target.closest(".share-menu, [data-share]")) closeShare(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeShare(); });
  let shareY = 0;
  addEventListener("scroll", () => { if (shareMenu && Math.abs(scrollY - shareY) > 60) closeShare(); }, { passive: true });
  $$("[data-share]").forEach((b) => b.addEventListener("click", async (e) => {
    e.preventDefault();
    if (shareMenu) { closeShare(); return; }
    const data = { title: b.dataset.shareTitle || document.title, text: b.dataset.shareText || "", url: b.dataset.share || location.href.split("#")[0] };
    const touch = matchMedia("(hover: none) and (pointer: coarse)").matches;
    if (touch && navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try { await navigator.share(data); return; }
      catch (err) { if (err && err.name === "AbortError") return; }   // cancelled by the user
    }
    openShareMenu(b, data);
  }));

  /* ---------- Embed mode (inside the Google Site): every link opens in a new tab ---------- */
  if (document.documentElement.classList.contains("is-embed")) {
    $$("a[href]").forEach((a) => {
      const h = a.getAttribute("href");
      if (h.startsWith("#") || h.startsWith("mailto:") || h.startsWith("tel:")) return;
      a.target = "_blank"; a.rel = "noopener";
    });
  }

  /* ---------- Embedded frames ---------- */
  $$(".frame-wrap iframe").forEach((f) => {
    const wrap = f.closest(".frame-wrap");
    f.addEventListener("load", () => wrap.classList.add("is-loaded"));
    setTimeout(() => wrap.classList.add("is-loaded"), 8000);
    if (!navigator.onLine && wrap.dataset.online === "required") $(".frame-offline", wrap)?.removeAttribute("hidden");
  });

  /* ---------- Google apps: our own "no access" screen instead of Google's page ---------- */
  $$("[data-denied]").forEach((denied) => {
    const wrap = denied.closest(".frame-wrap");
    const frame = $("iframe", wrap);
    let timer;
    const inner = () => { try { return frame.contentWindow ? frame.contentWindow.length : 0; } catch { return 1; } };
    const watch = () => {
      clearInterval(timer);
      const src = frame.getAttribute("src");
      if (!src || src === "about:blank") return;
      // A working Apps Script page already holds its app frame when it finishes loading;
      // Google's sign-in / "unable to open the file" pages never do.
      let n = 0;
      timer = setInterval(() => {
        n++;
        if (inner() > 0) { clearInterval(timer); denied.hidden = true; return; }
        if (n >= 4) { clearInterval(timer); if (navigator.onLine) { denied.hidden = false; wrap.classList.add("is-loaded"); } }
      }, 250);
    };
    frame.addEventListener("load", watch);
    $("[data-denied-show]", wrap)?.addEventListener("click", () => { clearInterval(timer); denied.hidden = false; wrap.classList.add("is-loaded"); });
    $("[data-denied-retry]", denied)?.addEventListener("click", () => {
      denied.hidden = true; wrap.classList.remove("is-loaded");
      const src = frame.getAttribute("src") || frame.dataset.src; frame.setAttribute("src", "about:blank");
      setTimeout(() => frame.setAttribute("src", src), 50);
    });
  });

  /* ---------- Members-only gate + in-page full screen ---------- */
  $$("[data-gate]").forEach((gate) => {
    const wrap = gate.closest(".frame-wrap");
    const frame = $("iframe", wrap);
    const open = () => {
      if (!frame.src) frame.src = frame.dataset.src;
      gate.hidden = true;
      try { sessionStorage.setItem("prep-member", "1"); } catch {}
    };
    $("[data-gate-open]", gate).addEventListener("click", open);
    let ok = false; try { ok = sessionStorage.getItem("prep-member") === "1"; } catch {}
    if (ok) open(); else wrap.classList.add("is-loaded");
  });
  /* ---------- Simple pop-ups: <button data-dialog="id"> opens <dialog class="popup" id="id"> ----------
     On a link, the pop-up comes first and its [data-dialog-go] button gets the link's address. */
  $$("[data-dialog]").forEach((b) => {
    const show = (e) => {
      const d = document.getElementById(b.dataset.dialog);
      if (!d || !d.showModal || (e.type === "auxclick" && e.button !== 1)) return;
      e.preventDefault();
      const go = $("[data-dialog-go]", d);
      if (go && b.href) go.href = b.href;
      d.showModal();
    };
    b.addEventListener("click", show);
    b.addEventListener("auxclick", show); // middle mouse button
  });
  $$("dialog.popup").forEach((d) => d.addEventListener("click", (e) => {
    if (e.target === d || e.target.closest("[data-dialog-close], [data-dialog-go]")) d.close();
  }));
  $$("[data-reload]").forEach((b) => b.addEventListener("click", () => location.reload()));
  $$("[data-fullscreen]").forEach((b) => b.addEventListener("click", () => {
    const wrap = $(".frame-wrap");
    if (!wrap) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => wrap.classList.toggle("is-max"));
    else wrap.classList.toggle("is-max");
  }));

  /* ---------- Home: 3D robot ----------
     A still image shows at once. The interactive Spline scene (~6 MB) loads only on
     large screens with enough memory, after the page has finished loading, and it is
     paused whenever the hero is scrolled out of view. */
  const robot = $("[data-robot]");
  if (robot) {
    const conn = navigator.connection || {};
    const capable = matchMedia("(min-width: 1000px) and (hover: hover)").matches
      && !matchMedia("(prefers-reduced-motion: reduce)").matches
      && !conn.saveData && !/(^|-)2g$/.test(conn.effectiveType || "")
      && (navigator.deviceMemory || 8) >= 4 && (navigator.hardwareConcurrency || 8) >= 4;
    const start = () => {
      const s = document.createElement("script");
      s.type = "module";
      s.src = "assets/vendor/spline-2.0.225/spline-viewer.js"; // same viewer, served from this site (was unpkg.com)
      document.head.appendChild(s);
      const v = document.createElement("spline-viewer");
      v.setAttribute("url", robot.dataset.scene);
      v.setAttribute("loading-anim-type", "none");
      v.setAttribute("aria-hidden", "true");
      v.addEventListener("load-complete", () => {
        robot.classList.add("is-live");
        // The "Built with Spline" label stays, but a click must not take visitors away from the page.
        v.shadowRoot?.querySelector("#logo")?.removeAttribute("href");
      });
      robot.appendChild(v);
      new IntersectionObserver(([e]) => {
        v.style.visibility = e.isIntersecting ? "" : "hidden";
        const app = v._spline || v.spline;
        try { e.isIntersecting ? app?.play?.() : app?.stop?.(); } catch {}
      }).observe(robot);
    };
    if (capable) {
      const idle = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 4000 }) : setTimeout(start, 1500));
      if (document.readyState === "complete") setTimeout(idle, 800);
      else addEventListener("load", () => setTimeout(idle, 800), { once: true });
    }
  }

  /* ---------- PWA: install button + service worker ---------- */
  let deferred = null;
  const installBtns = $$("[data-install]");
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const showInstall = (on) => installBtns.forEach((b) => (b.hidden = !on));
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; showInstall(true); });
  window.addEventListener("appinstalled", () => { deferred = null; showInstall(false); toast("Installed – find ELT Future on your home screen"); });
  if (isIOS && !standalone) showInstall(true);
  installBtns.forEach((b) => b.addEventListener("click", async () => {
    if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; showInstall(false); }
    else if (isIOS) toast("Tap the Share button, then “Add to Home Screen”");
  }));
  /* Signed in or not: the Back button can bring back an old copy of a page, and another tab can sign in or out. */
  const signedIn = () => { try { document.documentElement.classList.toggle("is-in", !!localStorage.getItem("prepai-account")); } catch {} };
  addEventListener("pageshow", (e) => { if (e.persisted) signedIn(); });
  addEventListener("storage", signedIn);

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
