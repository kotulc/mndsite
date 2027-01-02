---
title: Introduction
moved_from: /about/
description: What MndSite does and the rules it follows when turning Markdown into a static site
categories:
  - reference
tags:
  - overview
  - rules
related:
  - title: Your first site
    url: /get-started/first-site
  - title: Frontmatter
    url: /configure/frontmatter
status: stable
---

# Introduction

import Deck from '@site/Deck'

**MndSite turns a folder of Markdown into a static website.** It adds navigation, search,
labels, slide decks, and optional feeds. Give it a content folder and an
`mndsite.yaml`, then publish the exported folder on any static host.

<Deck src="/_assets/decks/about.md" />

MndSite publishes, [MndMap](https://kotulc.github.io/mndmap/) presents and
[MndFlow](https://kotulc.github.io/mndflow/) explores. The three share one look, one set of cards and one slide player.

## Core rules [#rules]

These rules hold for every site. The rest of the documentation builds on them.

| # | Rule | In practice |
|---|---|---|
| 1 | **Folders are the site structure** | Each folder is a section and each file is a page. URLs and navigation follow the tree; MndSite never moves or renames pages. `nav_order` only orders siblings, and the ribbon sets whole folders apart as collections. [Organize pages](/configure/organize) |
| 2 | **Frontmatter holds facts about one page** | Title, description, date, status, tags, categories, and related links live in the page's own frontmatter. [Frontmatter](/configure/frontmatter) |
| 3 | **Site config holds site-wide settings** | `mndsite.yaml` sets how frontmatter is read and shown, navigation order, feed selection, theme, and paths. It never stores per-page facts. [Configuration](/configure/configuration) |
| 4 | **`status: draft` unpublishes a page** | Drafts are left out of pages, navigation, search, and feeds. Remove the line to publish; the URL stays the same. |
| 5 | **Dated pages can join the feed** | A page appears in the Feed, RSS, and JSON Feed when it has a valid `date` and sits under `posts.include`. |
| 6 | **Labels are authored, never generated** | MndSite renders the tags, categories, and related links you write. It does not infer, score, or invent them. |
| 7 | **Links and assets are final** | Write links to final routes. Put shared files in the content-root `_assets/` folder. |
| 8 | **Releases are recorded in the changelog** | A release's `MAJOR.MINOR` is the config contract. Unknown or retired keys are ignored. [Publishing and versions](/configure/publishing#versions-and-releases) |

## What you get [#features]

| Feature | Guide |
|---|---|
| Navigation from the folder tree, with breadcrumbs and per-page sections, and collections set apart in a ribbon | [Organize pages](/configure/organize) |
| **Pages**: search from any page, filters by tag, shareable URLs; optionally every MndSite site at once | [Pages and search](/configure/configuration#pages-and-search) |
| **Reading cards**: long articles folded into sections you choose | [Reading cards](/configure/configuration#reading-cards) |
| **Presentations**: mndmap decks played inside a page | [Presentations](/customize/presentations) |
| **Feed** of dated posts, plus RSS, JSON Feed, and an OPML blogroll | [Publishing](/configure/publishing) |
| Four themes (Light, Dark, Modern, Neo) and your own MDX components | [Styling](/customize/styling) |
| One build command for local, container, and CI use | [Deployment](/configure/deployment) |

## Publishing [#pipeline-split]

Decide where the site will be served before building, then upload the output folder.

<Deck src="/_assets/decks/publish.md" />

- For a subpath, such as `example.org/project/`, set `BASE_PATH=/project`.
- For subscriptions, set `rss.site_url` to the full public URL.
- Upload the whole output folder, `dist/` by default. [Deployment](/configure/deployment)
