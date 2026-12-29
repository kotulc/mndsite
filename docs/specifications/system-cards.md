---
title: System cards
description: How a site reads, checks and publishes its system cards
categories:
  - spec
status: preview
---

# System cards

A system card is a short Markdown file about one thing: a service, a tool, a team, a step. Put a few in a `cards`
folder beside `mndsite.yaml`, and the next build publishes them. There is nothing to turn on.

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
| `/system/` | The overview, one page: every card, how work [flows](#flow) through them and how they [relate](#relations), where they do, and the presentation. With `?present` the presentation opens at once |
| `/components/<card>/` | A page for each card: what it says, as a table, its prose, and its parts. The card that holds all the rest is at `/system/<card>/` |
| `/system/explore/` | The site's Cards view, to move around in. A card shows the cards inside it. One with a thick border opens onto more, and a stack of slides is a presentation, never both, as in MndFlow and MndMap. The way down to where you are stays at the top left. A card's pages are a view of their own beside its diagrams, **Pages**. With `network` set, it opens on this site's cards with the other sites' round them, while the index answers |
| `/system.md` | The deck behind the presentation |
| `/system.json` | The cards as data, which an index reads |

A card may name a presentation of its own: `presentation: https://example.com/talk/`.

These are two ordinary folders of the site, and `nav_order` and `display.ribbon` take them like any other. A link to both: `{ title: Overview, url: /system/, pages: [system, components] }`.

A small part, with no prose and no parts of its own, is shown on the page of the card it is in.

## Settings [#settings]

```yaml
cards: ./cards              # a folder, a page that holds cards, or a list of either; none for no cards
```

```yaml
cards:
  from: [./cards, ./README.md]
  path: /system/            # the folder of the whole: the overview and the diagram
  components: /components/  # the folder of the cards' pages
  name: System              # the first folder's name in the sidebar
  title: Our shop           # the system's title; the site's own when left out
  description: How it fits together
```

- `look.yaml` in the folder sets [the look](#look).
- `relations.md` in the folder sets [how cards relate](#relations).
- `deck.md` in the folder replaces the generated deck.
- A README in the folder is passed over, except for cards written out in it.

## The look [#look]

```yaml
color by: card                   # or type, tag, none
cards:
  Checkout: green store           # a color, an icon, or both; also under types: and tags:
show: [type, status, description, tags, parts]
```

- `show` is what a card shows under its name and icon, in drawings and the diagram. A list has a name, a type and a line for each, and a card's own page shows everything.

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
| `profile` | One card with what goes in, what comes out, and what it works with |
| `board` | The cards in columns, `by: status`, `type` or `tag` |
| `open` | The buttons to the diagram and the deck |

`cards` names them in order; every top card when left out. A drawing opens in the player when pressed.
`card: Checkout`, in place of `show`, gives all one card says.

## When something is wrong [#errors]

A card that cannot be published stops the build. The message names the file, the line and what to do:

```text
The cards need a change before they can be published:
  checkout.md:1  Checkout: it relates to "Leger", and there is no such card. Did you mean Ledger?
```

What would only make the cards better is printed as a tip.
