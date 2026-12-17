---
date: 2026-03-08
categories:
  - roadmap
tags:
  - planning
status: draft
---

# Roadmap

MndSite is the publisher of the mnd suite. Its direction follows the suite's: one look, one card
and one slide player across mndmap, mndflow and the sites MndSite builds. The
[feature overview](/features) describes what ships today.

## Shipped foundation

- Markdown and MDX rendering with a folder-based navigation tree.
- Search with label filters, optionally across every MndSite site.
- The cards view and reading cards, keeping stable heading anchors.
- Dated post cards, RSS, JSON Feed, and OPML recommendations.
- mndmap decks played inside pages; the suite's tokens in four themes.
- Static export through the CLI, containers, and CI.

## Next

| Direction | Why |
|---|---|
| Share the cards view's code with mndmap | One card implementation across the suite, in place of two |
| Publish decks written in mndflow | A model's tour, readable on any screen |
| Check every screen on a physical phone | Touch has only been checked with emulated events so far |

## Publishing boundary

Site organization, metadata, diagrams and posts stay in the source tree. The export stays an
ordinary build step for any static host. [Renderer Architecture](/specifications/specification)
