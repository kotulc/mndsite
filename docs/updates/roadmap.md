---
date: 2026-03-08
categories:
  - roadmap
tags:
  - planning
status: draft
---

# Roadmap

This draft describes the direction for reading and publishing. It builds on
section cards and search, with room to bring more article context into discovery
while preserving the source tree and heading links. The
[feature overview](/features) describes what ships today.

## Current foundation

- Portable Markdown and MDX rendering with a folder-based navigation tree.
- Site-wide discovery, reading cards, and shareable search and label filters.
- Dated post cards, RSS, JSON Feed, and optional OPML recommendations.
- Reproducible static export through the CLI, containers, and CI.

## Reading and discovery

Treat long documents as sequences of short sections. The article keeps the full
text and stable heading anchors, while the first card, the **Continue reading**
hint, and search deep links guide readers through it.

A future experiment could bring selected sections into Pages as section-size
excerpts or cards. It should keep links to the original page and section and
preserve the contract for dated posts and subscriptions.

## Upstream signals

If an upstream workflow supplies richer search or visual metadata, evaluate
whether a static renderer can use it without adding a model or service to each
build. Search uses text and frontmatter today, and themes are configured
explicitly. [Configuration](/configuration)

## Publishing boundary

Keep site organization, metadata, diagrams, and posts in the source tree or
upstream. The export stays an ordinary build step for any static host.
[Renderer Architecture](/specifications/specification)
