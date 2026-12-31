---
title: Styling
moved_from: /features/styling/
description: Themes, the suite's design tokens, and where MndSite's CSS lives
categories:
  - features
tags:
  - css
  - theming
related:
  - title: Features Overview
    url: /get-started/features
  - title: Components
    url: /customize/components
  - title: Configuration
    url: /configure/configuration
status: stable
---

# Styling

Choose a built-in theme for site-wide colors and typography. For deeper changes,
this guide shows where MndSite’s CSS lives and how to style page chrome, cards,
and facet chips.

## Where styles live

| File | Purpose |
|------|---------|
| `styles/global.css` | Theme variables, site chrome, sidebar, and reading cards |
| `components/feed/feed.css` | Shared card and feed styles |
| `_app.jsx` | Root-level app wrapper; imports `global.css` |
| `pages/_app.jsx` | Auto-copied from `_app.jsx` by `ingest.js` on each run |

`_app.jsx` at the project root is the canonical source. The ingest pipeline
copies it into `pages/` automatically, so edits to `_app.jsx` are preserved
across ingest runs. Do not edit `pages/_app.jsx` directly.

## Site CSS variables

Colours, type and sizes come from the mnd suite's tokens (`--mnd-*` in `mndmap/theme.css`,
imported first), shared with mndmap's players and mndflow. They adapt to Dark, Light, Modern
and Neo. Light and Dark take their accent from `theme.color`; Modern and Neo bring their own.
`theme.typeset` sets `--mnd-font`.

Prefer the `--mnd-*` tokens in new styles. `styles/global.css` keeps its older `--site-*` names
as aliases of them:

```css
/* Gray scale */
--site-gray-100   /* very light background tint */
--site-gray-200   /* borders and dividers */
--site-gray-400   /* disabled / placeholder */
--site-gray-500   /* secondary text */
--site-gray-600   /* body text */
--site-gray-900   /* headings */

/* Primary accent */
--site-primary-100  /* light accent background */
--site-primary-600  /* link color */
--site-primary-700  /* link hover */
```

Use these variables in component styles so colors adapt to the active theme.

```css
.my-element { color: var(--mnd-dim); border-color: var(--mnd-line); }
```

The suite's parts are available too: `.mnd-tool` (icon buttons), `.mnd-chip` and `.mnd-card`.
Controls reach `--mnd-target`, 40px on a touch screen.

The reading-card hint blends the feed accent with the muted feed text color.


## Styling existing elements

Use selectors for the part of the layout you want to change. For example:

```css
.reading-card-title { gap: .5rem; }
.site-footer { text-align: center; }
```

Inspect the rendered page to find the element and prefer scoped rules.

## Adding custom styles

In a site of your own, name a folder of CSS files and leave MndSite's alone:

```yaml
styles: ./site/styles
```

Each `.css` file in it comes after MndSite's, in order of name. In MndSite itself:

1. Open `styles/global.css` and add your CSS at the end.
2. Use `--mnd-*` tokens for any color that should follow the theme.
3. Restart the dev server (`npm run dev`) if a newly added class does not apply.

## Page layout structure

The custom h1 (`PageTitle` in `theme.config.jsx`) wraps the page chrome:

```
Site layout
├── Navbar (title, search, and configured actions)
├── Left navigation
├── main
│   ├── Breadcrumbs and title row         (with inline Contents on narrow screens)
│   ├── Page metadata                     (display.header)
│   └── MDX body                          (with optional reading cards)
└── Right TOC column (wide screens)
    └── PageContents                      (the views, then display.toc)
```

The sidebar's sections are the suite's side panel, shared with the diagram's: `.mnd-side`, `.mnd-block` and `.mnd-rows` in
`mndmap/theme.css`. `components/Block.jsx` draws one. The breadcrumbs are `.mnd-crumbs` there, an app's too. The `.page-contents-*` classes in `global.css` style
what is this site's own. The right column stays pinned and has its own scrollbar.

### The frame [#frame]

The navbar, the ribbon, the page and the footer stand on one grid, so their edges line up at every width. Every kind of
page has the same grid, an app and the Cards view too, so nothing moves on the way from one to another. The columns stand
at the window's edges, with the article in the middle. `styles/frame.css` is the only file that sets it, by these variables:

| Variable | Is |
|---|---|
| `--frame-main` | The widest the article gets, and the search over it: `52rem` |
| `--frame-pad` | The space at the window's sides |
| `--frame-side` | The width of the left and right columns, one size so that the search is in the middle |
| `--frame-gap` | The space between columns |

- To change a width, change its variable on `html`. Every part follows. A padding on one part puts it out of line.
- Your own components on a landing page: add the class `site-frame`, or use `padding-inline: var(--frame-pad)`.
- `node scripts/check-frame.mjs http://localhost:3000 / /docs/` measures the pages you name in a browser. It says what is out of
  line, and what moves from one page to the next: name a page, the Cards view and an app at least. `--browser firefox` or `webkit`
  and `--scrollbars` run it another way.

## Chips

Facet values render as rectangular chips via `TagList` and the shared `Chip` component.
Each declared facet gets a generated `.chip-{facetName}` color pair in `theme.config.jsx`
(from the facet's configured hue). Undeclared facet groups use `.chip-custom`. The neutral
`.chip-tag` and destructive `.chip-danger` variants remain for generic Chip use.

To change chip appearance, edit the generated facet rules in `theme.config.jsx` (via
`chip_rules`) or override `.chip`, `.chip-custom`, `.chip-tag`, and `.chip-danger` in
`styles/global.css`.
