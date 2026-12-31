---
title: Landing pages
description: A front page in Markdown that moves as it is read, with eight templates and thirteen illustrations to try
categories:
  - features
tags:
  - markdown
  - landing
related:
  - title: Pictures, video and forms
    url: /customize/blocks
  - title: Styling
    url: /customize/styling
  - title: A landing page of your own components
    url: /advanced/site-projects#landing
---

# Landing pages

A landing page is one Markdown file. Each `##` is a section, and a `section` block under it says what the section shows.
A **template** says how the reader goes from one to the next. The words and the illustrations are the same in all of them, so
you can try each template on the page you have.

## Start one [#start]

````md
---
title: Home
layout: landing
landing:
  template: morph
  switch: true
---

# What this is about.

A sentence or two.

[See the projects](/projects/) [About](/about/)

```section
show: pixels
image: /assets/logo.png
```

## The first thing to know

Why it matters, in a line.

```section
label: Research
show: network
layers: [4, 7, 7, 3]
see: /projects/first/
```
````

- Name it `index.md` to make it the site's front page.
- What comes before the first `##` is the opening. Its links are buttons.
- A paragraph of nothing but links becomes a row of them.
- `parts: [_parts/more.md]` in the frontmatter adds the sections of other files, in order.

## Try the templates [#templates]

With `switch: true` a bar at the foot of the page changes the template, colors, look, backdrop and type. **Settings** in it shows
the YAML of the page and of the section in view, to copy into your file. What you pick is kept in the address, so you can send it.
Take `switch` out once you have picked.

| `template` | How it moves |
|---|---|
| `morph` | One drawing stays while the words scroll past, and its blocks become what each section shows |
| `thread` | One line runs down the page and draws the frame of each illustration |
| `journey` | Scrolling goes sideways, over a land of columns |
| `map` | Every section has its place on one plane. The end looks at all of them, and each can be pressed |
| `matrix` | A wall of all the illustrations, whose rows and columns open round the one in turn |
| `depth` | The sections stand one behind another, and scrolling goes through them |
| `statement` | Large words that light up as they are read |
| `notebook` | Each section is a cell: its own settings are typed in, and what they draw comes out |

## The page's settings [#settings]

All of them go under `landing:` in the frontmatter. `landing: thread` alone is enough.

```yaml
landing:
  template: thread
  switch: [thread, map]        # true for all eight, or those to choose from
  colors: plasma               # or your own, in order: ["#6a1b9a", "#d5546e", "#f7b14a"]
  look: blocks
  backdrop: lattice
  type: plain
  pace: 1
  blocks: 360
```

| Setting | Takes |
|---|---|
| `template` | One of the eight above. `morph` when left out |
| `switch` | `true`, `false` or a list of templates |
| `colors` | `accent`, `mono`, `identity`, `plasma`, `viridis`, `ember`, or a list of your own |
| `look` | `blocks`, filled in the page's colors, or `lines`: outlined cards in grey, thin lines between loose blocks, and the color kept for what is lit |
| `backdrop` | `none`, `lattice`, `grid` or `field` |
| `type` | `plain`, `mono` or `serif`, for the headings |
| `pace` | How much scrolling a section takes: `0.5` is quick, `3` slow |
| `blocks` | How many blocks a picture is made of, from 60 to 900 |

## A section's settings [#sections]

Besides [what it shows](#illustrations), a section takes:

| Setting | Does |
|---|---|
| `label` | A few words over the heading |
| `see` | The pages it leads to, as cards. A page of the site brings its own title, description and `cover` |
| `open` | Where a press on the illustration leads |
| `alt` | What the illustration shows, for readers who can't see it |
| `side` | `left` or `right`: where the illustration stands in `thread` |
| `at` | `[column, row]`: the section's place in `map` |
| `height` | `0` to `1`: how high the land is there in `journey` |
| `wide` | `true` for a [plain section](#wide) under all that moves |

A page on another site needs its own words:

```yaml
see:
  - /projects/first/
  - url: https://example.org/
    title: Another site
    text: What is there
    image: /_assets/another.jpg
```

### Sections that stay still [#wide]

`wide: true` puts a section across the page, under the moving part, the same in every template. It suits a table, a carousel, a
form or a component of yours. These sections come last.

````md
import Prices from '@site/Prices'

## What it costs

<Prices />

```section
wide: true
```
````

### A face of your own for the headings [#face]

In a stylesheet of your [`styles`](/configure/configuration) folder:

```css
:root { --landing-face: "Your Face", sans-serif; }
```

## The illustrations [#illustrations]

Each works in a `section` block, and in any page as a `visual` block with the same words. These are `visual` blocks.

### Pixels [#pixels]

A picture's outline, or a drawing in text, in cells that keep changing. In a drawing, `.` is empty, `0` to `9` a fixed place
along the colors, and any other letter a cell that changes.

```visual source
show: pixels
drawing: |
  XX.....XX
  XXX...XXX
  XXXX.XXXX
  XX.XXX.XX
  XX..X..XX
  XX.....XX
  XX.....XX
```

With `image` in place of `drawing`, `across` is how many cells wide it is, up to 48. The picture needs a clear background.

### Network [#network]

Layers of units, and a signal that goes through them.

```visual source
show: network
layers: [4, 7, 7, 3]
names: [Input, "", "", Output]
```

### Matrix [#matrix]

Cells of changing values, with the sum of each row and column.

```visual source
show: matrix
columns: 18
rows: 9
```

The values are made up. For numbers of your own, use a chart.

### Chart [#chart]

Bars, lines, or both.

```visual source
show: chart
bars: [3, 5, 4, 8, 7, 11]
lines: [2, 4, 5, 6, 9, 10]
names: [Jan, Feb, Mar, Apr, May, Jun]
```

`lines` can be a list of several: `[[1, 2, 4], [3, 3, 5]]`.

### Flow [#flow]

Named cards by `[column, row]`, and what goes from one to the next.

```visual source
show: flow
nodes:
  Question: [0, 0]
  Data: [0, 2]
  Model: [1, 1]
  Answer: [2, 1]
edges:
  - Question -> Model
  - Data -> Model
  - Model -> Answer
mark: Model
```

### Page [#page]

A web page, with someone reading down its list.

```visual source
show: page
```

### Slide [#slide]

Up to four cards on a slide, and the rest of the deck under it.

```visual source
show: slide
cards: [Question, Model, Answer]
mark: Model
```

### Terms [#terms]

Words as cards, lit in turn. `columns` sets how many stand side by side.

```visual source
show: terms
terms: [Design, Development, Testing, Support]
```

### Ridge [#ridge]

A skyline from a list of heights, and someone on the way over it.

```visual source
show: ridge
heights: [0.2, 0.5, 0.35, 0.8, 0.6, 1]
```

### Loose [#loose]

Blocks before they mean anything. A section that shows nothing has these in `morph`. With `look: lines` they are fewer, with lines from
one to another.

```visual source
show: loose
```

### Pictures [#pictures]

`picture` is one, made of blocks before it is clear. `pictures` is several in turn, and `compare` two to wipe between.

```yaml
show: picture
image: images/first.jpg
open: /projects/first/
```

```yaml
show: pictures
every: 4                       # seconds
images:
  - { image: images/one.jpg, title: The first, open: /one/ }
  - images/two.jpg
```

```yaml
show: compare
before: images/2020.jpg
after: images/now.jpg
names: [2020, Today]
```

## Readers who want less motion [#motion]

- Every landing page has a pause button.
- For a reader whose system asks for less motion, nothing moves by itself and each scene changes at once.
- The words are ordinary HTML: search, screen readers and pages without scripts have all of them.
- Drawings rest while they are out of sight.
