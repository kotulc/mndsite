---
title: About
description: How mndsite turns publication-ready Markdown into static pages, search, and feeds
categories:
  - reference
tags:
  - overview
  - pipeline
related:
  - title: Getting Started
    url: /getting-started
  - title: Content Pipeline
    url: /features/content-pipeline
version: 0.3
status: stable
---

# About mndsite

A portable static site renderer for publication-ready Markdown and MDX. Give mndsite
a content directory and `mndsite.yaml`, and publish the resulting files on a static host.

![Hand-prepared content or mndmap output goes into mndsite with mndsite.yaml. Mndsite exports static pages, assets, search, and optional feeds.](images/pipeline.svg)


## Purpose

Keep pages, frontmatter, and assets together in an ordinary content tree. Mndsite
uses Next.js and Nextra to mirror that tree into a navigable website with page
metadata, search, and optional subscriptions. The CLI and Docker image produce the
same static export, with `dist/` as the default output directory.


## Publishing with Trendly

Open the content repository in Trendly to preview posts and choose which drafts to
publish. Editors and agents work on the same Markdown files. The next mndsite build
uses those files and the saved publication settings to create the public
[Feed](/updates), RSS, and JSON Feed. See [Publishing with Trendly](/updates/publishing-with-trendly).

## Pipeline split

- **Prepare** the folder structure, links, and frontmatter in the source tree or upstream. Use mndmap when you want diagram fences rendered into the Markdown tree before export.
- **Render** the prepared tree with mndsite. It preserves page routes and uses supplied frontmatter and `nav_order` to build navigation, page metadata, and discovery.
- **Deploy** the static output through your own hosting or CI workflow. The repository includes a GitHub Pages example. See [Deployment](/features/deployment).


## How It Works

Set `content` in `mndsite.yaml`, then run `node scripts/cli.js build --config mndsite.yaml`
from the renderer checkout. The [Getting Started guide](/getting-started) covers
local builds, preview, and the optional mndmap step.


## Features

- **Find pages** by text or frontmatter labels. Share a search or filter using its URL. [Pages and Browse](/configuration#pages)
- **Read in sections** with optional collapsible cards, stable heading links, and a hint to continue to the next card. [Reading cards](/configuration#reading-cards)
- **Publish updates** as post cards, RSS, and JSON Feed. Recommend other feeds through an optional OPML blogroll. [Updates and subscriptions](/configuration#updates-and-subscriptions)
- **Adapt the site** with display settings, four themes, and optional custom components and assets. [Configuration](/configuration)

## Roadmap

The direction is to make long documents easier to explore while keeping full
articles, heading links, and the source tree intact. Reading cards and section
search already follow that model. Future experiments can explore showing selected
sections in discovery while leaving content preparation and hosting to the author.
