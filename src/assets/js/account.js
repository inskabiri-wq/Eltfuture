/* The account: Google sign-in and one record for each person in Firebase (rules: firebase/firestore.rules).
   Runs on account.html and on every page that needs signing in. Nothing here contacts Google
   before somebody presses "Sign in with Google" or is already signed in. On Safari the pages with that button
   load Google's sign-in first, because Safari blocks windows that open too late. */
const config = JSON.parse(document.getElementById("account-config").textContent);
const page = document.querySelector("[data-account]");
const gate = document.querySelector("[data-ac-gate]"); // the sign-in part of a page
const FLAG = "prepai-account";      // the id of the person who is signed in on this browser
const ME = "prepai-me";             // their name, email and saved plans: pages open with these at once, then the account is checked
const store = {
  get(key, box = localStorage) { try { return box.getItem(key); } catch { return null; } },
  set(key, value, box = localStorage) { try { box.setItem(key, value); } catch {} },
  del(key, box = localStorage) { try { box.removeItem(key); } catch {} },
};

/* ---------- Progress: what this browser has + what the account has ---------- */
const DAY = /^20\d\d-\d\d-\d\d$/;
const clean = (raw, course) => {
  const c = raw && typeof raw === "object" ? raw : {}, ids = course.modules.map((m) => m[0]);
  const out = { done: ids.filter((id) => Array.isArray(c.done) && c.done.includes(id)) };
  const p = c.passed;
  if (p && Number.isInteger(p.right) && Number.isInteger(p.total) && DAY.test(p.day)) out.passed = { right: p.right, total: p.total, day: p.day };
  return out;
};
const better = (a, b) => !a ? b : !b ? a : a.right !== b.right ? (a.right > b.right ? a : b) : (a.day <= b.day ? a : b);
const merge = (a, b, course) => {
  const x = clean(a, course), y = clean(b, course), passed = better(x.passed, y.passed);
  return { done: course.modules.map((m) => m[0]).filter((id) => x.done.includes(id) || y.done.includes(id)), ...(passed && { passed }) };
};
const local = (course) => { try { return JSON.parse(store.get(course.storage)); } catch { return null; } };
const mergeAll = (remote) => Object.fromEntries(config.courses.map((c) => [c.id, merge(remote?.[c.id], local(c), c)]));
const toBrowser = (courses) => config.courses.forEach((c) => {
  const s = courses[c.id];
  if (s.done.length || s.passed) store.set(c.storage, JSON.stringify(s));
});
let who = store.get(FLAG);
const longDate = (day) => new Date(day + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const mark = (id) => { who = id; document.documentElement.classList.toggle("is-in", !!id); }; // the header, the course and the plans follow the class
let owner = false; // the person who runs the website. It only shows a button: the database refuses everybody else.
const forget = () => { config.courses.forEach((c) => store.del(c.storage)); store.del(FLAG); store.del(ME); owner = false; mark(null); };
const signedIn = () => !!user && !!me && store.get(FLAG) === user.uid;
const remember = () => { if (signedIn()) store.set(ME, JSON.stringify({ id: user.uid, name: me.name, email: me.email, plans: me.plans, owner })); }; // never after signing out
const remembered = () => {
  try {
    const m = JSON.parse(store.get(ME));
    if (!m || m.id !== store.get(FLAG) || !m.name || typeof m.name !== "string" || typeof m.email !== "string" || !Array.isArray(m.plans)) return null;
    owner = m.owner === true;
    return { name: m.name, email: m.email, plans: m.plans, courses: mergeAll() };
  } catch { return null; }
};
// The Back button can bring back an old copy of the page, and another tab can sign in or out.
addEventListener("pageshow", (e) => { if (e.persisted && store.get(FLAG) !== who) location.reload(); });
addEventListener("storage", (e) => { if ((e.key === FLAG || e.key === null) && store.get(FLAG) !== who) location.reload(); });

/* ---------- Firebase ---------- */
let fb, auth, db, user = null, me = null;
const start = async () => {
  if (auth) return;
  fb = await import(config.sdk);
  const app = fb.initializeApp(config.firebase);
  auth = fb.initializeAuth(app, {
    persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence],
    ...((page || gate) && { popupRedirectResolver: fb.browserPopupRedirectResolver }),
  });
  db = fb.getFirestore(app);
  await auth.authStateReady();
};
const problem = (err) => {
  const code = String(err?.code || "");
  if (/popup-closed|cancelled-popup|user-cancelled/.test(code)) return "";
  if (/popup-blocked/.test(code)) return "Your browser blocked the Google window. Please allow pop-ups for this website and try again.";
  if (/user-mismatch/.test(code)) return "Please choose the Google account that you are signed in with.";
  if (/network|unavailable/.test(code) || !navigator.onLine) return "There is no internet connection. Please try again later.";
  return "That did not work. Please try again.";
};
const google = () => { const g = new fb.GoogleAuthProvider(); g.setCustomParameters({ prompt: "select_account" }); return g; };
const record = () => fb.doc(db, "users", user.uid);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const write = async (change) => {
  await fb.updateDoc(record(), { ...change, email: user.email, updated: fb.serverTimestamp() });
  Object.assign(me, change);
  remember();
};
/** The person's record, together with the progress of this browser. null: there is no record (deleted on another device). */
const open = async (isNew) => {
  const snap = await fb.getDoc(record());
  if (!snap.exists() && !isNew) return null;
  if (store.get(FLAG) && store.get(FLAG) !== user.uid) forget(); // progress of somebody else
  const old = snap.exists() ? snap.data() : null, courses = mergeAll(old?.courses);
  if (old) {
    me = { ...old, plans: Array.isArray(old.plans) ? old.plans : [] };
    if (!config.courses.every((c) => same(courses[c.id], clean(old.courses?.[c.id], c)))) await write({ courses: { ...old.courses, ...courses } });
  } else {
    const name = String(user.displayName || "").normalize("NFC").replace(/\s+/g, " ").trim().slice(0, 60) || "Teacher";
    me = { name, email: user.email, courses, plans: [] };
    await fb.setDoc(record(), { ...me, created: fb.serverTimestamp(), updated: fb.serverTimestamp() });
    me.isNew = true;
  }
  me.courses = { ...me.courses, ...courses };
  store.set(FLAG, user.uid);
  mark(user.uid);
  remember();
  toBrowser(courses);
  return me;
};
const sync = async () => {
  const courses = mergeAll(me.courses);
  if (config.courses.every((c) => same(courses[c.id], clean(me.courses[c.id], c)))) return;
  await write({ courses: { ...me.courses, ...courses } });
};
/** Signed in on this browser before: opens the record without asking. */
const resume = async () => {
  await start();
  user = auth.currentUser;
  if (user && await open(false)) return true;
  if (user) await fb.signOut(auth);
  user = null;
  forget();
  return false;
};

/* ---------- Comments (partials/comments.njk) ----------
   voices/{page}_{person}: what somebody wrote. Only that person and the owner can read it.
   comments/{page}: the comments that are on the website, { c: { id: { name, job, text, day } } }. Everybody can read it. */
const voice = (where, id = user.uid) => fb.doc(db, "voices", `${where}_${id}`);
/** What the owner should look at before a comment goes on the website. Only a help: it cannot see everything. */
const STRONG = new TextDecoder().decode(Uint8Array.from(atob("ZnVjayBzaGl0IGJpdGNoIGJhc3RhcmQgYXNzaG9sZSBjdW50IGRpY2sgc2x1dCB3aG9yZSBuaWdnIGZhZ2cgcmV0YXJkIGlkaW90IG1vcm9uIHN0dXBpZCBwb3JuIG5hemkgcmFwZSBraWxsIGFtayBhcSBvcm9zcHUgcGnDpyBzaWt0aXIgc2lrZXkgeWFycmFrIGfDtnQgaWJuZSBrYWhwZSDFn2VyZWZzaXogZ2VyaXpla2FsxLEgc2FsYWsgYXB0YWwgcGV6ZXZlbms="), (c) => c.charCodeAt(0))).split(" ");
const USUAL = /^(I|I'm|I've|I'll|I'd|OK|AI|ChatGPT|Claude|Google|LinguaLab|ELT|EFL|ESL|IELTS|TOEFL|CEFR|CELTA|DELTA|PDF|QR|[ABC][12]\+?|English|Turkish|British|American|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December)$/;
const doubts = ({ name, job, text }) => {
  const all = [name, job, text].join("\n"), words = all.toLocaleLowerCase("tr").replace(/ı/g, "i").match(/[\p{L}\p{M}]+/gu) || [], found = [];
  if (words.some((w) => STRONG.some((x) => { const y = x.replace(/ı/g, "i"); return y.length < 4 ? w === y : w.startsWith(y); }))) found.push("a rude word");
  if (/https?:|www\.|\b[\w-]+\.(com|net|org|edu|info|io|co|me|tr|ru|app|site|xyz)\b/i.test(all)) found.push("a link");
  if (/\S@\S/.test(all)) found.push("an email address");
  if (/(\d[\s().+-]*){8,}/.test(all)) found.push("a phone number");
  // A capital letter in the middle of a sentence: a person, a school or a company.
  const names = [...new Set([...text.matchAll(/[\p{Ll}\d,;:)"'’] +(\p{Lu}[^\s.,;:!?)"]*(?: +\p{Lu}[^\s.,;:!?)"]*)*)/gu)].flatMap((m) => m[1].split(/ +/)).map((w) => w.replace(/['’]s?$/, "")).filter((w) => !USUAL.test(w.replace("’", "'"))))];
  if (names.length) found.push(`maybe a name (${names.slice(0, 4).join(", ")})`);
  return found;
};
/** Takes a comment off the website and deletes it, or only takes it off (`keep`). Both happen together or not at all. */
const endComment = async (ref, { page: where, shown }, keep) => {
  const both = fb.writeBatch(db);
  if (shown) both.update(fb.doc(db, "comments", where), { [`c.${shown}`]: fb.deleteField() });
  if (keep) both.update(ref, { shown: "" }); else both.delete(ref);
  await both.commit();
};
/** Deletes the person's own comment on a page. */
const dropComment = async (where) => {
  const snap = await fb.getDoc(voice(where));
  if (snap.exists()) await endComment(voice(where), snap.data());
};
/** The form on a page. `account`: opens the account, false when nobody is signed in. Returns what to call after signing in. */
const commentForm = (box, account) => {
  const $ = (s) => box.querySelector(s), form = $("[data-cm-form]"), mine = $("[data-cm-mine]"), msg = $("[data-cm-msg]"), where = box.dataset.comments;
  const tidy = (n) => form.elements[n].value.normalize("NFC").replace(/[^\S\n]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
  const paint = (c) => {
    form.hidden = !!c;
    mine.hidden = !c;
    if (!c) { form.elements.name.value ||= me.name.split(" ")[0]; return; }
    $("[data-cm-state]").textContent = c.shown ? "Your comment is on the website." : "Thank you. We read your comment first. Then everybody can see it here.";
    $("[data-cm-text]").textContent = c.text;
  };
  const busy = async (button, work) => {
    msg.textContent = "";
    button.disabled = true;
    try { if (!(await account())) throw 0; await work(); } catch (err) { msg.textContent = problem(err); }
    button.disabled = false;
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const c = { page: where, name: tidy("name"), job: tidy("job"), text: tidy("text") };
    if (!c.name || c.text.length < 10) { msg.textContent = "Please write your name and a few words more."; return; }
    busy(form.querySelector("button"), async () => {
      await fb.setDoc(voice(where), { ...c, created: fb.serverTimestamp() });
      form.reset();
      paint(c);
      $("[data-cm-state]").focus({ preventScroll: true });
    });
  });
  $("[data-cm-delete]").addEventListener("click", (e) => busy(e.currentTarget, async () => {
    await dropComment(where);
    paint(null);
    msg.textContent = "Your comment is deleted.";
  }));
  return async () => {
    try {
      if (!(await account())) return;
      const snap = await fb.getDoc(voice(where));
      paint(snap.exists() ? snap.data() : null);
    } catch (err) { msg.textContent = problem(err); }
  };
};

/** The "Sign in with Google" button of a page: signs in, opens the record, then calls `done`. */
const signInButton = (done) => {
  const button = document.querySelector("[data-ac-in]"), msg = document.querySelector("[data-ac-msg]");
  // Google refuses to open inside the browser of another app.
  if (/FBAN|FBAV|Instagram|LinkedInApp|; wv\)/.test(navigator.userAgent)) msg.textContent = "If Google does not open here, please open this page in Chrome or Safari.";
  // The installed app on an iPhone keeps its own sign-in, apart from Safari.
  else if (navigator.standalone) msg.textContent = "If the Google window does not come back here, please use eltfuture.com in Safari.";
  button.addEventListener("click", async () => {
    msg.textContent = "";
    button.disabled = true;
    try {
      if (!auth) await start();
      user = (await fb.signInWithPopup(auth, google())).user;
      await open(true);
      await done();
    } catch (err) {
      msg.textContent = problem(err);
      if (user && !me) { user = null; fb.signOut(auth).catch(() => {}); }
    }
    button.disabled = false;
  });
  if (auth) return;
  button.disabled = true;
  start().catch(() => { msg.textContent = problem(); }).finally(() => { button.disabled = false; });
};

/* ---------- Files that only signed-in people can get (collection "files", up to 1 MB) ---------- */
const TYPES = { pdf: "application/pdf", md: "text/markdown" }; // the activities PDF and the lesson planner
const saveFile = async ({ name, data }) => {
  const type = TYPES[String(name).split(".").pop().toLowerCase()] || "application/octet-stream";
  const file = new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], name, { type });
  // The installed app on an iPhone has no downloads: the share window can save the file or open it.
  if (navigator.standalone && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); } catch (err) { if (err.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};

/* ---------- Every page that needs signing in, except account.html ---------- */
const elsewhere = async () => {
  document.querySelector("[data-sub-step]")?.addEventListener("submit", (e) => { e.currentTarget.querySelector("[data-sub-note]").textContent = "Substack opens in a new tab. Please finish there, then come back for step 3."; });
  const known = !!store.get(FLAG);
  const frames = () => document.querySelectorAll("iframe[data-ac-src]").forEach((f) => { f.src = f.dataset.acSrc; f.removeAttribute("data-ac-src"); });
  if (known) frames();
  // A link to something behind the lock, for example from the search: show the sign-in part instead of the top of the page.
  else if (gate && location.hash.length > 1) {
    const wanted = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (wanted?.closest("[data-ac-locked]")) gate.scrollIntoView();
  }
  const buttons = [...document.querySelectorAll("[data-save-plan]")];
  const paint = () => buttons.forEach((b) => {
    const on = !!me && me.plans.includes(b.dataset.savePlan);
    if (b.getAttribute("aria-pressed") === String(on)) return;
    b.setAttribute("aria-pressed", String(on));
    b.querySelector("span").textContent = on ? "Saved" : "Save this plan";
  });
  const fillEmail = () => { const email = document.querySelector("#sub-email"); if (email && !email.value) email.value = me.email; };
  me = remembered();
  if (me) { paint(); fillEmail(); }
  const isCourse = !!document.querySelector("[data-course]");
  let failed = false; // no internet: a page that is already open stays open
  let ready = known && (isCourse || buttons.length || gate) ? resume().catch(() => { failed = true; return false; }) : Promise.resolve(false);
  buttons.forEach((b) => b.addEventListener("click", async () => {
    b.disabled = true;
    const id = b.dataset.savePlan;
    try { if (!(await ready)) throw 0; await write({ plans: me.plans.includes(id) ? me.plans.filter((x) => x !== id) : [...me.plans, id] }); }
    catch { b.querySelector("span").textContent = "Not saved. Try again."; b.disabled = false; return; }
    paint();
    b.disabled = false;
  }));
  document.querySelectorAll("[data-ac-file]").forEach((b) => b.addEventListener("click", async () => {
    const note = (b.closest("[data-ac-file-box]") || document).querySelector("[data-ac-file-msg]");
    b.disabled = true;
    note.textContent = "One moment.";
    try {
      if (!(await ready)) throw 0;
      const file = await fb.getDoc(fb.doc(db, "files", b.dataset.acFile));
      note.textContent = file.exists() ? "" : "The file is not here yet. Please try again later.";
      if (file.exists()) await saveFile(file.data());
    } catch (err) { note.textContent = problem(err); }
    b.disabled = false;
  }));
  /* Comments: the account opens when somebody scrolls near them, on pages that do not need it before. */
  const box = document.querySelector("[data-comments]");
  let late = null;
  const comments = box && commentForm(box, async () => (await ready) || (!gate && !!store.get(FLAG) && (late ??= resume().catch((err) => { late = null; throw err; }))));
  if (box && known) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); comments(); } }, { rootMargin: "500px" });
    io.observe(box);
  }
  const course = () => {
    dispatchEvent(new CustomEvent("prep:account", { detail: { name: me.name } }));
    let wait;
    addEventListener("prep:progress", () => { clearTimeout(wait); wait = setTimeout(() => sync().catch(() => {}), 300); });
    sync().catch(() => {}); // something finished while the record was opening
  };
  const opened = () => {
    paint();
    if (isCourse) course();
    fillEmail();
  };
  if (await ready) return opened();
  if (!failed) me = null;
  if (gate && !failed) signInButton(() => { // also when the account was deleted on another device
    ready = Promise.resolve(true);
    frames();
    opened();
    comments?.();
    dispatchEvent(new Event("prep:unlocked"));
    document.querySelector("[data-next-step]")?.scrollIntoView({ block: "center" }); // Start here: on to step 2
  });
};

/* ---------- account.html ---------- */
const accountPage = async () => {
  const $ = (s) => document.querySelector(s);
  const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); e.append(...kids); return e; };
  const icon = (name) => $(`[data-ac-icon="${name}"]`).content.cloneNode(true);
  const lessons = JSON.parse($("#ac-lessons").textContent);
  const msg = $("[data-ac-msg]"), dialog = $("[data-ac-dialog]");
  const say = (text = "", where = msg) => { where.textContent = text; };
  let shown = "", painted = "";
  const view = (name) => { shown = name; page.dataset.ready = ""; page.querySelectorAll("[data-ac-view]").forEach((v) => { v.hidden = v.dataset.acView !== name; }); };
  /** Opens the record once. false: nobody is signed in any more. No internet: throws, and the next call tries again. */
  let opening = null;
  const opened = () => (opening ??= resume().catch((err) => { opening = null; throw err; }));

  const row = (title, text, middle, button) => el("div", { class: middle ? "ac-row" : "ac-row two" }, el("div", {}, el("h3", {}, title), el("p", {}, text)), ...(middle ? [middle] : []), button);
  const showMain = () => {
    const facts = config.courses.map((c) => ({ c, s: clean(me.courses[c.id], c) }));
    // The same as before: leave the page alone, so nothing flashes.
    const now = JSON.stringify([!!me.isNew, me.name, me.email, me.plans, facts.map((f) => f.s)]);
    if (now === painted) return;
    painted = now;
    const finished = facts.filter((f) => f.s.passed).length, started = facts.filter((f) => !f.s.passed && f.s.done.length).length;
    const courses = (n) => n === 1 ? "one course" : `${n} courses`;
    $("[data-ac-hello]").textContent = me.isNew ? "Welcome," : "Welcome back,";
    $("[data-ac-first]").textContent = me.name.split(" ")[0];
    $("[data-ac-lead]").textContent = finished && started ? `You have finished ${courses(finished)} and started ${started === 1 ? "another" : started + " more"}.`
      : finished ? `You have finished ${courses(finished)}.` : started ? `You have started ${courses(started)}.` : "Choose a course and start whenever you like.";
    $("[data-ac-courses]").replaceChildren(...facts.map(({ c, s }) => {
      const n = s.done.length, all = c.modules.length, next = c.modules.find((m) => !s.done.includes(m[0]));
      const bar = el("div", { class: "ac-prog" }, el("span", {}, el("b", {}, `${n} of ${all}`), " modules finished"), el("div", { class: "ac-bar", "aria-hidden": "true" }, el("i", { style: `width:${Math.round((100 * n) / all)}%` })));
      const text = s.passed ? `Finished on ${longDate(s.passed.day)}` : !n ? "Not started yet" : next ? `Next: ${next[1]}` : "Next: the final test";
      const button = s.passed ? el("a", { class: "btn btn-cyan", href: `${c.start}#final-test` }, icon("download"), " Certificate")
        : el("a", { class: "btn btn-ink", href: n ? `${c.start}#${next ? next[0] : "final-test"}` : c.file }, n ? "Continue " : "Start ", icon("arrow"));
      button.setAttribute("aria-label", `${button.textContent.trim()}: ${c.title}`);
      // Straight to the certificate, without the "Before you start" window.
      if (s.passed) button.addEventListener("click", () => store.set(`${c.storage}-notice`, "1", sessionStorage));
      return row(c.title, text, bar, button);
    }));
    const plans = me.plans.filter((id) => Object.hasOwn(lessons, id));
    $("[data-ac-plans]").replaceChildren(...(plans.length
      ? plans.map((id) => row(lessons[id][0], lessons[id][1], null, el("a", { class: "btn btn-outline", href: `ai-lesson-plans.html#${id}`, "aria-label": `Open: ${lessons[id][0]}` }, "Open")))
      : [el("p", { class: "ac-none" }, "You have not saved a plan yet. ", el("a", { href: "ai-lesson-plans.html#plans" }, "See the lesson plans"))]));
    const email = $("#sub-email");
    if (email && !email.value) email.value = me.email;
  };
  const showSettings = () => {
    $("#ac-name").value = me.name;
    $("[data-ac-email]").textContent = `${me.email} (you sign in with this Google account)`;
    say("", $("[data-ac-name-note]"));
  };
  /* Only for the person who runs the website: the rules refuse everybody else. */
  /* Comments: the owner decides what is on the website. */
  const titles = Object.fromEntries(config.comments), voicesNote = $("[data-ac-voices-note]");
  const voices = async () => (await fb.getDocs(fb.query(fb.collection(db, "voices"), fb.limit(500)))).docs.map((d) => ({ ...d.data(), id: d.id, at: d.data().created.toDate() })).sort((a, b) => b.at - a.at);
  const countNew = async () => {
    const n = (await voices()).filter((v) => !v.shown).length;
    $("[data-ac-new]").textContent = n ? ` (${n} new)` : "";
  };
  const showVoices = async () => {
    voicesNote.textContent = "The comments are opening.";
    try {
      const all = await voices(), fresh = all.filter((v) => !v.shown).length;
      voicesNote.textContent = !all.length ? "Nobody has written a comment yet." : fresh ? `${fresh === 1 ? "One comment is" : `${fresh} comments are`} waiting for you.` : "No new comments.";
      $("[data-ac-new]").textContent = fresh ? ` (${fresh} new)` : "";
      $("[data-ac-voices]").replaceChildren(...[...all.filter((v) => !v.shown), ...all.filter((v) => v.shown)].map((v) => {
        const button = (text, cls, work) => {
          const b = el("button", { type: "button", class: `btn ${cls}` }, text);
          b.addEventListener("click", async () => {
            b.disabled = true;
            try { await work(); await showVoices(); } catch (err) { voicesNote.textContent = problem(err); b.disabled = false; }
          });
          return b;
        };
        const ref = fb.doc(db, "voices", v.id), pub = fb.doc(db, "comments", v.page);
        const putOn = async () => {
          const id = "c" + [...crypto.getRandomValues(new Uint8Array(6))].map((x) => x.toString(16).padStart(2, "0")).join(""), both = fb.writeBatch(db);
          both.update(ref, { shown: id });
          both.set(pub, { c: { [id]: { name: v.name, job: v.job, text: v.text, day: v.at.toLocaleDateString("en-CA") } } }, { merge: true });
          await both.commit();
        };
        const off = () => endComment(ref, v, true), remove = () => endComment(ref, v);
        return el("div", { class: "ac-row ac-voice" },
          el("div", {}, el("h3", {}, titles[v.page] || v.page), el("p", { class: "cm-text" }, v.text), ...(doubts(v).length ? [el("p", { class: "ac-check" }, `Please check: ${doubts(v).join(", ")}.`)] : []), el("p", {}, `${[v.name, v.job, longDate(v.at.toLocaleDateString("en-CA"))].filter(Boolean).join(" · ")}`)),
          el("div", { class: "ac-top" }, v.shown ? button("Take it off", "btn-outline", off) : button("Put on the website", "btn-ink", putOn), button("Delete", "btn-outline", remove)));
      }));
    } catch (err) { voicesNote.textContent = /permission/.test(String(err?.code)) ? "The database does not allow comments yet. Please publish the new rules in Firebase first." : problem(err); }
  };
  const showAccounts = async () => {
    const count = $("[data-ac-count]");
    count.textContent = "The list is opening.";
    try {
      if (!(await opened())) return;
      showVoices();
      const max = 1000, all = await fb.getDocs(fb.query(fb.collection(db, "users"), fb.limit(max)));
      const rows = all.docs.map((d) => ({ ...d.data(), day: d.data().created.toDate() })).sort((a, b) => b.day - a.day);
      const state = (who, c) => {
        const s = clean(who.courses?.[c.id], c);
        return s.passed ? `Finished, ${s.passed.right} of ${s.passed.total}, ${longDate(s.passed.day)}` : s.done.length ? `${s.done.length} of ${c.modules.length} modules` : "Not started";
      };
      $("[data-ac-list]").replaceChildren(...rows.map((who) => el("tr", {}, ...[who.name, who.email, who.day.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), ...config.courses.map((c) => state(who, c))].map((t) => el("td", {}, String(t))))));
      $("[data-ac-copy]").hidden = false;
      count.textContent = rows.length === 1 ? "One person has an account." : `${rows.length === max ? "More than " : ""}${rows.length} people have an account. The newest is first.`;
    } catch (err) { count.textContent = problem(err); }
    fileState();
  };
  /* Files for signed-in people: the owner puts them into the database here (the activities PDF, the lesson planner). */
  const uploads = [...document.querySelectorAll("[data-ac-upload]")];
  const noteOf = (upload) => upload.closest(".ac-row").querySelector("[data-ac-upload-note]");
  const fileState = () => uploads.forEach(async (upload) => {
    const fileNote = noteOf(upload);
    try {
      const file = await fb.getDoc(fb.doc(db, "files", upload.dataset.acUpload));
      fileNote.textContent = file.exists() ? `In the database since ${file.data().updated.toDate().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. Signed-in people can get it.` : "Not in the database yet.";
    } catch { fileNote.textContent = "The database does not allow files yet. Please publish the new rules in Firebase first."; }
  });
  uploads.forEach((upload) => upload.addEventListener("change", async () => {
    const file = upload.files[0], fileNote = noteOf(upload), ending = upload.dataset.name.split(".").pop().toLowerCase();
    if (!file) return;
    upload.disabled = true;
    fileNote.textContent = "One moment.";
    try {
      if (!file.name.toLowerCase().endsWith("." + ending)) throw ending === "pdf" ? "Please choose a PDF file." : `Please choose the .${ending} file.`;
      if (file.size > 700000) throw "This file is too big. It can have up to 700 KB.";
      const bytes = new Uint8Array(await file.arrayBuffer());
      let text = "";
      for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
      await fb.setDoc(fb.doc(db, "files", upload.dataset.acUpload), { name: upload.dataset.name, data: btoa(text), updated: fb.serverTimestamp() });
      await fileState();
    } catch (err) {
      fileNote.textContent = typeof err === "string" ? err : /permission/.test(String(err?.code)) ? "The database does not allow files yet. Please publish the new rules in Firebase first." : problem(err);
    }
    upload.value = "";
    upload.disabled = false;
  }));
  /* The whole table as text for Excel, Google Sheets or an email. A cell never starts with = + - @, because a spreadsheet would run it as a formula. */
  $("[data-ac-copy]").addEventListener("click", async (e) => {
    const button = e.currentTarget, cell = (c) => c.textContent.replace(/\s+/g, " ").trim().replace(/^[=+\-@]/, "'$&");
    const text = [...$("[data-ac-list]").closest("table").rows].map((row) => [...row.cells].map(cell).join("\t")).join("\n");
    let done = true;
    try { await navigator.clipboard.writeText(text); } catch {
      const box = el("textarea", { readonly: "" });
      box.value = text;
      document.body.append(box);
      box.select();
      try { done = document.execCommand("copy"); } catch { done = false; }
      box.remove();
    }
    button.textContent = done ? "Copied" : "Copying did not work";
    setTimeout(() => { button.textContent = "Copy the list"; }, 2500);
  });
  const show = (jump) => {
    if (!me) return opening ? undefined : view("out");
    const name = location.hash === "#settings" ? "settings" : location.hash === "#accounts" && owner ? "accounts" : "main";
    // The list and the settings load when they open, not again while somebody reads or types.
    if (name === "main" || name !== shown) ({ settings: showSettings, accounts: showAccounts, main: showMain })[name]();
    view(name);
    $("[data-ac-owner]").hidden = !owner;
    if (jump) scrollTo(0, 0);
  };
  addEventListener("hashchange", () => show(true));

  const enter = async () => {
    opening = Promise.resolve(true);
    const isOwner = await fb.getDoc(fb.doc(db, "admins", user.uid)).then((d) => d.exists(), () => owner);
    if (!signedIn()) return; // signed out in the meantime
    owner = isOwner;
    remember();
    show();
    if (owner && shown !== "accounts") countNew().catch(() => {});
  };
  /** Shows what this browser remembers, then checks the account and changes only what is different. */
  const refresh = async () => {
    me = remembered();
    opening = null;
    const checked = opened();
    if (me) show();
    try {
      if (await checked) return await enter();
      me = opening = null;
      view("out");
    } catch {
      if (me) return; // no internet: the page stays open
      view("out");
      say("Your account could not be opened. Please check your internet connection and load the page again.");
    }
  };
  // Back to this page: a course or a saved plan may have changed.
  addEventListener("pageshow", (e) => { if (e.persisted && me && store.get(FLAG) === who) refresh(); });

  $("[data-ac-out]").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      if (!(await opened())) return;
      await sync(); // nothing may be lost, because the copy in this browser goes too
      await fb.signOut(auth);
      forget();
      location.replace("account.html");
    } catch { b.textContent = "Not signed out. Try again."; b.disabled = false; }
  });
  $("[data-ac-name-form]").addEventListener("submit", async (e) => {
    e.preventDefault();
    const cert = window.PrepCertificate, note = $("[data-ac-name-note]"), name = cert.cleanName($("#ac-name").value);
    if (!cert.nameOk(name)) return say("Please use only letters, spaces and these signs: - ' .", note);
    try { if (!(await opened())) return; await write({ name }); $("#ac-name").value = name; say("Saved.", note); } catch (err) { say(problem(err), note); }
  });
  $("[data-ac-delete]").addEventListener("click", () => { say("", $("[data-ac-dialog-msg]")); dialog.showModal(); });
  $("[data-ac-delete-no]").addEventListener("click", () => dialog.close());
  $("[data-ac-delete-yes]").addEventListener("click", async (e) => {
    const b = e.currentTarget, note = $("[data-ac-dialog-msg]");
    b.disabled = true;
    say("", note);
    try {
      if (!(await opened())) return dialog.close();
      // Google wants a sign-in from the last five minutes before an account can be deleted.
      if (Date.now() - Date.parse(user.metadata.lastSignInTime) > 4 * 60000) await fb.reauthenticateWithPopup(user, google());
      await Promise.all(config.comments.map(([where]) => dropComment(where)));
      await fb.deleteDoc(record());
      await fb.deleteUser(user);
      user = me = opening = null;
      forget();
      dialog.close();
      history.replaceState(null, "", "account.html");
      show();
      say("Your account is deleted.");
      scrollTo(0, 0);
    } catch (err) { say(problem(err), note); }
    b.disabled = false;
  });

  // From "Sign in to write" on a page with comments: back to it after signing in.
  const next = store.get("prepai-next", sessionStorage);
  store.del("prepai-next", sessionStorage);
  if (store.get(FLAG)) await refresh();
  signInButton(async () => {
    if (config.comments.some(([where]) => where === next)) return location.assign(`${next}.html#comments`);
    await enter();
    scrollTo(0, 0);
  });
};

if (page) accountPage(); else elsewhere();
