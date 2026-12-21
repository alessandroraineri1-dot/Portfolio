# Alessandro Raineri, portfolio

Bilingual portfolio site (English at `/`, Italian at `/it/`), built as a static site with [Astro](https://astro.build).

**Picking up the work? Read [`endoff.md`](endoff.md) first.**

**Status: stage 3 in progress (3A done, awaiting review).** All pages are built with real and placeholder content. The spinning pass and the motion foundations are in; page transitions, cursor and the remaining interactions follow in the rest of stage 3.

## Run it

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # checks the content files, then writes the site to dist/
npm run preview    # serves dist/
```

Requires Node 22.

## Edit the copy

All text lives in two files with identical keys:

- `src/content/en.json` (English, the source language)
- `src/content/it.json` (Italian)

Rules:

- Change a sentence in both files. `npm run build` fails if a key exists in only one of them.
- Wrap a word in asterisks to set it in the italic serif: `"Let's *talk*."`
- Confirmed results go in `pages.<project>.outcome.figures` and show as numbers. Anything not confirmed goes in `outcome.metrics` and shows as protected (redaction bars, no values).
- A string that starts with `TODO:` is a placeholder. The site shows it with a dashed "Placeholder" mark. Replace the whole string, including `TODO:`, with the real text.
- `npm run placeholders` lists every placeholder that is left.

Facts that are the same in both languages (email, LinkedIn, CV files, flags) live in `src/content/site.ts`:

| Setting | What it does |
| --- | --- |
| `cv.en`, `cv.it` | Paths of the CV PDFs. Put the files in `public/cv/` and write, for example, `'/cv/alessandro-raineri-cv-en.pdf'`. While a value is `null` the CV buttons are marked as placeholders. |
| `phone.enabled` | Shows the phone number in the contact block. Off by default. |
| `availability.enabled` | Shows the availability badge. Off by default. The line is `footer.availability` in the content files. |
| `portrait` | The portrait slot. Placeholder until a photo is supplied. |
| `showPlaceholderMarks` | Shows or hides the "Placeholder" marks. |

Pages, their URLs and their sheet numbers (A-01, A-02...) are listed in `src/content/routes.ts`.

## Swap images

Project images live in `src/assets/<project>/` and are listed in `src/content/projects.ts`. Replace a file and keep its name, or add a file and change `file` in that list. Alt text and captions are in the content files under `pages.<project>.screens`.

The five booking app screens in the repo are low-resolution screenshots. Replace them with full-resolution exports.

## Change the design tokens

`src/styles/tokens.css` is the one file for colors, type sizes, spacing, radii and motion timings. Components only use the names defined there.

After changing a color, run:

```bash
npm run check:contrast
```

It measures every text and background pair in both themes against WCAG AA.

Fonts are self-hosted in `public/fonts/` (Fraunces, Geist, Geist Mono, Latin subset, SIL Open Font License).

## Language and theme

- Each page exists at two URLs, for example `/work/` and `/it/work/`. The header toggle links to the same page in the other language and keeps the scroll position.
- The chosen language is remembered. It is applied only when a visitor arrives from outside the site, once per session, so a link shared in one language still opens in that language for everyone who has not chosen the other.
- The theme follows the system until the visitor uses the toggle. The choice is remembered. A small script in the page head sets the theme before the first paint.
- Storage is always read and written inside `try/catch`. The site works without it.

## Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, choose **Add New > Project** and import the repository. Vercel detects Astro; keep the defaults (build command `npm run build`, output `dist`).
3. Deploy.

When the custom domain is connected, add an environment variable in Vercel named `SITE_URL` with the full address (for example `https://alessandroraineri.com`) and redeploy. It is used for canonical and hreflang links. Until then the Vercel production address is used.

## Search and sharing

- `sitemap.xml` and `robots.txt` are generated at build time.
- Each page has its own sharing image at `/og/<language>/<page>.png`, drawn at build time from the page title in the content files (`src/pages/og/`).
- The home and about pages carry a Person structured-data block (`src/layouts/Base.astro`).
- A missing page shows the 404 in English. A missing page under `/it/` moves to `/it/404/`.

## Structure

```
src/
  content/      en.json, it.json, site.ts, routes.ts, projects.ts
  styles/       tokens.css (design tokens), base.css
  layouts/      Base.astro (head, header, footer)
  components/   Header, Footer, toggles, CV link, Copy
  views/        one file per page layout (Home, Work, CaseStudy, Gallery, Experiments, About, NotFound)
  pages/        [...path].astro builds every page in both languages
  scripts/      site.ts (theme, language, header, menu, copy)
scripts/        content check, contrast check, placeholder list
```
