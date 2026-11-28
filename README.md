# FSM AI Unit website (Prep FSMAI)

The website of the **FSM V.U. Artificial Intelligence Unit**, moved from Google Sites
(`sites.google.com/fsm.edu.tr/fsmai`) to GitHub Pages and redesigned.

**Live:** https://inskabiri-wq.github.io/Eltfuture/

- Built with [Eleventy](https://www.11ty.dev/) from the files in `src/`.
- Published automatically by GitHub Actions (`.github/workflows/deploy.yml`) on every push to `main`. A change is live about a minute later.
- Installable as an app (PWA) and works offline for pages you have visited.
- `original/` holds the untouched capture of the Google Site: the HTML of all 26 pages, the source code of every embed, and screenshots.

## Editing content

Open the file on GitHub, click the pencil icon, edit, and **Commit changes**. No coding is needed for these:

| What you want to change | File |
| --- | --- |
| Menu, page titles, page descriptions, project list, Apps Script links, roadmaps, contact e-mail, social links | `src/_data/site.json` |
| Home page texts, What We Do, featured projects, team, Need to Know, handbooks, lesson-plan folders, Classroom Companion, articles, videos, essential resources, events, business card | `src/_data/text.yml` |
| Interactive tools (AI Language Hub, Vocabulary Bank, Online Report Calculator, Claude Power Vocabulary, MDU) | `src/embed/*.html` – the original embed code, unchanged |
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
| Page | Home, About us, Keep in Touch, AI Lesson Plans, Classroom Companion, Needs Analysis, Handbook, Events, Articles, the 3 hubs | Rebuilt in the new design from the original text and links |
| Interactive tool | AI Language Hub, Vocabulary Bank, Online Report Calculator, Claude Power Vocabulary, MDU | The original embed code, shown full-height under the site header |
| Live app | Result Analysis, Feedback Dashboard, Lab Appointment System, AI / MDU / CPD / SaSu / Testing Roadmaps, News | The Google Apps Script web app, embedded; it still runs on Google |
| External link | EAP Dashboard | Opens the Apps Script dashboard in a new tab, as on the Google Site |

Old Google Sites addresses such as `/projects/ai-language-hub` are redirected to the new pages by `404.html`.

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
