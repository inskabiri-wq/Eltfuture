# Prep AI website

The website of **Prep AI**, the Artificial Intelligence Unit of the FSMVÜ English Preparatory Program, moved from Google Sites
(`sites.google.com/fsm.edu.tr/fsmai`) to GitHub Pages and redesigned.

**Live:** https://inskabiri-wq.github.io/Eltfuture/

- Built with [Eleventy](https://www.11ty.dev/) from the files in `src/`.
- Published from the **`gh-pages` branch**, which holds the built files. After editing `main`, rebuild and push it (see *Publishing* below). If GitHub Actions is allowed for the repo, `.github/workflows/deploy.yml` can publish on every push instead.
- Installable as an app (PWA) and works offline for pages you have visited.
- `original/` holds the untouched capture of the Google Site: the HTML of all 26 pages, the source code of every embed, and screenshots.

## Editing content

Open the file on GitHub, click the pencil icon, edit, and **Commit changes**. No coding is needed for these:

| What you want to change | File |
| --- | --- |
| Menu, page titles, page descriptions, project list, Apps Script links, roadmaps, contact e-mail, social links | `src/_data/site.json` |
| Home page texts (`aboutHome`), What We Do, featured projects, team, Need to Know, handbooks, lesson-plan folders, the Prep Lesson Planner (`planner`; paste its Claude link into `href`), coordinator profile (`profile`), conference talks (`event.talks`), Classroom Companion, articles, videos, essential resources, events, business card | `src/_data/text.yml` |
| Interactive tools (AI Language Hub, Online Report Calculator) | `src/embed/*.html` – the original embed code plus a site-theme block added by `tools/theme-tools.py` |
| MDU platforms | `src/_data/mdu.yml` |
| Claude Power Vocabulary phrases | `src/_data/power-phrases.yml` |
| AI Daily News (home page section and News page) | Live from the AI Daily News Apps Script API (`newsApi` in `site.json`); articles are managed in that app's Sheet |
| Look of the Apps Script apps, and FSM-only access | `apps-script/` – theme blocks to paste and step-by-step instructions |
| Colours, fonts, spacing | `src/assets/css/main.css` (tokens at the top, in `:root`) |
| Logo, icons, share image | `src/assets/img/`, `src/assets/icons/` |

### Common tasks

- **Add a project or roadmap:** add an entry to `pages` in `site.json`.
  - `"kind": "app"` with an `"app"` URL embeds an Apps Script web app.
  - `"kind": "tool"` with an `"embed"` file shows HTML from `src/embed/`.
  - `"kind": "external"` with an `"href"` is a plain link.
  - The menu, footer, search, sitemap and offline cache pick it up automatically.
- **Update an Apps Script app:** nothing to do here. The site always shows the live `/exec` URL. If you deploy a new version with a **new URL**, paste it into `site.json`.
- **Replace an interactive tool:** overwrite its file in `src/embed/`.

## Page types

| Type | Pages | How it works |
| --- | --- | --- |
| Page | Home (with the 3D robot and AI Daily News), About us, Keep in Touch, AI Lesson Plans, Classroom Companion, Needs Analysis, Handbook, Events, Articles, MDU, Claude Power Vocabulary, the 3 hubs | Rebuilt in the new design from the original text and links |
| Interactive tool | AI Language Hub, Online Report Calculator (🔒) | The original embed code, shown full-height under the site header |
| Live app (🔒 Prep AI only) | Result Analysis, Feedback Dashboard, Lab Appointment System, AI / MDU / CPD / SaSu / Testing Roadmaps | The Google Apps Script web app, embedded behind an "FSM members only" screen; it still runs on Google. Restrict real access in Apps Script, see `apps-script/README.md` |
| News | News page and the home page | Built in the site design from the public AI Daily News API |
| External link | EAP Dashboard | Opens the Apps Script dashboard in a new tab, as on the Google Site |

Old Google Sites addresses such as `/projects/ai-language-hub` are redirected to the new pages by `404.html`.

## Publishing

```bash
npm ci && npm run build
cd _site && git init -q -b gh-pages && git add -A && git commit -qm "Build" \
  && git push -f https://github.com/inskabiri-wq/Eltfuture gh-pages
```

GitHub Pages serves the `gh-pages` branch: **Settings → Pages → Deploy from a branch → gh-pages / root**.

## Members-only pages

Pages with `"members": true` in `site.json` show an "FSM members only" screen and load nothing until the visitor confirms. They also get a 🔒 badge in menus and lists. Because the site is public, the real protection is Google's "Who has access" setting on each Apps Script app; see `apps-script/README.md`.

## Run locally

```bash
npm ci
npm start        # http://localhost:8080
```

## Custom domain (optional)

1. Add a file `src/CNAME` containing the domain, and add `eleventyConfig.addPassthroughCopy({ "src/CNAME": "CNAME" });` to `eleventy.config.js`.
2. Change `url` in `src/_data/site.json`.
3. Add the DNS records:
   - **Subdomain:** a `CNAME` record pointing to `inskabiri-wq.github.io`.
   - **Apex domain:** `A` records for `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`.
4. In **Settings → Pages**, enter the domain and tick **Enforce HTTPS**.
