# g7xu.dev

Guoxuan Xu's personal site: projects, writing, quotes, a coffee map, and a learning wiki. Built with Astro.

**Live site:** [g7xu.dev](https://g7xu.dev)

## What this site is for

1. **Tell people who I am.** Someone visiting should quickly learn who I am and what I care about.
2. **Tell agents the same thing.** An AI agent or search engine that finds the site should get that information as easily as a person does. More and more of the readers will be agents.
3. **Show my taste.** The site should look and read like me.

For the first two, simpler is better. When a choice is unclear, take the simpler and clearer option; that preference is the taste.

## Develop

### Run locally

```bash
# Install dependencies
npm install

# Start local server with hot reload
npm run dev

# Visit http://localhost:4321
```

### Build

```bash
# Build for production (output in ./dist/)
npm run build

# Preview production build locally
npm run preview

# Clean build artifacts
npm run clean
```

### Checks

CI runs these before build — a locally-passing `npm run build` can still fail deploy:

```bash
npm run format:check   # prettier
npm run lint           # eslint + design rules
npm run check          # astro check (types)
npm test               # vitest (wiki parsing, dates, titles)
npm run test:e2e       # playwright page smoke tests; PR checks only, needs a build first
```

A husky pre-commit hook runs `lint-staged` (eslint + prettier on staged files).

## Structure

```
├── src/
│   ├── assets/          # Coffee-shop photos and project images (optimized at build)
│   ├── components/      # Reusable Astro components
│   ├── content/blog/    # Blog posts (Markdown content collection)
│   ├── data/            # Site content as typed data
│   ├── layouts/         # Page shells
│   ├── pages/           # File-based routing
│   ├── scripts/         # Client-side TypeScript and its unit tests
│   ├── styles/          # Design tokens and per-page stylesheets
│   └── utils/           # Helpers shared by build and client code
├── e2e/                 # Playwright smoke tests
├── scripts/             # Build-time checks
├── public/              # Static assets; wiki-images/ is generated
└── obs_notes/           # Obsidian vault; public/ is rendered at /learning-wiki/
```

## Adding Content

See "Adding Content" in `CLAUDE.md`.

## Deployment

Automatic deployment to GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`) on push to `master`.
