---
title: Presentations
moved_from: /features/presentations/
description: Play an mndmap deck inside a page, from YAML or from a Markdown page
categories:
  - features
tags:
  - mndmap
  - decks
related:
  - title: Site Projects
    url: /advanced/site-projects
  - title: Content Pipeline
    url: /advanced/content-pipeline
status: preview
---

# Presentations

import Deck from '@site/Deck'

MndSite ships [mndmap](https://github.com/kotulc/mndmap), which plays decks of drawings with
motion. A deck can be a YAML file or a Markdown page: each `##` section is a slide, its first
paragraph the slide's line, and a fenced `mndmap` block its drawing and builds. What comes before
the first section is its cover: the title, a line, and a picture beside them, the page's `cover` in
its frontmatter or else the deck's first drawing.

The deck below is a Markdown page in this site's `_assets/decks/`. Step through it with the
arrows, swipe on a phone, or press **Present** to open it over the whole window.

<Deck src="/_assets/decks/mndsite.md" />

## Playing a deck [#playing]

Add a `Deck` component to the site's `site/components/` (see
[Site Projects](/advanced/site-projects#mndmap-deck)), then place it in any page:

```mdx
import Deck from '@site/Deck'

<Deck src="/_assets/decks/mndsite.md" />
```

| Prop | Value |
|---|---|
| `src` | The deck under `_assets/`: `.yaml` for a deck file, `.md` for a Markdown page |
| `start` | The slide to open at, from 1 |

## Stacks [#stacks]

A `stack` block shows a deck closed, as a pile of cards. Pressing it plays the deck over the whole window, and
**Close** or Esc returns to the page. It needs no component or import, so it works in a `.md` page:

````md
```stack
deck: /_assets/decks/mndsite.md
```
````

A folder of pages is a stack too: first its pages as cards, then a slide for each page with its sections and a
link to read it.
A list puts several side by side:

```stack
- deck: /_assets/decks/mndsite.md
- pages: /features/
  title: Features
  text: Every feature page, as cards
```

| Key | Value |
|---|---|
| `deck` or `pages` | A deck file, or the address of a folder of pages |
| `title`, `text` | Its name and line, when not the deck's own |
| `cover` | A picture for its face; else the deck's own `cover`, else its first drawing |
| `start` | The slide it opens at, from 1 |

## A stage [#stage]

A `stage` block shows projects or pages one at a time, large, to scan between by swiping, the arrows or the dots.
Pressing a neighbour brings it on stage; pressing the one on stage opens it. In a page it is as wide as the
article, so a page can have one for each of its sections.

````md
```stage
- title: One
  text: What it is
  image: /assets/one.jpg
  open: https://example.org/one/app/
  learn: /projects/one/
  docs: https://example.org/one/
- { title: Two, text: What it is, image: /assets/two.jpg, learn: /projects/two/ }
```
````

| Button | Leads to |
|---|---|
| `open` | The app itself, ready to use |
| `learn` | A page that explains it: an overview, presentations |
| `docs` | Its own published docs |

Each needs at least one. The picture opens the first given.

`pages: /projects/` in place of the list shows that folder's pages, each with its `cover`. On a
[landing page](/advanced/site-projects#landing) a stage has the whole width.

## A grid [#grid]

A `grid` block takes the same items as a [stage](#stage) and shows them all at once, each a picture and its name. A press leads to
`open`, or without it to `learn` or `docs`. `pages: /projects/` lists a folder's pages by their covers.

````md
```grid
- title: The shop
  image: /_assets/shop.jpg
  open: /projects/shop/
```
````

## Showing how a block was written [#source]

`source` after a block's kind shows the block, and under it what was written. It works for `stage`, `stack`, `network` and `cards`:

````md
```stack source
deck: /_assets/decks/mndsite.md
```
````

## Presenting [#presenting]

In a page the deck shows one slide at a time. **Present** opens it over the whole window;
**Close** or Esc returns to the page where it was left. While presenting, the bar also shows
every slide at once:

- **Grid**: every slide as a tile, the picked one told below.
- **Stack**: the slides beside the picked one, drawn large.

## On a phone [#phone]

- The player takes the screen's shape: 16:10 when wide, 3:4 under 640px.
- A laid-out drawing turns to run down an upright stage. A drawing with given positions keeps
  them; pinch or double-tap zooms it.
- Swipe moves between slides; **Present** fills the screen.
