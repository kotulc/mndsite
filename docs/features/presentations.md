---
title: Presentations
description: Play an mndmap deck inside a page, from YAML or from a Markdown page
categories:
  - features
tags:
  - mndmap
  - decks
related:
  - title: Site Projects
    url: /features/site-projects
  - title: Content Pipeline
    url: /features/content-pipeline
status: preview
---

# Presentations

import Deck from '@site/Deck'

MndSite ships [mndmap](https://github.com/kotulc/mndmap), which plays decks of drawings with
motion. A deck can be a YAML file or a Markdown page: each `##` section is a slide, its first
paragraph the slide's line, and a fenced `mndmap` block its drawing and builds.

The deck below is a Markdown page in this site's `_assets/decks/`. Step through it with the
arrows, swipe on a phone, or open the overview from the player's bar.

<Deck src="/_assets/decks/mndsite.md" />

## Playing a deck [#playing]

Add a `Deck` component to the site's `site/components/` (see
[Site Projects](/features/site-projects#mndmap-deck)), then place it in any page:

```mdx
import Deck from '@site/Deck'

<Deck src="/_assets/decks/mndsite.md" view="overview" />
```

| Prop | Value |
|---|---|
| `src` | The deck under `_assets/`: `.yaml` for a deck file, `.md` for a Markdown page |
| `start` | The slide to open at, from 1 |
| `view` | `overview` opens the slide overview; full screen by default |

## The overview [#overview]

The bar's overview button shows every slide at once: as a **grid** with the picked slide told
below, or as a **stack** beside the picked slide drawn large. A wide player opens the stack, an
upright one the grid; the reader can switch in a player 600px wide or more.

## On a phone [#phone]

- The player takes the screen's shape: 16:10 when wide, 3:4 under 640px.
- A laid-out drawing turns to run down an upright stage. A drawing with given positions keeps
  them; pinch or double-tap zooms it.
- Swipe moves between slides; the bar's buttons pick the overview or full screen.
