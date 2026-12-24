// One small calendar file per workshop: workshops/<id>.ics ("Add to my calendar").
export const data = {
  pagination: { data: "workshops", size: 1, alias: "w" },
  permalink: ({ w }) => `workshops/${w.id}.ics`,
  eleventyExcludeFromCollections: true,
};

const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const ymd = (d) => d.replace(/-/g, "");
const nextDay = (d) => new Date(Date.parse(d + "T00:00:00Z") + 864e5).toISOString().slice(0, 10);
// Calendar files need lines of at most 75 bytes; longer ones continue on the next line after a space.
const fold = (line) => {
  const out = []; let cur = "", n = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (n + b > 73) { out.push(cur); cur = " "; n = 1; }
    cur += ch; n += b;
  }
  return [...out, cur].join("\r\n");
};

export function render({ w, site }) {
  const when = w.utcStart
    ? [`DTSTART:${w.utcStart}`, `DTEND:${w.utcEnd}`]
    : [`DTSTART;VALUE=DATE:${ymd(w.day)}`, `DTEND;VALUE=DATE:${ymd(nextDay(w.lastDay || w.day))}`];
  const about = [w.about, ...(w.sessions || []).map((s) => `${s.title} (${s.when})`), `${site.url}/workshops.html`].join("\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Prep AI//Workshops//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${w.id}@eltfuture.com`, `DTSTAMP:${ymd(w.day)}T000000Z`, ...when,
    `SUMMARY:${esc(w.title)}`, `LOCATION:${esc(w.place)}`, `DESCRIPTION:${esc(about)}`, `URL:${site.url}/workshops.html`,
    "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
}
