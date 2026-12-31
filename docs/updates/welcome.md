---
title: Welcome
date: 2026-03-07
categories:
  - announcement
tags:
  - markdown
  - nextjs
  - static-site
related:
  - title: Your first site
    url: /get-started/first-site
  - title: Content Pipeline
    url: /advanced/content-pipeline
status: stable
---

# Introducing mndsite

This launch post uses its own source file to show how mndsite renders a Markdown
page with frontmatter, labels, and an image from the content tree. For the current
capabilities, see the [feature overview](/get-started/features).

![Rendered page preview](../_assets/example.svg)

The date, category, and tag chips are supplied in frontmatter. Reading time also appears when you provide it.

## How it works

MndSite builds a static site from your Markdown tree and site configuration.

```text
Markdown and assets + mndsite.yaml → MndSite → static export
```

For standalone use, write markdown with frontmatter, run one build command, and get a fully built static site. The [content pipeline](/advanced/content-pipeline) handles mirroring, asset copying, navigation generation, and static export.

## Source structure

This post lives at `docs/updates/welcome.md` in the repository.
The pipeline mirrors it to `pages/updates/welcome.mdx`.

The image above is stored in the content-root `_assets/` folder at
`docs/_assets/example.svg`. The pipeline copies that folder to `public/_assets/`
and rewrites the relative reference to an absolute path.

## Next steps

- Build [your first site](/get-started/first-site)
- Browse the [features](/get-started/features)
- Point mndsite at your own Markdown tree
