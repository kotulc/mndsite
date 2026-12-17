---
title: About
description: What MndSite does and the rules it follows when turning Markdown into a static site
categories:
  - reference
tags:
  - overview
  - rules
related:
  - title: Getting Started
    url: /getting-started
  - title: Frontmatter
    url: /frontmatter
status: stable
---

# About MndSite

import Deck from '@site/Deck'

MndSite turns a folder of Markdown or MDX into a static website: navigation, search,
labels, a cards view of the whole site, and optional feeds. Give it a content folder and an
`mndsite.yaml`, then publish the exported folder on any static host.

<Deck src="/_assets/decks/about.md" />

MndSite is the publisher of the **mnd suite**. It shares its look, cards and slide player with
[mndmap](https://github.com/kotulc/mndmap), so the decks on these pages play the same way they
do in mndmap and mndflow.

## Core rules [#rules]

These rules hold for every site. The rest of the documentation builds on them.

| # | Rule | In practice |
|---|---|---|
| 1 | **Folders are the site structure** | Each folder is a section and each file is a page. URLs and navigation follow the tree; MndSite never moves, renames, or regroups pages. `nav_order` only orders siblings. |
| 2 | **Frontmatter holds facts about one page** | Title, description, date, status, tags, categories, and related links live in the page's own frontmatter. [Frontmatter](/frontmatter) |
| 3 | **Site config holds site-wide settings** | `mndsite.yaml` sets how frontmatter is read and shown, navigation order, feed selection, theme, and paths. It never stores per-page facts. [Configuration](/configuration) |
| 4 | **`status: draft` unpublishes a page** | Drafts are left out of pages, navigation, search, and feeds. Remove the line to publish; the URL stays the same. |
| 5 | **Dated pages can join the feed** | A page appears in the Feed, RSS, and JSON Feed when it has a valid `date` and sits under `feed.include`. |
| 6 | **Labels are authored, never generated** | MndSite renders the tags, categories, and related links you write. It does not infer, score, or invent them. |
| 7 | **Links and assets are final** | Write links to final routes. Put shared files in the content-root `_assets/` folder. |
| 8 | **Releases are recorded in the changelog** | A release's `MAJOR.MINOR` is the config contract. Unknown or retired keys are ignored. [Publishing and versions](/features/publishing#versions-and-releases) |

## What you get [#features]

| Feature | Guide |
|---|---|
| Navigation from the folder tree, with breadcrumbs and per-page sections | [Content Pipeline](/features/content-pipeline) |
| **Pages**: search and label filters with shareable URLs; optionally every MndSite site at once | [Pages and search](/configuration#pages-and-search) |
| **Cards view**: the whole site as cards, from folders down to sections | [Cards view](/configuration#cards-view) |
| **Reading cards**: long articles folded into sections you choose | [Reading cards](/configuration#reading-cards) |
| **Presentations**: mndmap decks played inside a page | [Presentations](/features/presentations) |
| **Feed** of dated posts, plus RSS, JSON Feed, and an OPML blogroll | [Publishing](/features/publishing) |
| Four themes (Light, Dark, Modern, Neo) and your own MDX components | [Styling](/features/styling) |
| One build command for local, container, and CI use | [Deployment](/features/deployment) |

## Publishing [#pipeline-split]

Decide where the site will be served before building, then upload the output folder.

<Deck src="/_assets/decks/publish.md" />

- For a subpath, such as `example.org/project/`, set `BASE_PATH=/project`.
- For subscriptions, set `rss.site_url` to the full public URL.
- Upload the whole output folder, `dist/` by default. [Deployment](/features/deployment)
