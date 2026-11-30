---
title: Styling
categories:
  - features
tags:
  - css
  - theming
  - nextra
related:
  - title: Features Overview
    url: /features
  - title: Metadata Display
    url: /features/metadata
  - title: Configuration
    url: /configuration
version: 0.3
status: stable
---

# Styling

Choose a built-in theme for site-wide colors and typography. For deeper changes,
this guide shows where MndSite’s CSS lives and how to style page chrome, cards,
and facet chips. Nextra supplies the surrounding docs layout.

## Where styles live

| File | Purpose |
|------|---------|
| `styles/global.css` | Theme variables, site chrome, sidebar, and reading cards |
| `components/feed/feed.css` | Shared card and feed styles |
| `_app.jsx` | Root-level Next.js app wrapper; imports `global.css` |
| `pages/_app.jsx` | Auto-copied from `_app.jsx` by `ingest.js` on each run |

`_app.jsx` at the project root is the canonical source. The ingest pipeline
copies it into `pages/` automatically, so edits to `_app.jsx` are preserved
across ingest runs. Do not edit `pages/_app.jsx` directly.

## Site CSS variables

`styles/global.css` defines a set of `--site-*` design tokens at the top of the
file. They adapt to Dark, Light, Modern, and Neo. Light and Dark use the configured
`theme.color` palette. Modern and Neo provide their own primary colors.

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
.my-element { color: var(--site-gray-600); }
```

The reading-card hint blends the feed accent with the muted feed text color.


## Nextra's internal Tailwind

Nextra bundles Tailwind and applies it with an `nx-` prefix on its own elements
(e.g. `nx-text-gray-500`, `nx-flex`). These are Nextra-internal and should not
be added to your own components. To override Nextra element styles, target the
semantic class names Nextra exposes instead:

```css
/* MndSite's navbar search input */
.nextra-nav-container input[type="search"] { border-radius: 0.5rem; }

/* Nextra's sidebar */
.nextra-sidebar { font-size: 0.875rem; }

/* Nextra's content wrapper */
.nextra-content { max-width: 52rem; }
```

Inspect the rendered HTML with browser DevTools to find the correct selector.
Prefer scoped overrides over broad element resets to avoid breaking Nextra's
built-in styles.

## Adding custom styles

1. Open `styles/global.css` and add your CSS at the end.
2. Use `--site-*` variables for any color that should adapt to dark mode.
3. Restart the dev server (`npm run dev`) if a newly added class does not apply —
   Next.js hot-reloads JS but occasionally misses CSS-only changes.

## Page layout structure

The custom h1 (`PageTitle` in `theme.config.jsx`) wraps the page chrome:

```
Nextra layout
├── Navbar (title, search, and configured actions)
├── Left nav (Nextra)
├── main
│   ├── Breadcrumbs and title row         (with inline Contents on narrow screens)
│   ├── Page metadata                     (display.header)
│   └── MDX body                          (with optional reading cards)
└── Right TOC column (Nextra, ≥ xl)
    ├── Page sections                        (Nextra heading list when sections are enabled)
    └── PageContents                        (Description, Related Pages, Related Links, Recent Posts)
```

When `sections` is omitted from `display.toc`, `PageContents` renders the entire sidebar.
When it is listed, Nextra renders the heading list and scroll-spy before `PageContents`.

The `.page-contents-*`, `.contents-*`, `.page-crumbs`, and `.panel-label` classes in
`global.css` style these regions. Nextra pins the right column sticky with its own
scrollbar — that default is preserved.

## Chips

Facet values render as rectangular chips via `TagList` and the shared `Chip` component.
Each declared facet gets a generated `.chip-{facetName}` color pair in `theme.config.jsx`
(from the facet's configured hue). Undeclared facet groups use `.chip-custom`. The neutral
`.chip-tag` and destructive `.chip-danger` variants remain for generic Chip use.

To change chip appearance, edit the generated facet rules in `theme.config.jsx` (via
`chip_rules`) or override `.chip`, `.chip-custom`, `.chip-tag`, and `.chip-danger` in
`styles/global.css`.
