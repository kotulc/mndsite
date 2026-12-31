---
title: Content Pipeline
moved_from: /features/content-pipeline/
description: How MndSite turns a folder of Markdown into pages, navigation, and indexes
categories:
  - features
tags:
  - ingest
  - routing
related:
  - title: Frontmatter
    url: /configure/frontmatter
  - title: Your first site
    url: /get-started/first-site
  - title: Ingest Pipeline
    url: /advanced/specifications/pipeline/ingest-pipeline
status: stable
reading_cards:
  pipeline-workflow: Follow a Markdown folder through MndSite's static export.
  running-ingest: Run ingest on its own or as part of a full build.
  what-ingest-does: See how ingest mirrors pages, copies assets, and writes navigation and indexes.
  source-layout-rules: Lay out pages and assets so routes follow your folders.
  cross-project-contract: See how the build tests verify the content contract.
---

# Content Pipeline

MndSite reads a folder of Markdown or MDX, mirrors it into generated pages, and
exports a static site. Your folder structure is the site structure.

## Pipeline workflow [#pipeline-workflow]

```text
Markdown / MDX + _assets/ + mndsite.yaml → ingest → static export
```

### You provide

- Pages in the folders where they should appear, with frontmatter.
- Shared files in the content-root `_assets/` folder.
- Internal links written to final routes, such as `/features/publishing`.

### mndsite owns

- Converting Markdown to MDX without changing routes or headings.
- Navigation from the tree and `nav_order`.
- Page chrome from frontmatter, search indexes, and optional feeds.

## Running ingest [#running-ingest]

The CLI runs ingest and then the static export. Use it for local, container, and CI builds.

```bash
node scripts/cli.js build --config mndsite.yaml
```

For development, ingest alone regenerates pages from the repository's `mndsite.yaml`.
Pass a folder to override `content`.

```bash
npm run ingest
npm run ingest -- path/to/content
```

## What ingest does [#what-ingest-does]

1. **Mirrors pages.** `.md` becomes `.mdx`; `index` and `home` files become the folder's landing page. Frontmatter is kept for components.
2. **Skips drafts.** Pages with `status: draft` are not built. A folder with only drafts is left out of navigation.
3. **Copies assets.** `_assets/` becomes `public/_assets/`, and relative references to it are rewritten. SVG images get a base-path-aware image tag; titled `"inline"`, the SVG itself goes in the page; titled `"wide"`, it is framed wider than the text.
4. **Writes navigation.** Each folder gets a `_meta.json`: an `index` page first, then `nav_order` slugs, then the rest alphabetically. A folder without an `index` page redirects to its first child.
5. **Writes indexes.** `site-meta.json` (page records), `search-index.json` (searchable text and reading-card anchors), `stacks.json` (each page's sections, for [stacks of a folder](/customize/presentations)), and, when configured, `post-feed.json`, `rss.xml`, `feed.json`, and `feeds.opml`.
6. **Syncs extensions.** The `components`, `assets` and `styles` folders are copied to `components/custom/`, `public/assets/` and `site-styles/`.

## Source layout rules [#source-layout-rules]

- The `content` folder is the site root. With `landing_page` set, the root must not have its own `index` page.
- Link to `_assets/` files by URL. Ingest warns on MDX imports from `_assets/`.
- The content-root `_assets/` is copied whole. Any other picture or file is copied when a page names it, to `_assets/pages/`.
- A link to another page's file, `guide.md`, leads to its page. One to a file that is not there is a warning.
- [What else is read as it is](/get-started/existing-site#as-it-is), notebooks among it.
- Asset files are copied whether or not the pages that use them are drafts.
- `![alt](/_assets/x.svg "inline")` puts the SVG in the page, so `currentColor` follows the light and dark themes. IDs inside two inlined SVGs on one page must not clash.
- `"wide"` (alone or as `"inline wide"`) frames the figure across the whole article, past the text column, for drawings too wide to read at column width.
- Math is KaTeX: `$...$` inline, `$$...$$` or a ```` ```math ```` block on its own lines. Write a literal dollar sign as `\$`. Feed and card previews show the source, not the formula.

## Prepared content contract [#cross-project-contract]

The input is an ordinary Markdown or MDX folder with an optional `_assets/` and a
site config. Build tests check that nested routes, assets, navigation order, drafts,
and frontmatter metadata come through as supplied.
[Ingest Pipeline spec](/advanced/specifications/pipeline/ingest-pipeline)
