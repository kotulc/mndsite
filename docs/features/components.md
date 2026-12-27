---
title: Components
description: The components that draw each page, and how to add your own from MDX
categories:
  - development
tags:
  - components
  - customization
reading_cards: [component-reference]
reading_cards_depth: 3
related:
  - title: Styling
    url: /features/styling
  - title: Frontmatter
    url: /frontmatter
  - title: Configuration
    url: /configuration
status: stable
---

# Components

Learn which components render page titles, navigation, search, feeds, and reading
cards. This guide also shows how to import your own components from MDX.
Built-in components live under `components/` and use settings from `mndsite.yaml`.


## Current components

| Component | File | Where rendered |
|-----------|------|----------------|
| `Breadcrumbs` | `Breadcrumbs.jsx` | Above page title — `display.crumbs` |
| `PageHeader` | `PageHeader.jsx` | Under title — date and reading time from `display.header` |
| `Browse` | `Browse.jsx` | Pages listing for published pages linked from the navbar and article labels |
| `CardsView` | `CardsView.jsx`, `cards/` | Navbar — `browse` opens the site as cards when `cards_view` is on |
| `TagList` | `TagList.jsx` | Under `PageHeader` — facet chips from `display.header` |
| `PageContents` | `PageContents.jsx` | Desktop sidebar and inline panel (`display.toc`) |
| `ReadingArticle` | `ReadingArticle.jsx` | Optional section cards with deep links |
| `SiteSearch` | `SiteSearch.jsx` | Navbar search for Pages or the current Feed |
| `PublishedFeed` | `feed/` | Selected dated posts as cards |
| `Chip` | `Chip.jsx` | Used by `TagList` — class `chip-{facetName}` |
| `SiteFooter` | `SiteFooter.jsx` | Site-wide footer |
| `GitHubLink` | `GitHubLink.jsx` | Navbar — `display.navbar` includes `github` |
| `ThemeToggle` | `ThemeToggle.jsx` | Navbar — `display.navbar` includes `theme` |
| `FeedLink` | `FeedLink.jsx` | Navbar — `display.navbar` includes `feed` |
| `AppFrame` | `AppFrame.jsx` | The app of a `layout: app` page |
| `AutoRedirect` | `AutoRedirect.jsx` | Generated directory landing pages only |


## Component reference

### Breadcrumbs

The trail starts with the configured site title and ends with the current page label. On a nested page it reads, for example, **MndSite / Features / Components**. The site and ancestor sections are links. Set `display.crumbs: false` to hide the trail.

### PageHeader

Renders publication date and reading time on one line when listed in `display.header`.
Returns null when neither value is present.

### ReadingArticle

The first section opens by default. **[Continue reading]** marks the next card in
reading order, and fragment links open the target card and its parent. Sections a page
leaves out of its `reading_cards` list read in place between the cards. Enable cards
or change their depth in YAML or page frontmatter. [Reading cards](/configuration#reading-cards)

### CardsView

The Browse Pages button with `cards_view` on. It loads `public/cards.json` and the
deck code in `components/cards/` on first open, and draws the deck in the article column.
The cards themselves are mndmap's (`table`), as in its decks; `components/cards/` keeps the
panel, picking, keys and addresses. Panel styles are in `styles/cards.css`.
[Cards view](/configuration#cards-view)

### TagList

Links each configured label to matching pages in the Pages listing. Renders facet values as chips below `PageHeader`. Each chip uses class `chip-{facetName}`
with colors generated from the facet's configured hue. Undeclared facet groups fall back to
`chip-custom`. Returns null when the chip list is empty.

### PageContents

Renders the description and headings configured by `display.toc`, followed by **Related Pages**,
**Related Links**, and **Recent Posts** when they have content. Related Pages collects
internal links and frontmatter recommendations. Related Links includes external article
links and destinations configured in `related_links`.

On wide screens, the heading list comes first when `sections` is listed in `display.toc`. `TocExtra` renders the description and remaining sections below it.
On narrow screens, the **Page contents** button opens the same content in an inline panel.

### SiteFooter

Renders an optional site icon, credits, and the build timestamp. Set `footer` to
replace the credits. The `support` block adds a linked banner above the footer.

### GitHubLink / ThemeToggle / FeedLink

Navbar icons rendered when their token appears in `display.navbar`. Each returns null when
its prerequisite is missing (`repo_url` for the repository link, a Feed path or RSS URL for the feed icon). The feed icon opens Feed when a public path is configured or links directly to
RSS otherwise. The navbar theme control cycles through Dark, Light, Modern, and Neo.


## Consumer components

Point `components:` in `mndsite.yaml` at a folder of your components. Each build copies the
whole folder, subfolders included, and MDX pages import from it by `@site/`:

```yaml
components: ./site/components
```

```mdx
import Widget from '@site/Widget'

<Widget />
```

Components may import packages the site installs itself. [Site Projects](/features/site-projects#components)


## Adding a new component

**1.** Create the component file under `components/`.

**2.** Add styles to `styles/global.css` using the suite's `--mnd-*` tokens where colors should
adapt to theme — see [Styling](/features/styling).

**3.** Wire into `theme.config.jsx` for site-wide use, or import from MDX / the `components:`
config path for page-local use.

**4.** Read page metadata via `useSection()` from `SectionContext`, or the page index built
from `site-meta.json` in `theme.config.jsx`.


### Search and feed components

`Browse` renders compact site-wide results. `PublishedFeed` renders selected dated posts using
the shared feed-card styles. [Pages and search](/configuration#pages-and-search) · [Publishing](/features/publishing#feed)
