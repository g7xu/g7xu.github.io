# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

An **Astro** static site at [g7xu.dev](https://g7xu.dev). File layout, install, and the command list live in `README.md`; this file holds only what the code does not say for itself.

The site has three goals, listed under "What this site is for" in `README.md`. Weigh every content and design change against them.

## Commands

Scripts are listed in `package.json` and `README.md`. Three things they don't say:

- The deploy workflow runs `format:check`, `lint`, `check`, and `test` before `build`, so run all four before pushing.
- `dev` and `build` first run `copy:wiki-images`, which copies `obs_notes/attachments/` into the gitignored `public/wiki-images/`.
- `build` first runs `check:wiki`, which fails on an empty vault or a missing image embed and only warns on dangling wiki-links.

A husky pre-commit hook runs `lint-staged` on staged files.

## Architecture Notes

Content is data-driven (`src/data/*.ts`, `src/content/blog/`) and separated from presentation. Non-obvious points:

- **`obs_notes/` is not inert.** Every `.md` under `obs_notes/public/` is published by the next build, except `log.md` and the folders in `UNPUBLISHED_FOLDERS` (`src/scripts/wiki-notes.ts`), in the graph at `/learning-wiki/` and as an indexable page of its own at `/learning-wiki/<slug>/`. The slug comes from the note's title (`assignSlugs` in `src/scripts/wiki-pages.ts`), so renaming a note moves its page. Everything else in the vault is private and untracked (see `.gitignore`).
- **`BlogCard.astro` renders a typographic row**, not a card, despite the name.
- **`src/utils/lang.ts` must stay DOM-free**: both build-time templates and the client script `bilingual.ts` import it.
- `BaseLayout.astro` is the HTML shell (head, Navbar, Footer, JSON-LD) and takes a `theme` prop (see Themes). `bilingual.ts` is loaded globally from it.

## Design System

The site follows a **warm, typographic, content-first developer's workshop** aesthetic. When making styling changes, preserve these rules.

### Tokens (`src/styles/global.css`)

Values live in the stylesheet; these are the roles.

- `--bg` / `--bg-surface` — page background and a subtle elevated tint (slate-50 / slate-100)
- `--fg` / `--fg-muted` — body text and secondary text (dates, colophon)
- `--border` — hairlines
- `--link` matches body text and is underlined; `--link-hover` lightens it
- `--accent` — warm rust, used sparingly (current-page nav indicator)
- `--text-base`, `--leading` — layout-load-bearing; don't retune casually

### Themes

`BaseLayout` takes a `theme` prop (default `'workshop'`) and stamps it as `data-theme` on `<body>`. A theme block in `global.css` overrides the `--nav-*` token group so the navbar adopts the page's palette. `travel.astro` uses `theme="coffee"`, a cream/espresso palette whose `--nav-bg` gradient mirrors the map background. `quotes.astro` uses `theme="quotes"`, which keeps the slate surface but swaps the accent (nav pill and highlighted quotes) from rust to ink blue. Adding a theme = one block in `global.css` + `theme="…"` on the page.

### Typography

- Body & headings: **Manrope** (variable, weights 400–700), self-hosted from `src/assets/fonts/manrope/`: `@font-face` in `global.css`, preloaded in `BaseLayout.astro`. Only the Latin and Greek subsets are bundled.
- Body 400 weight with `font-feature-settings: 'liga', 'calt'` and `font-optical-sizing: auto`.
- Heading weights: h1 = 700, h2 = 600, h3 = 500, slight negative letter-spacing.
- Mono: `ui-monospace, 'JetBrains Mono', 'Fira Code', monospace`

### Anti-patterns (do not introduce)

- No card components anywhere except the project sections on the homepage (`index.astro` + `ProjectCard.astro` deliberately use a bordered/shadowed grid of image-led cards). Other lists stay typographic.
- No drop shadows or gradients on content surfaces. Intentional exceptions: the coffee theme's nav/page gradient, and the travel map's polaroids/pins.
- No SaaS-blue (#007acc, indigo, #3b82f6 etc.)
- No `Inter` as a font choice
- No hero photo on the homepage
- No card thumbnails on blog/project lists; use typographic rows with prominent dates

### Layout patterns

- Lists of content render as typographic rows (see `.blog-list__item` in `blog.css`): `<time>` left, title + description right, hairline `border-bottom`.
- Footer follows the two-row pattern (social row + colophon row) — see `Footer.astro`.

## Branch Strategy

- `master` is production and auto-deploys to GitHub Pages on push (`.github/workflows/deploy.yml`).
- Everything else happens on short-lived `feature/*` and `fix/*` branches.
- Workflow actions are pinned to full commit SHAs with a `# vX.Y.Z` comment. Don't switch them back to floating tags; Dependabot (`.github/dependabot.yml`) proposes the bumps.
- **Never commit, push, or open a PR without Jason's explicit permission.** Leave changes in the working tree, summarize them, and ask. Permission granted for one change does not carry over to the next.

## Adding Content

**New blog post:** create a `.md` file in `src/content/blog/`. The schema (with field docs) is `src/content.config.ts`; a typical header:

```yaml
---
title: 'Post Title'
titleAlt: '文章标题' # optional — makes the heading a bilingual toggle
excerpt: 'Short description'
format: essay # essay (default) | note
date: '2026-01-15'
category: 'Tools'
---
```

`essay` is long-form, can use an `excerpt`, and gets its own page. A `note` is plain text that lives only in the listing: its Markdown body renders inline, nothing links out, and no page is built for it.

**New bilingual text:** any text can be a click-to-switch en/zh pair; both variants are hand-written, never machine-translated. In `.astro` files use `<Bi en="…" zh="…" initial="zh" />`; in Markdown write `<span class="bilingual" data-alt="中文">Chinese</span>`, where the visible text is the default language. Constraints the mechanism imposes (details at the top of `src/scripts/bilingual.ts`):

- Both variants must be plain text — the swap replaces `textContent`, so nested markup is lost.
- Keep phrases short enough for one line; the span is `inline-block` so it cannot break across lines.
- Avoid `$` inside wiki-note spans; the wiki's math extractor claims it.

**New project or app:** add an entry to `allProjects` in `src/data/projects.ts`; the types there document each field and reject an unknown category or a project with no link.

- Put the screenshot in `src/assets/projects/`, about 1280×720. The build optimizes it and fails if the file is missing.
- `spotlight` is the only section that starts open, so a project without it is hidden behind a click. Keep it to the few strongest.
- Host the app in its own repository, not in this one. A repository with GitHub Pages turned on is served at `g7xu.dev/<repo>/`; anything that needs a server gets a subdomain such as `icu-sepsis-detect.g7xu.dev`. Don't name a repository after a page here (`blog`, `quotes`, `travel`, `learning-wiki`).

**New quote:** edit `src/data/quotes.ts`. **Always ask Jason for the `weight` (1–5) before adding the entry — never pick one silently.** Weight is the only knob on a quote; its semantics are documented on the `Quote` interface.

**New coffee shop:** add an entry to `src/data/coffeeShops.ts`; photo workflow in `src/assets/travel/README.md`.
