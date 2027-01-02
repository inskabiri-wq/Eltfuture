# ELT Future website

The website of **ELT Future**: an Eleventy site published on GitHub Pages at https://eltfuture.com.

**Live:** https://eltfuture.com

- Built with [Eleventy](https://www.11ty.dev/) from the files in `src/`.
- Published by GitHub Actions (`.github/workflows/deploy.yml`) on every push to `main`.
- Installable as an app (PWA) and works offline for pages you have visited.

## Editing content

Open the file on GitHub, click the pencil icon, edit, and **Commit changes**. No coding is needed for these:

| What you want to change | File |
| --- | --- |
| Menu, page titles, page descriptions, project list, Apps Script links, roadmaps, contact e-mail, social links | `src/_data/site.json` |
| Home page texts (`aboutHome`), What We Do, featured projects, team, Need to Know, handbooks, lesson-plan folders, the ELT Future Lesson Planner (`planner`; the file itself is not in Git: upload it on account.html, All accounts), coordinator profile (`profile`), conference talks (`event.talks`), Classroom Companion, articles, videos, essential resources, events, business card | `src/_data/text.yml` |
| Interactive tool (AI Language Hub) | `src/embed/*.html` – the embed code plus a site-theme block added by `tools/theme-tools.py` |
| Useful Websites | `src/_data/mdu.yml` |
| Claude Power Vocabulary phrases | `src/_data/power-phrases.yml` |
| AI Daily News (home page section and News page) | Live from the AI Daily News Apps Script API (`newsApi` in `site.json`); articles are managed in that app's Sheet |
| Look of the Apps Script apps, and members-only access | `apps-script/` – theme blocks to paste and step-by-step instructions |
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
| Page | Home (with the 3D robot and AI Daily News), About us, Keep in Touch, AI Lesson Plans, Classroom Companion, Needs Analysis, Handbook, Events, Articles, Useful Websites, Claude Power Vocabulary, the 3 hubs | Rebuilt in the new design from the original text and links |
| Interactive tool | AI Language Hub | The embed code, shown full-height under the site header |
| Live app (🔒 Team only) | Online Report Calculator, Result Analysis, Feedback Dashboard, Lab Appointment System, EAP Dashboard, AI / MDU / CPD / SaSu / Testing Roadmaps | The Google Apps Script web app, embedded behind a "Private access" screen; it still runs on Google. Restrict real access in Apps Script, see `apps-script/README.md` |
| News | News page and the home page | Built in the site design from the public AI Daily News API |

Old Google Sites addresses such as `/projects/ai-language-hub` are redirected to the new pages by `404.html`.

## Publishing

Every push to `main` is built and published by `.github/workflows/deploy.yml`, usually in one or two minutes. This repository keeps only the current version and, for a short time, the one before it.

## Checks before a new version goes live

`npm test` checks the built website (`tests/files.mjs`: links, titles, pictures, locks, protection) and opens every page in Chrome (`tests/browser.mjs`: script errors, page width on computer and phone, pop-ups, the app without internet). GitHub runs it before every publish. When a check fails, the old version stays online, and the "Actions" page of the repository says what is wrong.

## Protection of the pages (Content Security Policy)

`ALLOWED` in `eleventy.config.js` lists the outside addresses that a page may use: the 3D robot, Google sign-in and the database, the contact form and the email sign-up. The browser refuses everything else. Add a new outside service there first. The AI Language Hub (`src/embed/`) has its own, stricter line at the top of the file.

## Members-only pages

Pages with `"members": true` in `site.json` present our own team's apps. They get a 🔒 badge in menus and lists, and their "Open the app" button only shows the pop-up "This app is private" with an "Email us" button. The site holds no address of these apps, so the team opens them from their own bookmarks. The apps are still protected by Google's "Who has access" setting on each Apps Script app; see `apps-script/README.md`.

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
