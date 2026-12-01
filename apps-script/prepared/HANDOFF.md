# Apps Script update: applied and deployed (1 Dec 2026)

## Status: done

Applied in the Claude desktop app's built-in browser on 1 Dec 2026. Every deploy used Manage deployments → Edit → New version, so all website URLs are unchanged.

| App | Website deployment | Version | What changed |
| --- | --- | --- | --- |
| Feedback Dashboard | AKfycbwPJlkhj7… | 21 | Theme + phone blocks, 9 security edits, `checkPassword` (1.5 s delay) guarding `getDashboardData`/`exportToExcel`, helpers renamed with `_` (incl. `getSpreadsheetUrl_`, `migrateSpreadsheet_`, `testSetup_`), access → Anyone within university |
| EAP Dashboard | AKfycbxuCvaw… | 10 | Phone blocks, remaining escapes, `checkPassword` typeof + delay, guard on `getDashboardData`, `ratingLabel_`/`extractRating_`/`test*_` private, viewport tag, access → university |
| Online Report Calculator | AKfycbzLtxTw… | 2 | Prepared Index (Inter Tight + phone block) |
| Result Analysis | AKfycbz2JV_e… | 12 | Theme + Tailwind phone block + viewport tag |
| AI Roadmap | AKfycbz_aTfg… | 26 | Theme + phone block + viewport tag |
| MDU Roadmap | AKfycbyTHfpc… | 7 | Theme + phone block + viewport tag, debug banner hidden |
| CPD Roadmap | AKfycby9nlVI… | 9 | Theme + phone block + viewport tag, debug banner hidden, `getData2026` now reads "2026 M1"/"2026 M2" tabs (module from tab name) |
| Testing Roadmap | AKfycbyWVEfs… | 4 | Theme + phone block + viewport tag, debug banner hidden |
| SaSu Roadmap | AKfycbxNeBQ2… | 6 | Theme + phone block (table scrolls in its box) + viewport tag, `getRoadmapData2026` now reads "2026 Module N" tabs |
| Lab Booking | AKfycbyFNaf-… | 5 | Theme + phone block |

Old extra deployments: all 15 other Feedback deployments and the 5 open EAP ones were also moved to a new version and university-only access (EAP's "Only myself" one was left as is). Still to check by a person: log in to both dashboards (data loads, Export works) and submit one EAP form.

---

Prepared on 1 Dec 2026 in a cloud session that could not reach the Claude desktop app's built-in browser, so **nothing has been changed or deployed in any app yet.** Everything below was built from:
- the theme files in `apps-script/` at commit 48aa87a;
- the **live, published** pages of Feedback Dashboard and EAP Dashboard. Both open without a sign-in, so this session could download them.

The other 7 apps ask for an university sign-in, so their code could not be seen from here.

## Found while preparing (needs your attention)

1. **Feedback Dashboard and EAP Dashboard open without any sign-in.** Both URLs return the page to anyone on the internet, not just university accounts. Until the password fix is deployed, anyone who opens either app's page can call `getDashboardData()` from the browser console and read all student feedback. I didn't call it to check, to avoid pulling student data.
2. **More server functions are open to anyone.** `google.script.run` can call every top-level function in Code.gs whose name doesn't end in `_`:
   - Feedback: `getOrCreateSpreadsheet`, `migrateSpreadsheet`, `getTimelineData`, `getWeeklyTrend`, `getSpreadsheetUrl`, `testSetup`, plus `getDashboardData`, `exportToExcel` and `verifyAdminPassword`.
   - EAP: `testEAP`, `testESP`, `testCheckPassword`, `ratingLabel`, `extractRating`, plus `getDashboardData` and `checkPassword`.
   - Some of these may return data or change the sheet. Your instructions cover only `getDashboardData` and `exportToExcel`. Look at what the others do in the editor, then decide. The usual fixes are adding `_` to the end of helper names, which makes them private, or adding the same password check.
3. **EAP already has a server `checkPassword`.** Update its body to the form you specified (same constant, `typeof` check, 1.5-second delay on failure) rather than adding a second one.
4. **Feedback Dashboard has no logout button**, so there is no logout to clear `window.dashPwd` in. The password is forgotten when the page is closed or reloaded.
5. **Section B's calculator phone block has a full-width `＠` before `media`.** CSS ignores a rule written that way, so the whole block would do nothing. `online-report-calculator/Index.html` here uses a normal `@`.

## Ready-to-paste files (this folder)

| File | What it is |
| --- | --- |
| `online-report-calculator/Index.html` | The whole new Index for Prep Score Calculator: the repo file with the phone block already in place before `</head>` |
| `feedback-dashboard/phone-block-Dashboard.html` | Phone block for the Feedback `Dashboard` file, right after the theme block |
| `feedback-dashboard/phone-block-Index.html` | Phone block for the Feedback student form (`Index`), just before `</head>` |
| `eap-dashboard/phone-block-Dashboard.html` | Phone block for the EAP `Dashboard` file, just before `</head>` |
| `eap-dashboard/phone-block-Index.html` | Phone block for the EAP student form (`Index`), just before `</head>` |
| `security-edits.py` | The exact find-and-replace edits for both Dashboard files (listed below), with a checker that each text appears exactly once |

The theme block for Feedback Dashboard goes in its **Dashboard** file, the page the website shows (`?page=dashboard`). Its styles target the dashboard. The live page has no theme block yet, so there is nothing to delete.

## Tested here (copies of the live pages, made-up data, fake `google.script.run`)

| Page | 390px: sideways scroll | 390px: tap targets under 44px | 390px: text under 14px | 1280px |
| --- | --- | --- | --- | --- |
| Feedback · Dashboard (theme + phone + security) | none (390) | none | only uppercase field labels and the category/language tags | same as before (pixel-identical, logged in) |
| Feedback · Index (student form) | none | none | only the small labels under the category icons | identical |
| EAP · Dashboard (phone + security) | none; the table scrolls inside its own box | none | only uppercase labels, badges, rating pills, column headers | identical (logged in and login screen) |
| EAP · Index (student form) | none (also at 360px) | none | only the uppercase badge and section letters | identical in normal screenshots |
| Calculator Index (prepared file) | none | none | uppercase "eyebrow" labels and step numbers | n/a (tested by the earlier session) |

Security, on the test copies:
- after login, `getDashboardData` and `exportToExcel` are sent the password;
- EAP's Refresh still works, and logout sets the password variable to `null`;
- a call without the password gets `Not allowed` (from the stand-in server, which rejects calls without the password, as the fixed Code.gs will);
- made-up HTML put into department, comment, rating and timestamp fields shows as text instead of running.

Before the fix, the test copies ran it: Feedback through the timestamp, EAP through department, comments and timestamp.

One layout change on phones only: in the EAP student form the rating choices grow to 44 × 44px. At that size "Poor 1 2 3 4 5 Excellent" no longer fits on one line at 390px, so on phones "Poor" and "Excellent" sit under the ends of the row.

## Steps in the browser (per app)

Same for every app:
1. Open the project from the web-app URL. Sign in as university.
2. Make the edits.
3. Ctrl+S.
4. Deploy → Manage deployments → ✏️ Edit the existing web-app deployment → Version: New version → Deploy. Never "New deployment".
5. Open the URL and check it at about 390px and on desktop.

1. **Result Analysis, AI / MDU / CPD / SaSu / Testing Roadmaps, Lab Booking:**
   - In the file with `<head>`, replace the theme block with the new one from `apps-script/theme-*.html`.
   - Write a phone block after it, based on what the page needs. Tailwind's `.text-xs` is 12px. SaSu's roadmap table needs its own scrolling box.
   - Check each `doGet()` for `.addMetaTag('viewport', …)`. Ask before adding it.
2. **Online Report Calculator:** replace the whole Index with `online-report-calculator/Index.html` from this folder.
3. **Feedback Dashboard:**
   - `Dashboard` file: paste the theme block, then the phone block, just before `</head>`, then make the security edits below.
   - `Index` file: paste its phone block before `</head>`.
   - Code.gs:
     - add `checkPassword(pwd)` using the same constant or value that `verifyAdminPassword` compares against;
     - make `getDashboardData(pwd)` and `exportToExcel(pwd)` start with `if (!checkPassword(pwd)) throw new Error('Not allowed');`, before any `try`;
     - first search Code.gs for other server functions that call these two, which would break.
4. **EAP Dashboard:**
   - No theme block.
   - Phone blocks in `Dashboard` and `Index`, plus the security edits below.
   - Code.gs: update the existing `checkPassword` body, and add the same first line to `getDashboardData(pwd)`.
5. **Test the two dashboards:**
   - the student form still submits;
   - the dashboard logs in and shows data;
   - in the `userHtmlFrame` console, `google.script.run.withFailureHandler(e => console.log(e.message)).withSuccessHandler(() => console.log('NOT BLOCKED')).getDashboardData()` prints `Not allowed`.

The live editor's current (saved) code can differ from the published version these edits were written against. If a "Find" text isn't there, look at that spot by hand.

## Security edits for the two Dashboard HTML files
#### Feedback Dashboard: `Dashboard` HTML file (9 edits, each text appears exactly once in the live page)

1. Add esc() and the password variable just above login()

   Find:
   ```js
       function login() {
   ```
   Replace with:
   ```js
       function esc(v){ return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
       window.dashPwd = null;
   
       function login() {
   ```

2. Keep the password after a successful login

   Find:
   ```js
             if (isValid) {
   ```
   Replace with:
   ```js
             if (isValid) {
               window.dashPwd = password;
   ```

3. Send the password with the data request

   Find:
   ```js
   .getDashboardData();
   ```
   Replace with:
   ```js
   .getDashboardData(window.dashPwd);
   ```

4. Send the password with the export request

   Find:
   ```js
   .exportToExcel();
   ```
   Replace with:
   ```js
   .exportToExcel(window.dashPwd);
   ```

5. Escape the timestamp (the only sheet value not escaped yet)

   Find:
   ```js
   <span class="feedback-time">${f.timestamp}</span>
   ```
   Replace with:
   ```js
   <span class="feedback-time">${esc(f.timestamp)}</span>
   ```

6. Use esc() for the category

   Find:
   ```js
   escapeHtml(f.category || 'General')
   ```
   Replace with:
   ```js
   esc(f.category || 'General')
   ```

7. Use esc() for comments

   Find:
   ```js
   escapeHtml(f.appreciated)
   ```
   Replace with:
   ```js
   esc(f.appreciated)
   ```

8. Use esc() for comments

   Find:
   ```js
   escapeHtml(f.needsImprovement)
   ```
   Replace with:
   ```js
   esc(f.needsImprovement)
   ```

9. Use esc() for comments

   Find:
   ```js
   escapeHtml(f.recommendations)
   ```
   Replace with:
   ```js
   esc(f.recommendations)
   ```

#### EAP Dashboard: `Dashboard` HTML file (15 edits, each text appears exactly once in the live page)

1. Add esc() and the password variable just above tryLogin()

   Find:
   ```js
   function tryLogin(){
   ```
   Replace with:
   ```js
   function esc(v){ return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
   window.dashPwd=null;
   function tryLogin(){
   ```

2. Keep the password after a successful login

   Find:
   ```js
         if(ok){
   ```
   Replace with:
   ```js
         if(ok){
           window.dashPwd=pwd;
   ```

3. Forget the password on logout

   Find:
   ```js
   function logout(){
   ```
   Replace with:
   ```js
   function logout(){window.dashPwd=null;
   ```

4. Send the password with the data request

   Find:
   ```js
   .getDashboardData();
   ```
   Replace with:
   ```js
   .getDashboardData(window.dashPwd);
   ```

5. Escape the error text

   Find:
   ```js
   ${T[dashLang].error}: ${err.message||''}
   ```
   Replace with:
   ```js
   ${T[dashLang].error}: ${esc(err.message||'')}
   ```

6. Comments: escape type

   Find:
   ```js
   <span class="badge badge-${c.type.toLowerCase()}">${c.type}</span>
   ```
   Replace with:
   ```js
   <span class="badge badge-${esc(c.type.toLowerCase())}">${esc(c.type)}</span>
   ```

7. Comments: escape department and instructor

   Find:
   ```js
   ${c.dept||'—'} · ${c.instr||'—'}
   ```
   Replace with:
   ```js
   ${esc(c.dept||'—')} · ${esc(c.instr||'—')}
   ```

8. Comments: escape comment text

   Find:
   ```js
   "${c.text}"
   ```
   Replace with:
   ```js
   "${esc(c.text)}"
   ```

9. Table: escape type

   Find:
   ```js
   <span class="badge badge-${r.formType.toLowerCase()}">${r.formType}</span>
   ```
   Replace with:
   ```js
   <span class="badge badge-${esc(r.formType.toLowerCase())}">${esc(r.formType)}</span>
   ```

10. Table: escape department, course, instructor

   Find:
   ```js
   <td>${r.department||'—'}</td><td>${r.course_name||'—'}</td><td>${r.instructor||'—'}</td>
   ```
   Replace with:
   ```js
   <td>${esc(r.department||'—')}</td><td>${esc(r.course_name||'—')}</td><td>${esc(r.instructor||'—')}</td>
   ```

11. Table: escape rating A

   Find:
   ```js
   r${r.rating_a}">${r.rating_a||'—'}
   ```
   Replace with:
   ```js
   r${esc(r.rating_a)}">${esc(r.rating_a||'—')}
   ```

12. Table: escape rating B

   Find:
   ```js
   r${r.rating_b}">${r.rating_b||'—'}
   ```
   Replace with:
   ```js
   r${esc(r.rating_b)}">${esc(r.rating_b||'—')}
   ```

13. Table: escape rating C

   Find:
   ```js
   r${r.rating_c}">${r.rating_c||'—'}
   ```
   Replace with:
   ```js
   r${esc(r.rating_c)}">${esc(r.rating_c||'—')}
   ```

14. Table: escape comment

   Find:
   ```js
   ${r.comment_d||'—'}
   ```
   Replace with:
   ```js
   ${esc(r.comment_d||'—')}
   ```

15. Table: escape timestamp

   Find:
   ```js
   ${r.timestamp||'—'}
   ```
   Replace with:
   ```js
   ${esc(r.timestamp||'—')}
   ```
