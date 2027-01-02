// Builds search-index.json at build time from site.json + text.yml.
// lock: needs signing in. in: the address after signing in, when it is not the same as url.
export const data = { permalink: "search-index.json", eleventyExcludeFromCollections: true };

export function render({ site, text, lessons, pack, course, ethics, quizzes }) {
  const groupTitle = Object.fromEntries(site.groups.map((g) => [g.key, g.title]));
  const docs = [];
  const add = (d) => docs.push(d);

  for (const p of site.pages) {
    add({
      title: p.title,
      url: p.file || p.href,
      section: groupTitle[p.group] + (p.kind === "tool" ? " · Interactive tool" : p.kind === "app" ? " · Live app" : p.kind === "external" ? " · External" : ""),
      text: p.description,
      tags: [p.tag, p.appTitle].filter(Boolean),
      kind: p.kind === "external" ? "link" : p.kind === "hub" ? "page" : p.kind,
      ...(p.signIn && p.file !== "courses.html" && { lock: true }),
      ...(p.members && { members: true }),
    });
  }
  lessons.forEach((l) => add({ title: l.title, url: `ai-lesson-plans.html#${l.id}`, section: `Lesson plan · ${l.level} · ${l.skill}`, text: l.aim, kind: "page", ...(!l.example && { lock: true }) }));
  add({ title: pack.title, url: "ai-lesson-plans.html#free-pdf", lock: true, section: "Free PDF", text: pack.intro, tags: pack.activities.map((a) => a.title), kind: "page" });
  for (const c of [course, ethics, quizzes]) {
    add({ title: c.title, url: c.file, section: "Courses", text: c.card.text, tags: ["Course", "Certificate"], kind: "page" });
    c.modules.forEach((m, i) => add({ title: m.title, url: `${c.start}#${m.id}`, section: `${c.title} · Module ${i + 1}`, text: m.try.text, kind: "page", lock: true }));
  }
  text.lessonPlans.categories.forEach((c) => add({ title: `${c.title} lesson plans`, url: "ai-lesson-plans.html#drive", in: c.href, members: true, section: "AI Lesson Plans · Google Drive", text: c.description, kind: "link" }));
  text.handbooks.forEach((h) => add({ title: `${h.title} (${h.by})`, url: h.href, section: "UNESCO AI Frameworks", text: `For ${h.audience.toLowerCase()}`, kind: "link" }));
  text.articles.forEach((a) => add({ title: a.title, url: a.href, section: "Articles · " + a.badge, text: a.meta, kind: "link" }));
  text.videos.forEach((v) => add({ title: v.title, url: v.href, section: "Videos · " + v.source, text: v.meta, kind: "link" }));
  text.essentials.forEach((r) => add({ title: r.title, url: r.href, section: "Essential Resources", text: r.meta, kind: "link" }));
  text.event.conferences.forEach((c) => add({ title: c.title, url: c.href, section: "Events · " + c.place, text: c.meta, kind: "link" }));
  add({ title: text.event.title, url: "events.html", section: "Events", text: text.event.subtitle, kind: "page" });
  text.team.forEach((m) => add({ title: m.name, url: "about-us.html", section: "About us · Team", text: `${m.role} – ${m.bio}`, kind: "page" }));
  add({ title: "Contact / email", url: `mailto:${site.contact.email}`, section: "Contact", text: site.contact.email, kind: "link" });
  site.social.forEach((s) => add({ title: s.name, url: s.href, section: "Social", text: "", kind: "link" }));
  add({ title: "Classroom Companion chatbot (ChatGPT)", url: "classroom-companion-chatbot.html", in: text.companion.chatbot, lock: true, section: "Projects · Chatbot", text: "Launch the lesson-planner chatbot", kind: "link" });
  return JSON.stringify(docs);
}
