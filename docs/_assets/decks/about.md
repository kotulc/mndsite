---
title: From a folder to a site
description: What you write, what one build makes of it, and what readers get.
pace: 2
---

# From a folder to a site

You keep a folder of Markdown. MndSite builds it into a site.

## You write a folder

Pages are Markdown files. Folders are the sidebar's sections.

Each file is a page and each folder a section, so the site's shape is the folder's shape.
`mndsite.yaml` beside it holds what belongs to the whole site: its name, theme and order.

```mndmap
nodes:
  - { id: docs, label: docs/, role: folder, hue: 210 }
  - { id: about, label: about.md, icon: content_text }
  - { id: guide, label: guide/, role: folder, hue: 210 }
  - { id: setup, label: setup.md, icon: content_text }
  - { id: publish, label: publish.md, icon: content_text }
  - { id: assets, label: _assets/, icon: content_image }
  - { id: config, label: mndsite.yaml, role: note, hue: 40, body: "title, theme, order" }
edges:
  - { from: docs, to: about, heads: [none, none] }
  - { from: docs, to: guide, heads: [none, none] }
  - { from: guide, to: setup, heads: [none, none] }
  - { from: guide, to: publish, heads: [none, none] }
  - { from: docs, to: assets, heads: [none, none] }
builds:
  - mark: [guide]
    text: A folder becomes a section of the sidebar.
  - show: [config]
    mark: [config]
    text: One YAML file holds the site-wide settings.
```

## One build

`mndsite build` reads the folder once and writes static files.

Ingest turns every page into an MDX page and writes the indexes: the sidebar, search and the
cards. Next.js then renders each page once. Nothing runs on the server afterwards.

```mndmap
nodes:
  - { id: docs, label: docs/, role: folder, hue: 210 }
  - { id: config, label: mndsite.yaml, role: note, hue: 40 }
  - { id: ingest, label: Ingest, kind: step 1 }
  - { id: next, label: Next.js, kind: step 2 }
  - { id: dist, label: dist/, role: folder, hue: 150, body: "HTML, assets, indexes" }
edges:
  - { from: docs, to: ingest, flow: true }
  - { from: config, to: ingest }
  - { from: ingest, to: next, label: pages + indexes, flow: true }
  - { from: next, to: dist, flow: true }
builds:
  - mark: [ingest]
    text: Ingest mirrors the folder and indexes it.
  - mark: [next]
    text: Next.js renders every page at build time.
  - mark: [dist]
    text: The result is a folder of static files.
```

## What readers get

One site, read four ways.

```mndmap
focus: [dist, pages, search, cards, feed]
nodes:
  - { id: dist, label: Static site, role: folder, hue: 150 }
  - { id: pages, label: Pages, icon: content_text, hue: 210, body: "Sidebar, breadcrumbs, sections" }
  - { id: search, label: Search, icon: content_list, hue: 260, body: "This site, or every MndSite site" }
  - { id: cards, label: Cards, icon: role_group, hue: 300, body: "A folder or a deck as a stack" }
  - { id: feed, label: Feed, icon: data_queue, hue: 30, body: "Dated posts, RSS, JSON Feed" }
edges:
  - { from: dist, to: pages }
  - { from: dist, to: search }
  - { from: dist, to: cards }
  - { from: dist, to: feed }
builds:
  - show: [pages, dist->pages]
    text: Pages follow the folder tree.
  - show: [search, dist->search]
    text: Search runs in the browser.
  - show: [cards, dist->cards]
    text: A folder or a deck shows as a stack of cards.
  - show: [feed, dist->feed]
    text: Dated posts make a feed to subscribe to.
```
