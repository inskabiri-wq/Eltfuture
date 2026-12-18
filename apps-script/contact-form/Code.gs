/**
 * Prep AI website – contact form (eltfuture.com, home page "Let's work together").
 *
 * The form posts here; this script emails the message to TO, with the visitor's
 * address as Reply-To. Nothing is stored: no sheet, no log of messages.
 *
 * Deploy once: Deploy > New deployment > Web app
 *   Execute as: Me    Who has access: Anyone
 * Then put the Web app URL (ends in /exec) in src/_data/site.json -> contact.formEndpoint.
 */
const TO = "akabiriaslifar@fsm.edu.tr";
const TOPICS = ["AI training or a workshop", "Using our tools", "Working together", "Something else"];
const MAX_PER_HOUR = 20;   // all visitors together; stops a flood of spam
const MIN_SECONDS = 3;     // faster than a person can fill the form = a bot

function doGet() {
  return json_({ ok: true, service: "Prep AI contact form" });
}

function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    const line = (v, max) => String(v || "").replace(/[\u0000-\u001F\u007F]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
    const text = (v, max) => String(v || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);

    // Bots: the hidden "website" field is filled in, or the form was sent too fast.
    // Answer "ok" so they don't retry, but send nothing.
    if (line(p.website, 200) || Number(p.seconds || 0) < MIN_SECONDS) return json_({ ok: true });

    const name = line(p.name, 100);
    const email = line(p.email, 200);
    const org = line(p.org, 150);
    const topic = TOPICS.indexOf(p.topic) >= 0 ? p.topic : "Something else";
    const message = text(p.message, 3000);
    if (!name || !message || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
      return json_({ ok: false, error: "missing" });
    }

    const cache = CacheService.getScriptCache();
    const key = "sent-" + Utilities.formatDate(new Date(), "UTC", "yyyyMMddHH");
    const count = Number(cache.get(key) || 0);
    if (count >= MAX_PER_HOUR) return json_({ ok: false, error: "busy" });
    cache.put(key, String(count + 1), 3700);

    const lines = ["Name: " + name, "Email: " + email];
    if (org) lines.push("School or organisation: " + org);
    lines.push("Topic: " + topic, "", message, "", "--", "Sent from the contact form on eltfuture.com. Press Reply to answer " + name + ".");

    MailApp.sendEmail({
      to: TO,
      replyTo: email,
      name: "Prep AI website",
      subject: "Prep AI website: " + topic + " (" + name + ")",
      body: lines.join("\n"),
    });
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: "server" });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
