/* Course certificate: the link in the QR code, and the page that checks it (certificate.html).
   The details travel inside the link, after the #, so they never reach a server and nothing is stored.
   The number shows if the details in a link were changed. It is not a secret and cannot prove who took the test. */
(() => {
  const LIMIT = 60;
  const cleanName = (s) => String(s).normalize("NFC").replace(/\s+/g, " ").trim();
  // Letters only, and nothing that could look like a web address.
  const nameOk = (s) => s.length <= LIMIT && /^\p{L}[\p{L}\p{M}'’. -]*$/u.test(s) && !/\.\p{L}{2,}/u.test(s);
  const encode = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const decode = (s) => new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
  const number = async (text) => {
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("Prep AI certificate|" + text))); // the old name stays here: every certificate number depends on it
    const hex = [...hash.slice(0, 4)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    return hex.slice(0, 4) + "-" + hex.slice(4);
  };
  const longDate = (day) => new Date(day + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  // Certificates of the first course have no course name in the link. They stay valid.
  const FIRST = "teachers";
  /** {name, right, total, day: "2026-12-27", course} -> {no, link} */
  const make = async (c) => {
    const text = [c.right, c.total, c.day, c.name, ...(c.course && c.course !== FIRST ? [c.course] : [])].join("|");
    const no = await number(text);
    return { no, link: encode(text) + "." + no.replace("-", "") };
  };
  /** The part after the # -> the details, or null when it is not complete or was changed. */
  const read = async (code) => {
    try {
      const m = /^([\w-]{10,400})\.([0-9A-F]{8})$/.exec(code);
      if (!m) return null;
      const text = decode(m[1]);
      const [right, total, day, name, course = FIRST, more] = text.split("|");
      const no = await number(text);
      const ok = more === undefined && no.replace("-", "") === m[2] && nameOk(name) && cleanName(name) === name
        && /^\d{1,2}$/.test(right) && /^\d{1,2}$/.test(total) && +right <= +total
        && /^20\d\d-\d\d-\d\d$/.test(day) && !Number.isNaN(Date.parse(day));
      return ok ? { right, total, day, name, course, no } : null;
    } catch { return null; }
  };

  /** The certificate on the page -> a PNG of one A4 sheet. A hidden copy gets the A4 layout from main.css (.is-a4),
      then every line, picture and word of it is drawn where the browser put it. Nothing leaves the browser. */
  const picture = async (cert, scale = 2) => {
    const copy = cert.cloneNode(true);
    copy.inert = true;
    // The copy must not answer to the names that the page uses for the real certificate.
    for (const e of [copy, ...copy.querySelectorAll("*")]) for (const a of [...e.attributes]) if (a.name.startsWith("data-cert") || a.name === "href") e.removeAttribute(a.name);
    copy.className = "cr-cert is-a4 is-copy";
    cert.after(copy);
    try {
      await document.fonts.ready;
      const base = copy.getBoundingClientRect();
      const at = (r) => [r.left - base.left, r.top - base.top, r.width, r.height];
      const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(base.width * scale), height: Math.round(base.height * scale) });
      const g = canvas.getContext("2d");
      g.scale(scale, scale);
      g.fillStyle = "#fff"; g.fillRect(0, 0, base.width, base.height);
      for (const e of copy.querySelectorAll("img")) {
        const img = new Image();
        img.src = e.src;
        try { await img.decode(); } catch { continue; }
        const [x, y, w, h] = at(e.getBoundingClientRect()), r = (parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0) / 100 * w;
        g.save();
        if (r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.clip(); }
        g.drawImage(img, x, y, w, h);
        g.restore();
      }
      for (const e of copy.querySelectorAll("*")) {
        const s = getComputedStyle(e), line = parseFloat(s.borderTopWidth);
        if (!line || s.borderTopStyle === "none") continue;
        const [x, y, w] = at(e.getBoundingClientRect());
        g.fillStyle = s.borderTopColor; g.fillRect(x, y, w, line);
      }
      const code = copy.querySelector(".cr-cert-qr svg");
      if (code && code.getBoundingClientRect().width) {
        const [x, y, w] = at(code.getBoundingClientRect()), box = code.viewBox.baseVal;
        g.save();
        g.translate(x, y); g.scale(w / box.width, w / box.width); g.translate(-box.x, -box.y);
        g.fillStyle = getComputedStyle(code).fill;
        g.fill(new Path2D(code.lastElementChild.getAttribute("d")));
        g.restore();
      }
      const words = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT), range = document.createRange();
      for (let n = words.nextNode(); n; n = words.nextNode()) {
        const lines = [];
        let i = 0;
        for (const ch of n.data) {
          range.setStart(n, i); range.setEnd(n, i += ch.length);
          const r = range.getClientRects()[0], last = lines[lines.length - 1];
          if (!r) continue;
          if (last && Math.abs(r.top - last.top) < r.height / 2) { last.text += ch; last.left = Math.min(last.left, r.left); }
          else lines.push({ text: ch, left: r.left, top: r.top });
        }
        const s = getComputedStyle(n.parentElement);
        g.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        if ("letterSpacing" in g) g.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing;
        g.fillStyle = s.color; g.textBaseline = "alphabetic"; g.textAlign = "left";
        for (const l of lines) if (l.text.trim()) g.fillText(l.text.trimEnd(), l.left - base.left, l.top - base.top + g.measureText("x").fontBoundingBoxAscent);
      }
      return await new Promise((ok, no) => canvas.toBlob((b) => b ? ok(b) : no(new Error("no picture")), "image/png"));
    } finally { copy.remove(); }
  };
  window.PrepCertificate = { cleanName, nameOk, longDate, make, picture };

  /* ---------- certificate.html ---------- */
  const page = document.querySelector("[data-check]");
  if (!page) return;
  const courses = JSON.parse(page.dataset.check);
  const show = async () => {
    const code = location.hash.slice(1);
    let c = code ? await read(code) : null;
    if (c && !Object.hasOwn(courses, c.course)) c = null;
    page.querySelectorAll("[data-check-view]").forEach((v) => { v.hidden = v.dataset.checkView !== (c ? "ok" : code ? "bad" : "none"); });
    if (!c) return;
    const put = (k, v) => { page.querySelector(`[data-check-${k}]`).textContent = v; };
    put("name", c.name); put("course", courses[c.course]); put("score", `${c.right} of ${c.total}`); put("date", longDate(c.day)); put("no", c.no);
  };
  addEventListener("hashchange", show);
  show();
})();
