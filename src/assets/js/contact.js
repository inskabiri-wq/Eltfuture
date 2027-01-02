/* Contact form on the home page ([data-contact-form]).
   - No endpoint set: "Send with Gmail" opens Gmail's compose window with the message filled in;
     "Use another email app" opens the visitor's own email app (mailto) with the same text.
   - Endpoint set (site.contact.formEndpoint, a Google Apps Script web app): the message is posted there
     and the script emails it to us. Nothing is stored on this website either way. */
(() => {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;
  const to = form.dataset.to;
  const endpoint = form.dataset.endpoint;
  const status = form.querySelector("[data-cf-status]");
  const mailto = form.querySelector("[data-cf-mailto]");
  const sendBtn = form.querySelector("[data-cf-send]");
  const started = Date.now();
  const val = (n) => (form.elements[n]?.value || "").trim();

  const compose = () => {
    const topic = form.elements.topic.selectedOptions[0].text; // what the visitor sees
    const subject = `ELT Future website: ${topic}`;
    const lines = [`Name: ${val("name")}`, `Email: ${val("email")}`];
    if (val("org")) lines.push(`School or organisation: ${val("org")}`);
    lines.push(`Topic: ${topic}`, "", val("message"));
    return { subject, body: lines.join("\n") };
  };
  const show = (msg, ok) => {
    status.hidden = false;
    status.className = "cf-status " + (ok ? "is-ok" : "is-error");
    status.textContent = msg;
  };
  const updateMailto = () => {
    const { subject, body } = compose();
    mailto.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  /* "Report a comment" under the comments of a page */
  const page = JSON.parse(form.dataset.pages).find(([id]) => id === new URLSearchParams(location.search).get("report"));
  if (page) {
    form.elements.topic.value = "Something else";
    form.elements.message.value = `I want to report a comment on the page "${page[1]}".\n\nThe comment starts with these words: \nThe problem: `;
  }
  /* a request is easier to answer with these details */
  const hint = () => { form.elements.message.placeholder = form.elements.topic.selectedIndex === 0 ? "What do you need help with? You can add how many teachers, possible dates, and online or in person." : ""; };
  form.elements.topic.addEventListener("change", hint);
  hint();
  form.addEventListener("input", updateMailto);
  updateMailto();

  mailto.addEventListener("click", (e) => {
    if (!form.reportValidity()) e.preventDefault();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const { subject, body } = compose();

    if (!endpoint) {
      const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.open(url, "_blank", "noopener");
      show("Gmail opened in a new tab with your message. Press Send there. Not using Gmail? Choose “Use another email app”.", true);
      return;
    }

    sendBtn.disabled = true;
    show("Sending…", true);
    try {
      const data = new URLSearchParams({
        name: val("name"), email: val("email"), org: val("org"), topic: val("topic"),
        message: val("message"), website: val("website"), seconds: String(Math.round((Date.now() - started) / 1000)),
      });
      const res = await fetch(endpoint, { method: "POST", body: data });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok) throw new Error(out.error || "HTTP " + res.status);
      form.reset();
      updateMailto();
      show("Thank you! Your message was sent. We will reply by email.", true);
    } catch {
      show("Sorry, the message could not be sent. Please try “Use another email app”, or write to " + to + ".", false);
    } finally {
      sendBtn.disabled = false;
    }
  });
})();
