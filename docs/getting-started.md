---
title: Getting Started
description: Build this site, then point MndSite at your own Markdown
categories:
  - guide
tags:
  - setup
  - npm
related:
  - title: Configuration
    url: /configuration
  - title: Frontmatter
    url: /frontmatter
status: stable
---

# Getting Started

Build the example site, then use the same command for your own Markdown or MDX.

## Prerequisites [#prerequisites]

- Node.js 18.17 or later (`node --version`) and npm.
- For a container build instead, see [Deployment](/features/deployment#container-build).

## Build this site [#build-this-site]

```bash
npm ci
node scripts/cli.js build --config mndsite.yaml
npm run preview
```

The repository's `mndsite.yaml` builds `docs/` into `dist/`, and `npm run preview` serves it.

## Build your own site [#your-own-site]

1. Save the [starter YAML](/assets/starter.yaml) as `mndsite.yaml` beside your content:

   ```yaml
   title: My Site
   content: ./docs
   output: ./dist
   ```

2. Add Markdown or MDX under `content`. Folders become sections and files become pages.
   Name a folder's landing page `index.md` (or `home.md`).
3. Give each page a title and anything else it needs:

   ```yaml
   ---
   title: My Page
   description: One line for the sidebar and search.
   date: 2026-01-15
   tags: [markdown]
   ---
   ```

4. Build from the MndSite checkout:

   ```bash
   node scripts/cli.js build --config /path/to/mndsite.yaml
   ```

5. Serve the output folder with any static file server.

Add `status: draft` to a page to keep it out of the build until it is ready.
[Frontmatter](/frontmatter) · [Configuration](/configuration) · [Core rules](/about#rules)

## Local development [#local-development]

```bash
npm run ingest   # generate pages from the repository's mndsite.yaml
npm run dev      # development server
npm run watch    # optional, in a second terminal: re-ingest on save
```

- For another site, run `npm run watch -- --config /path/to/mndsite.yaml`, then `npm run dev`.
- The watcher follows the content, `assets`, and `components` folders, the YAML, and `feeds.yaml`.
- Use the CLI build for a production export. Run `npm test` after building this site, since the export smoke tests read `dist/`.
