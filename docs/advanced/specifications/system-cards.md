---
title: System cards
moved_from: /specifications/system-cards/
description: How a site reads, checks and publishes its system cards
categories:
  - spec
status: preview
---

# System cards

A system card is a short Markdown file about one thing: a service, a tool, a team, a step. Put a few in a `cards`
folder beside `mndsite.yaml`, and the next build publishes them as data, for your pages to draw and for other tools to read. There is nothing to turn on.

```md
# Checkout

type: service
status: active
description: Takes the order and the payment.
purpose: One place where a sale is made.
inputs: basket, card details
outputs: paid orders
depends on: Ledger
```

Only a name and a description are needed.

## What the site gets [#gets]

| Address | What it is |
|---|---|
| `/system.json` | The cards as data. An index reads them, and so can any tool |
| `/cards/` | The site as cards, to move around in. A card shows the cards inside it, and one with a thick border opens onto more. The way down to where you are stays at the top left. The site's pages are a view of their own beside the diagrams, **Pages**. With `network` set, it opens on this site's cards with the other sites' round them, while the index answers |

The cards make no other pages. Where they are shown is yours to say:

- A [`cards` block](#blocks) draws them on any page.
- `card: Shop` in a page's [frontmatter](/configure/frontmatter) says the page is about that card. Drawings and the diagram then lead there.
  A card with no page leads to its `url`, else to its place in the diagram.
- A site whose cards are explored elsewhere sets `cards.explorer`, to a page of its own (`/app/`, or `/` for its front page) or to an app
  on another site. Its drawings open there, and the site has no `/cards/`.

A card may name a presentation of its own: `presentation: https://example.com/talk/`.

## Settings [#settings]

```yaml
cards: ./cards              # a folder, a page that holds cards, or a list of either; none for no cards
```

```yaml
cards:
  from: [./cards, ./README.md]
  explorer: /app/           # or an app on another site, in place of /cards/
  title: Our shop           # the system's title; the site's own when left out
  description: How it fits together
```

- `look.yaml` in the folder sets [the look](#look).
- `relations.md` in the folder sets [how cards relate](#relations).
- A README in the folder is passed over, except for cards written out in it.

## The look [#look]

```yaml
color by: card                   # or type, tag, none
cards:
  Checkout: green store           # a color, an icon, or both; also under types: and tags:
show: [type, description, tags, parts]
```

- `show` is what a card shows under its name and icon, in drawings and the diagram. A list has a name, a type and a line for each. Unsaid, it is all of them; `status` can be added, and gives each its icon.

## How work flows [#flow]

A drawing of the whole pipeline comes from `inputs` and `outputs` alone. Where one card's output has the same name as
another's input, the two are joined.

```md
# Shop

description: Everything between a basket and a parcel.
inputs: baskets
outputs: parcels
contains: Checkout, Warehouse
```

- `contains` puts cards inside this one. It is drawn round them, and what it takes and gives stands at either end.
- Brackets say more without changing the name: `docs (Markdown pages)` is joined to `docs`.

````md
```cards
show: flow
inside: Shop
```
````

`inside` may be left out for the whole system.

## How cards relate [#relations]

You decide which relations there are. `relations.md`, in the cards folder, defines each under a heading:

```md
# Relations

## depends on

description: Cannot do its work without the other.
color: blue

## embeds

description: Shows or holds the other inside itself.
also: includes, bundles
```

| Line | Says |
|---|---|
| `description` | What it means. It is shown in the legend and under a drawing |
| `color` | The color of its lines. Left out, it takes one no other has |
| `also` | Other words for it, with commas between |
| `found in` | Lines to draw without a card saying so: `page links`, `inputs and outputs` or `mentions` |

A card then uses one as a line: `embeds: Search`. Under a drawing, and in the diagram's legend, each relation it has is
explained. Without the file, a [standard set](https://github.com/kotulc/mndflow/blob/main/packages/cards/src/relations.ts) is used.

## On any page [#blocks]

A `cards` block shows cards anywhere in the site:

````md
```cards
show: links
cards: [Checkout, Ledger]
title: How a sale is made
```
````

| `show` | What it draws |
|---|---|
| `list` | The cards with a link to each |
| `links` | The cards and the lines between them |
| `grid`, `cards`, `steps`, `layers`, `numbers` | The cards, arranged |
| `compare` | The cards side by side, answering the same questions |
| `matrix` | The cards side by side, asked what you choose: `rows: [purpose, inputs, tags]`. With `columns: tag` and `rows: status`, the cards in a table by both. Either can be `status`, `type`, `tag` or `part of` |
| `profile` | One card with what goes in, what comes out, and what it works with |
| `around` | One card, `of: Checkout`, and everything it works with, wherever that is |
| `map` | Everything, the larger the more there is in it. `inside: Shop` for one card's own parts |
| `cycle` | The cards in a ring, each leading to the next |
| `board` | The cards in columns, `by: status`, `type` or `tag` |

`cards` names them in order; every top card when left out. Pressed, a drawing opens at
the same place in what explores the cards.
`card: Checkout`, in place of `show`, gives all one card says.

## In a presentation [#story]

A deck can draw the cards by name, so its slides change when the cards do. Write it as any deck, name the site's
`system.json` in its frontmatter, and show it on a page with a [`stack` block](/customize/presentations):

````md filename="docs/_assets/shop.md"
---
system: ../system.json
---

# How we sell

## Around the cart

What it works with.

```mndmap
layout: around
of: Cart
```
````

- `##` starts a slide. A `mndmap` block draws the cards it names.
- To start from a template: `mndmap new explain docs/_assets/shop.md --title "How we sell"`.

[Tell a story](https://kotulc.github.io/mndmap/get-started/stories/) has the rest.

## When something is wrong [#errors]

A card that cannot be published stops the build. The message names the file, the line and what to do:

```text
The cards need a change before they can be published:
  checkout.md:1  Checkout: it relates to "Leger", and there is no such card. Did you mean Ledger?
```

What would only make the cards better is printed as a tip.
