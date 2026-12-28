---
title: Configuration
description: Every mndsite.yaml setting, its default, and what it controls
categories:
  - reference
tags:
  - yaml-config
  - deployment
related:
  - title: Frontmatter
    url: /frontmatter
  - title: Getting Started
    url: /getting-started
  - title: Deployment
    url: /features/deployment
status: stable
reading_cards: [navigation-order, pages-and-search, cards-view, frontmatter-mappings, display, reading-cards, theme, colormaps, related-links, support-banner, build-options]
---

# Configuration

`mndsite.yaml` holds site-wide settings: paths, navigation order, how frontmatter is
read and shown, the feed selection, and the theme. Facts about a single page belong
in that page's [frontmatter](/frontmatter). [Core rules](/about#rules)

Only `title` is required. `npx github:kotulc/mndsite init` writes a starting config.
Relative paths resolve from the YAML file's folder. Unknown or retired keys are
ignored. The [changelog](https://github.com/kotulc/mndsite/blob/main/CHANGELOG.md)
records changes between releases.

```yaml
title: My Site
description: What my site is about
repo_url: https://code.example.org/my-repo

content: ./docs
output: ./dist

nav_order:
  "": [getting-started, configuration]
landing_page: /getting-started/

feed:
  path: /updates/
  include: [updates/]
rss:
  site_url: https://example.org/my-repo/

theme:
  color: emerald
  typeset: serif
```

## Settings [#settings]

### Site [#site]

| Key | Default | Description |
|---|---|---|
| `title` | *(required)* | Site name in the navbar and browser titles |
| `description` | `none` | Site description and fallback page description |
| `icon` | `none` | Site-relative image for the navbar mark and favicon, such as `/assets/mnd.svg` |
| `icon_mono` | `false` | Recolor the icon to the theme's text color, or with `accent` to its accent; transparent areas stay cutouts |
| `repo_url` | `none` | Repository link in the navbar |
| `footer` | none | Footer text |
| `credit` | `true` | A "Built with MndSite" link at the bottom of the footer; `false` removes it, and `{ title, url }` puts a link of yours in its place |
| `support` | off | Support banner above the footer. [Support banner](#support-banner) |
| `related_links` | `[]` | Site-wide links at the end of the sidebar's **Related Pages**. [Related links](#related-links) |

### Paths [#paths]

| Key | Default | Description |
|---|---|---|
| `content` | `./docs` | Markdown and MDX folder; its structure becomes the site structure |
| `output` | `./dist` | Static export folder |
| `components` | `none` | Folder of the site's components, imported from MDX as `@site/Name` |
| `assets` | `none` | Folder of static files, copied to `public/assets/` |

### Navigation [#navigation]

| Key | Default | Description |
|---|---|---|
| `nav_order` | `{}` | Sibling order per folder. [Navigation order](#navigation-order) |
| `landing_page` | `none` | Route to open from `/`, such as `/about/` or the Feed path |
| `cards_view` | `true` | Browse Pages opens the site as cards; `false` opens the Pages listing. Needs `browse` in `display.navbar`. [Cards view](#cards-view) |
| `search.global` | MndSite's service | The search service readers search all sites through; `none` turns it off. [All-sites search](#all-sites-search) |
| `search.ping` | MndSite's service | Told the site's URL after each Pages deploy, so the service re-reads its feed; `none` turns it off |

### Feed and subscriptions [#feed-settings]

| Key | Default | Description |
|---|---|---|
| `feed.path` | unset | Route of the Feed page and its navbar link |
| `feed.include` | every dated page | Folders or files, relative to `content`, that feed the Feed, RSS, and JSON Feed |
| `rss.site_url` | unset | Full public URL, including any subpath. Writes `rss.xml`, `feed.json`, and `feeds.opml`. |

How feeds work: [Publishing and versions](/features/publishing#feed).

### Page display [#page-display]

| Key | Default | Description |
|---|---|---|
| `frontmatter` | see [mappings](#frontmatter-mappings) | Which frontmatter keys to read, and which label types (facets) exist |
| `display.crumbs` | `true` | Breadcrumbs above the title |
| `display.header` | `[date, reading_time, facets]` | Items under the title, in order |
| `display.toc` | `[description, sections, related]` | Right sidebar blocks to show |
| `display.navbar` | `[browse, feed, github, theme]` | Navbar icons, left to right |
| `display.ribbon` | `none` | Links to the main sections, in a row under the navbar: `pages`, `app`, or a list. [Display](#display) |
| `reading_cards` | off | `{ max_depth: 2 or 3 }` folds every page; `false` turns cards off everywhere. [Reading cards](#reading-cards) |

### Theme [#theme-settings]

| Key | Default | Description |
|---|---|---|
| `theme.default` | `light` | Starting theme: `dark`, `light`, `modern`, or `neo` |
| `theme.color` | `default` | Accent palette. [Theme](#theme) |
| `theme.typeset` | `sans` | Body font stack. [Theme](#theme) |
| `theme.navbar` | `none` | Navbar background: `none`, `primary`, `background`, or a CSS color |
| `theme.footer` | `none` | Footer background, same values as `theme.navbar` |
| `theme.tokens` | none | Your own colours and corner radii. [Tokens](#tokens) |
| `theme.colormap` | none | A colormap file, or `{ file, facet }`: colours pages and their labels by rule. [Colormaps](#colormaps) |

## Navigation order [#navigation-order]

The folder tree defines sections and pages. `nav_order` only orders siblings:
listed slugs come first in the given order, then the rest alphabetically. An
`index` page always leads its folder.

```yaml
nav_order:
  "": [getting-started, configuration, features]   # "" is the content root
  features: [overview, publishing]
```

- A folder's label is its `index` page's `folder_title`, else its `title`, or the folder name.
- A folder without an `index` page redirects to its first child.
- `landing_page` makes `/` open another route. It requires that the content root has no `index` or `home` page.

## Pages and search [#pages-and-search]

**Pages** (usually `/browse/`) lists every published page with site-wide search
and label filters. Navbar search and label chips open it.

- Search covers titles, paths, descriptions, labels, headings, and body text.
- A result can open the matching reading card directly.
- **List** and **Cards** switch between the page list and the [cards view](#cards-view).
- The × in the search box clears the search and any filters.
- Searches and filters are shareable: `/browse/?q=deployment`, `/browse/?facet=status&tag=stable`.
- If your content already has a `browse` page, the listing moves to `/browse-pages/`.

### All-sites search [#all-sites-search]

Every site uses MndSite's search service unless it names another or turns it off:

```yaml
search:
  global: https://search.example.org/api/mndsearch   # or none
  ping: https://search.example.org/api/ping          # or none
```

`search: none` turns both off.

- A globe in the search box switches between this site and all sites; it lights while on, and the box reads **Search all sites**.
- Search stays local until a reader turns it on, when it says that searches go to the service. Their choice is remembered in their browser.
- Other sites' results come first, this site's under them. This site's show at once; the others load in the background.
- If other sites have nothing, or the service is down, this site's results stand alone with a quiet note.
- Any service answering the [global search contract](/specifications/global-search) can be named.
- After a deploy, the Pages workflows post `{"url": <site URL>}` to `search.ping`. The service then re-reads the feed of a site it indexes; a failed ping doesn't fail the deploy.

## Cards view [#cards-view]

The navbar's **Browse Pages** button shows the whole site as cards in place of the
article: folders hold their pages, pages hold their sections. It opens at the overview
with the current page picked, in the site's theme.

| Move | Does |
|---|---|
| Arrow keys | Pick the nearest card that way; the panel tells it |
| Enter, a click | Open the picked card; on a section without sections, read the page there |
| Double click | Read a section's page at its heading |
| Esc, Backspace | Go back up one level: section, page, folder, overview |
| Space, Shift+Space | The next or previous card in reading order |
| Home, Esc held | Back to the overview |

- The panel tells the card in focus in brief: its place, labels, an excerpt, its pages, sections and related cards, and **Read the page** between the back and next steps.
- Once the cards have been opened, Esc or Backspace on a page opens them again at the card it was read from.
- The address follows the card in focus, so a card can be linked: `/about/#/about#rules`.
- Cards follow the page: its title, description, labels, sections, links, code, images and [consumer components](/features/components#consumer-components).
- Ingest writes the deck to `public/cards.json` when `display.navbar` lists `browse`. Set `cards_view: false` to skip it.

## Frontmatter mappings [#frontmatter-mappings]

import Since from '@site/Since'

`frontmatter` <Since v="0.3" /> sets which page keys MndSite reads. These are the defaults:

```yaml
frontmatter:
  title: title
  description: [description, desc]   # a list tries each key in order
  date: date
  reading_time: reading_time
  related: related
  facets:
    categories: { key: categories, label: Category, color: blue }
    tags:       { key: tags,       label: Tag,      color: violet }
    status:     { key: status,     label: Status,   color: amber }
```

- Set a mapping to `none` to ignore it; `title: none` names pages from their file names.
- List only what you change. Naming `categories`, `tags`, or `status` overrides that facet.

### Facets [#facets]

A facet is a label type: its values become chips and Pages filters.

| Facet key | Default | Description |
|---|---|---|
| `key` | *(required)* | Frontmatter key to read, or a list of keys merged into one facet |
| `label` | facet name, title-cased | Chip tooltip and filter heading |
| `color` | next palette color | `blue`, `violet`, `amber`, `rose`, `green`, `teal`, or a hue `0-359` |
| `sort` | `alpha` | Filter option order: `alpha` or `date` |

```yaml
frontmatter:
  facets:
    tags: { key: [tags, keywords], label: Tags }
    topics: { key: topics, label: Topic, color: teal }
```

- Values come only from frontmatter. A page without the key has no value for that facet.
- `tags` values are lowercased and normalized; other facets keep their authored text.
- The `status` facet also controls publication: `draft` pages are not built. [Status](/frontmatter#status)

## Display [#display]

Each `display` list chooses and orders the elements of one area (`toc` only chooses). Leave an item out
to hide it, or use `[]` to hide them all. `crumbs` is `true` or `false`.

| List | Items |
|---|---|
| `header` | `date`, `reading_time`, `facets` (all remaining facets), or a facet name to place it |
| `toc` | `description`, `sections`, `related` |
| `navbar` | `browse`, `feed`, `github`, `theme`, or a link: `{ title: Docs, url: /docs/, icon: docs }`. `icon` is `docs`, `app` or `home`; without it the link is text |
| `ribbon` | A row of links under the navbar: `pages` for the content's top level, `app` for an [app's bar](/features/site-projects#app-bar) alone, or a list of `{ title, url }` paths in this site. Off by default |

- `ribbon` keeps the navbar to search and icons on a site with several main sections. It shows on every page, centred, and scrolls sideways where it does not fit. It stays in the site: a link to another address fails the build. Link another site from the navbar, as an icon. On an [app page](/features/site-projects#app) it carries the app's title and controls too.
- Below 1280px wide, the **Page contents** button beside the title opens the `toc` content inline.
- The sidebar always runs Description, Page sections, Related Pages, Recent Posts; `toc` only chooses which appear. Empty blocks are left out.
- **Related Pages** lists linked and `related` pages, then outside links and `related_links`. Up to three **Recent Posts** follow. Neither lists the page being read.
- `header: [date, status, tags]` shows status chips between the date and tag chips.

## Reading cards [#reading-cards]

Reading cards fold a long article into sections. The introduction stays visible, the
first card starts open, and **[Continue reading]** marks the next one.

Cards suit long reference pages, so a page usually asks for them in its own frontmatter:

```yaml
reading_cards: [settings, theme]   # fold only these ## sections; the rest read in place
reading_cards_depth: 3             # optional: also fold their ### subsections
```

| Page frontmatter | Folds |
|---|---|
| `reading_cards: [anchor, …]` | Only the listed `##` sections, by heading anchor |
| `reading_cards: { anchor: preview }` | Every `##` section, with a preview line under the listed ones |
| `reading_cards_depth: 2` or `3` | Every `##` section, and with `3` their `###` subsections |
| `reading_cards: false` | Nothing |

- The site setting `reading_cards: { max_depth: 2 }` folds every page that doesn't say otherwise.
- The site setting `reading_cards: false` turns cards off everywhere, even where pages ask for them.
- Heading links and search results open the matching card. [Frontmatter keys](/frontmatter#keys)

## Theme [#theme]

The navbar theme button cycles through **Dark**, **Light**, **Modern**, and **Neo**,
and the browser remembers the choice. Modern and Neo use their own palettes; Neo
also uses a monospace font.

| Setting | Values |
|---|---|
| `theme.color` | `default`, `slate`, `gray`, `blue`, `indigo`, `violet`, `rose`, `orange`, `amber`, `emerald`, `teal`, `cyan` |
| `theme.typeset` | `sans` (system UI), `serif`, `humanist`, `geometric`, `mono`. All use installed system fonts. |
| `theme.navbar`, `theme.footer` | `none` (built-in), `primary` (accent tint), `background` (match page), or any CSS color |

### Tokens [#tokens]

`theme.tokens` sets the suite's own values, for `all` themes or for one. What you leave out keeps
the theme's value, and shades such as borders and fills are worked out from what you set.

```yaml
theme:
  tokens:
    all: { radius-sm: 1px, radius: 2px, radius-lg: 3px }
    dark: { ground: "#0b0d10", accent: "#4da3ff" }
```

| Token | Is |
|---|---|
| `ground`, `surface` | The page, and what sits a step off it |
| `ink`, `dim`, `faint` | Text, secondary text, and disabled things |
| `accent`, `accent-strong` | Links and what is picked, and their hover |
| `id-1` to `id-8` | The identity hues of cards and diagrams |
| `radius-sm`, `radius`, `radius-lg` | Corners |

Quote a colour that starts with `#`, which YAML reads as a comment. An unknown theme or token fails
the build. Check that `ink`, `dim` and `accent` stay readable on `ground`.

## Colormaps [#colormaps]

A colormap gives pages a colour by their labels, in the mnd suite's shared format (the same file
works in mndflow and mndmap). Without one, each top-level folder wears its own identity colour.

```yaml
# mndsite.yaml
theme:
  colormap: colors.yaml          # or { file: colors.yaml, facet: topics }; the facet defaults to tags
```

```yaml
# colors.yaml, beside mndsite.yaml
name: Risk
by: tag                          # tag, kind or folder
rules:
  - match: risk/critical
    colour: 6                    # an identity colour 1-8, which follows the theme
    name: Critical risk
  - match: risk                  # also matches risk/low, risk/medium, …
    hue: 30                      # or an exact hue, 0-360
    name: Other risk
```

- A tag may be a path: `risk/critical` matches a rule for `risk/critical` or `risk`, segment by segment.
- A page takes the **first** rule, in the file's order, that any of its labels match. Its sections wear its colour.
- That facet's chips are outlined in their rule's colour, and the cards view colours each page's card.
- A page no rule matches keeps its folder's identity colour.
- The cards view's panel lists the colours in use with their names, so no colour goes unexplained.
- A rule with no colour, two colours, or one out of range fails the build.

## Related links [#related-links]

```yaml
related_links:
  - title: Project guide
    url: /getting-started/
  - title: Community forum
    url: https://example.com/forum
```

Each entry needs a title and an HTTP(S) URL or a path starting with `/`. These
appear at the end of **Related Pages** with any external links from the article body.

## Support banner [#support-banner]

```yaml
support:
  title: Support the project     # default: Support
  url: https://example.com/support
```

The banner sits at the bottom of the window and above the footer. Use an HTTP(S)
URL or a path starting with `/`. Set `enabled: false` or `support: false` to hide it.

## Build options [#build-options]

| Option | Description |
|---|---|
| `--config <path>` | Site YAML; defaults to `./mndsite.yaml` |
| `--content <path>` | Override `content`; relative to the current folder |
| `--output <path>` | Override `output`; relative to the current folder |
| `BASE_PATH` | Environment variable for a subpath host, such as `/project` |

```bash
BASE_PATH=/project node scripts/cli.js build --config mndsite.yaml --output ./public-site
```

The included workflow reads `BASE_PATH` and `CONTENT_SOURCE` from repository
Actions variables. [Deployment](/features/deployment#repository-variables)
