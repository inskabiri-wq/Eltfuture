# Google Apps Script apps: theme and university-only access

Eight apps on the site run on Google Apps Script. Their data stays in Google Sheets, so two things are set inside each Apps Script project, not on this website:
1. **The look:** paste the matching theme block so the app has the same design as the site.
2. **Who can open it:** limit it to university accounts, so outsiders get Google's own "You need permission" page.

| App on the site | Theme block to paste | Apps Script web app |
| --- | --- | --- |
| AI Roadmap | `theme-ai-roadmap.html` | AI Teaching Initiatives Roadmap |
| MDU Roadmap | `theme-mdu-roadmap.html` | MDU Roadmap 2025-2026 |
| CPD Roadmap | `theme-cpd-roadmap.html` | CPD Roadmap 2025-2026 |
| SaSu Roadmap | `theme-sasu-roadmap.html` | Project Roadmap |
| Testing Roadmap | `theme-testing-roadmap.html` | Testing Unit Roadmap |
| Result Analysis | `theme-result-analysis.html` | Prep Results Analyzer |
| Feedback Dashboard | `theme-feedback-dashboard.html` | Prep Feedback Dashboard |
| Lab Appointment System | `theme-lab-appointment-system.html` | university Lab Booking |

The exact web-app links are in `src/_data/site.json` (the `"app"` field of each page).

**Not in this list:**
- **AI Daily News:** the site now shows it natively and reads its public news API. Leave that app's access as **Anyone**, or the news on the home page stops working.
- **EAP Dashboard:** shown inside the website like the other apps. It has no theme block yet; you can still make it university-only with step 2 below.

---

## 1. Apply the theme (about 2 minutes per app)

1. Open the app's project at [script.google.com](https://script.google.com).
2. Open the HTML file that holds the page, usually `Index.html`. It's the one with `<head>` near the top.
3. On GitHub, open the matching `theme-….html` file in this folder, click **Raw**, and copy everything.
4. Paste it on a new line **just before `</head>`**, then save with Ctrl+S.
5. Publish it: **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**.
   - Editing the existing deployment keeps the **same URL**, so the website needs no change.
   - Don't use "New deployment": it creates a new URL.

**To undo:** delete everything between `Prep AI site theme · START` and `Prep AI site theme · END`, save, and deploy again.

The block only changes colours and fonts. Status colours are kept (done green, in progress amber, paused purple, errors red), and the app's code, data and passwords are untouched.

## 2. Make the app university-only (about 1 minute per app)

Do this for every app in the table above:

1. **Deploy → Manage deployments → ✏️ Edit**.
2. Set **Execute as** to **Me**. This keeps reading your Sheets working.
3. Set **Who has access** to **Anyone within your university**.
4. Choose **Version: New version**, then click **Deploy**. The URL stays the same.

After this:
- **Outside university:** someone without an university.edu account who opens the app, from the website or directly, gets Google's **"You need permission"** page. They never see the data.
- **university member, already signed in:** the app opens normally inside the website.
- **university member, not signed in:** Google asks them to sign in. Some browsers (Safari, Firefox) block that sign-in inside an embedded frame. In that case the website's lock screen offers **open it in a new tab**, where sign-in always works.

The "university members only" screen on the website is a notice, not a lock: the website is public. The real lock is the **Who has access** setting above.

## Online Report Calculator: making it truly university-only

The calculator is a plain web page on the website, so the "members only" screen in front of it is only a notice. To lock it with Google sign-in, run it as an Apps Script web app. The folder `online-report-calculator/` has both files.

1. Go to [script.google.com](https://script.google.com) → **New project**. Name it "Prep Score Calculator".
2. **Code.gs:** delete everything in it, then paste the whole of `online-report-calculator/Code.gs` (on GitHub: open the file → **Raw** → select all → copy).
3. **Index:** click **+** next to *Files* → **HTML** → type **`Index`** (just *Index*, without ".html") → Enter. Delete what's in it and paste the whole of `online-report-calculator/Index.html` (it's long: use **Raw** → select all → copy).
4. Press **Ctrl+S** to save.
5. **Deploy → New deployment** → click the gear ⚙ → **Web app**:
   - **Execute as: Me**
   - **Who has access: Anyone within your university**
   - **Deploy**, then **Authorize access** if Google asks (choose your university account → Advanced → Go to project → Allow).
6. Copy the **Web app URL** (it ends in `/exec`) and put it in `src/_data/site.json` as the calculator's `"app"`. **Done (December 2026):** the calculator now runs only from Apps Script, university-only; the public copy was removed from the website.

If you open the URL and see "Calculator file not found", the HTML file is missing or empty: repeat step 3.

## EPT Exam Assignment Tool: the university-only link

The exam tool runs on Firebase, not on this website. Its page (`ept-exam-tool.html`) only describes it. The **Open the tool** button goes to a small Apps Script web app that Google opens only for @university.edu accounts. Only that web app knows the tool's address, so the address never appears on the public website.

1. Go to [script.google.com](https://script.google.com) → **New project**. Name it "EPT Exam Tool link".
2. **Code.gs:** delete everything in it and paste the whole of `ept-exam-tool-link/Code.gs`.
3. In the line `var APP_URL = 'PASTE_THE_EXAM_TOOL_ADDRESS_HERE';`, replace the text between the quotes with the exam tool's address (for example `https://your-project.web.app`). Press **Ctrl+S**.
4. **Deploy → New deployment** → gear ⚙ → **Web app**:
   - **Execute as: Me**
   - **Who has access: Anyone within your university**
   - **Deploy**, and **Authorize access** if Google asks.
5. Copy the **Web app URL** (it ends in `/exec`) and put it in `src/_data/text.yml` under `ept:` → `link:`. Until then the page shows "university staff link coming soon".

Opening the `/exec` URL with a non-university account shows Google's "You need permission" page. With an university account it shows **Open the tool** and usually goes straight on.

**Limit:** this hides the address but doesn't lock the tool. Anyone who already has the `web.app` address, or guesses it from the project name, can still open it. Only Google sign-in inside the exam tool, together with Firestore rules that allow only verified @university.edu accounts, locks the tool itself.

## Regenerating the blocks

The blocks come from `tools/make-apps-script-themes.py`. Change colours there and run:

```bash
python3 tools/make-apps-script-themes.py
```
