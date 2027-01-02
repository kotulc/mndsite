---
title: Configuration
moved_from: /configuration/
description: Every mndsite.yaml setting, its default, and what it controls
categories:
  - reference
tags:
  - yaml-config
  - deployment
related:
  - title: Frontmatter
    url: /configure/frontmatter
  - title: Your first site
    url: /get-started/first-site
  - title: Deployment
    url: /configure/deployment
status: stable
reading_cards: [navigation-order, pages-and-search, frontmatter-mappings, display, reading-cards, theme, colormaps, related-links, support-banner, build-options]
---

# Configuration

`mndsite.yaml` holds site-wide settings: paths, navigation order, how frontmatter is
read and shown, the feed selection, and the theme. Facts about a single page belong
in that page's [frontmatter](/configure/frontmatter). [Core rules](/get-started/introduction#rules)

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
landing_page: /get-started/first-site/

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
| `brand` | none | Words at the start of the navbar in place of the title, such as `example.org`, after the icon if there is one. The title stays everywhere else |
| `description` | `none` | Site description and fallback page description |
| `icon` | `none` | Site-relative image for the navbar mark and favicon, such as `/assets/mnd.svg` |
| `icon_mono` | `false` | Recolor the icon to the theme's text color, or with `accent` to its accent; transparent areas stay cutouts |
| `repo_url` | `none` | Repository link in the navbar |
| `footer` | none | Footer text |
| `credit` | `true` | A "Powered by MndSite" link to [mndspace.io](https://mndspace.io/) at the bottom of the footer; `false` removes it, and `{ title, url }` puts a link of yours in its place |
| `support` | off | Support banner above the footer. [Support banner](#support-banner) |
| `profile` | none | Whose site it is: `{ picture, name, text, email, links, groups, pages }`. [Profile](/configure/organize#profile) |
| `related_links` | `[]` | Site-wide links at the end of the sidebar's **Related**. [Related links](#related-links) |

### Paths [#paths]

| Key | Default | Description |
|---|---|---|
| `content` | `./docs` | Markdown and MDX folder; its structure becomes the site structure |
| `output` | `./dist` | Static export folder |
| `components` | `none` | Folder of the site's components, imported from MDX as `@site/Name` |
| `assets` | `none` | Folder of static files, copied to `public/assets/` |
| `styles` | `none` | Folder of the site's own CSS. Each `.css` file in it is added after MndSite's, in order of name. Fonts beside them can be named by relative address |

### Navigation [#navigation]

| Key | Default | Description |
|---|---|---|
| `nav_order` | `{}` | Sibling order per folder. [Navigation order](#navigation-order) |
| `nav_closed` | `[]` | Folders that start closed in the sidebar, such as `[posts]`. One opens beside its own pages |
| `landing_page` | `none` | Route to open from `/`, such as `/guide/` or the Feed path |
| `cards` | `./cards` when it holds any | Where the site's [system cards](/advanced/specifications/system-cards) are: a folder, a page, a list of them, or `{ from, title, description, explorer }`; `none` for no cards |
| `hub` | none | The site this one belongs to: `{ title, url }`. Its link is the first icon in the navbar, on every page, circled on the page it leads to. A hub names its own page of members, `/hub/` |
| `mirrors` | none | For sites served together under another address than their published one: `{ "https://example.org/shop/": "http://localhost:4200/shop/" }`. Links in pages to the first go to the second. A host's front page, `https://example.org/`, is only itself, since other sites may be in its folders |
| `moved` | none | Old addresses of this site that are now elsewhere: `{ /old/: https://example.org/new/ }`. For a page of this site, `moved_from` in its frontmatter does it |
| `network` | none | The address of the [network](#network) this site joins, such as `https://index.example.org/` |
| `search.global` | the network's, else none | The search service readers search all sites through; `none` turns it off. [All-sites search](#all-sites-search) |
| `search.ping` | none | Told the site's URL after each Pages deploy, where a live server wants to know, such as [MndFeed](https://github.com/kotulc/mndfeed) |

### Feed and subscriptions [#feed-settings]

| Key | Default | Description |
|---|---|---|
| `feed.path` | unset | Route of the Feed page and its navbar link. `/` puts the feed on the front page, under what that page says |
| `feed.include` | every dated page | Folders or files, relative to `content`, that feed the Feed, RSS, and JSON Feed |
| `feed.network` | `false` | `true` puts what is new on the network's other sites in the Feed page too, and lists the sites beside it, each a filter. It needs `network`, and shows only the site's own posts while the index is out of reach |
| `feed.lead` | `false` | `true` starts the Feed with the newest post that has a `cover`, its picture at full width |
| `rss.site_url` | unset | Full public URL, including any subpath. Writes `rss.xml`, `feed.json`, and `feeds.opml`. |

How feeds work: [Publishing and versions](/configure/publishing#feed).

### Page display [#page-display]

| Key | Default | Description |
|---|---|---|
| `frontmatter` | see [mappings](#frontmatter-mappings) | Which frontmatter keys to read, and which label types (facets) exist |
| `display.crumbs` | `true` | Breadcrumbs above the title |
| `display.header` | `[date, reading_time, facets]` | Items under the title, in order |
| `display.toc` | `[description, sections, media, activity, related]` | Right sidebar blocks to show |
| `display.navbar` | `[github, feed, theme]` | Navbar icons, left to right, after the `hub` |
| `display.ribbon` | `none` | The site's [collections](/configure/organize#collections), in a row under the navbar: `pages`, or a list. [Display](#display) |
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

Folders group the pages. [Organize pages](/configure/organize) `nav_order` only orders siblings:
listed slugs come first in the given order, then the rest alphabetically. An
`index` page always leads its folder.

```yaml
nav_order:
  "": [get-started, configure, customize, advanced]   # "" is the content root
  configure: [configuration, publishing]
```

- A folder's label is its `index` page's `folder_title`, else its `title`, or the folder name.
- A folder without an `index` page redirects to its first child.
- `landing_page` makes `/` open another route. It requires that the content root has no `index` or `home` page.

## Pages and search [#pages-and-search]

**Pages** (usually `/browse/`) lists every published page in the sidebar's order, in the look of the Feed: the folder each is in
under its title, and what narrows it in the sidebar (**Filter** of the page's options). **Filters** are what a page holds: posts,
presentations, diagrams, pictures, video, audio, code examples. **Sections** are the folders of one site, so where several are listed they show once one is picked. **Tags** are the pages' own. The search box in the navbar searches from any page.

- Typing answers under the box without leaving the page: matching tags first, then the best pages. Enter, or **See all**, opens Pages with every result. Before anything is typed, **Browse all pages** leads to every page.
- On Pages, the list itself narrows as you type.
- Search covers titles, paths, descriptions, tags, headings, and body text. Words typed together come first, then pages with all of them apart. A result can open the matching reading card directly. It shows the page's description, or the text round the words where they are only further in.
- The × clears the search and its tags. `/` or Ctrl/Cmd-K goes to the box.
- If your content already has a `browse` page, the listing moves to `/browse-pages/`.

The site can also be seen as cards: its [system cards](/advanced/specifications/system-cards) as a diagram, at `/cards/`. It shows how work flows through them and how they relate. Pages that are no card stand in the card that holds them, as a map: the more there is to read, the larger. Without system cards, all of it is that map.

`display.pages: false` leaves out the list and the map.

### Filter by tag [#filter-by-tag]

Tags, categories and every other [facet](#facets) filter the same way.

| To | Do |
|---|---|
| Add a tag | Choose it under the search box, or press it on Pages or a result |
| See every tag | Click into the search box |
| Find one by name | Type it, or `#dep` to look among tags alone; Enter takes the first |
| Combine | Add another: pages must carry them all |
| Take one off | Press it in the box, or Backspace when nothing is typed |

- Tags are tinted with the theme's accent, stronger the more pages use them. A [colormap](#colormaps) gives them its own colours, in the same strengths.
- Pointing at a tag names the first pages with it. While search covers all sites of a [network](#network), it names each site and its pages too. One that would leave none, or change nothing, is not offered.
- Searches and tags are in the address, to share: `/browse/?q=deployment&tag=guide&tag=status:stable`. Tags go by name, other facets as `facet:value`.

### Joining a network [#network]

A network is a hub and the separate sites it lists, run by you or someone you know. One line joins it:

```yaml
network: https://index.example.org/
```

- The site publishes the line in its `mnd.json`, which is how the hub knows its owner agreed.
- The hub's owner lists the site in its `mnd.yaml`. The hub reads it each time it is published itself, usually once a day.
- The search box's globe searches the network. A `search` setting still wins.
- [`network` blocks](/advanced/site-projects#network) list the network's projects, news and charts.
- Taking the line out leaves the network.

To run a network, see [MndHub](https://mndspace.io/advanced/run-your-own/).

### All-sites search [#all-sites-search]

A site in a [network](#network) searches it. Any other searches itself alone, unless it names a service:

```yaml
search:
  global: https://search.example.org/api/search
  ping: https://search.example.org/api/ping      # where the service wants to know of each deploy
```

`search: none` turns both off.

- A globe in the search box switches between this site and all sites; it lights while on, and the box reads **Search all sites**.
- It starts on, so what a reader types goes to the service unless they turn it off. A network's own search is a file, searched in the browser. Their choice is remembered in their browser.
- The box answers in groups: what the open diagram holds, then each site with what was found on it, this one first. This site's results show at once; the others load in the background.
- If other sites have nothing, or the service is down, this site's results stand alone with a quiet note.
- Pages is in the same groups, with the best of each site and a link to the rest. The sites answering are also listed at the left, each a filter (`?site=`).
- Any service answering the [global search contract](/advanced/specifications/global-search) can be named.
- After a deploy, the Pages workflows post `{"url": <site URL>}` to `search.ping`. The service then re-reads the site; a failed ping doesn't fail the deploy.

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
| `color` | next palette color | For a label with no colour of its own, such as a draft's: `blue`, `violet`, `amber`, `rose`, `green`, `teal`, or a hue `0-359` |
| `sort` | `alpha` | Filter option order: `alpha` or `date` |

```yaml
frontmatter:
  facets:
    tags: { key: [tags, keywords], label: Tags }
    topics: { key: topics, label: Topic, color: teal }
```

- Values come only from frontmatter. A page without the key has no value for that facet.
- `tags` values are lowercased and normalized; other facets keep their authored text.
- The `status` facet also controls publication: `draft` pages are not built. [Status](/configure/frontmatter#status)

## Display [#display]

Each `display` list chooses and orders the elements of one area (`toc` only chooses). Leave an item out
to hide it, or use `[]` to hide them all. `crumbs` and `pages` (the [list of pages and the Cards view](#pages-and-search)) are `true` or `false`.

| List | Items |
|---|---|
| `header` | `date`, `reading_time`, `facets` (all remaining facets), or a facet name to place it |
| `toc` | `description`, `sections`, `media`, `activity`, `related` |
| `navbar` | `feed`, `github`, `theme`, or a link: `{ title: Docs, url: /docs/, icon: docs }`. `icon` is `docs`, `app` or `home`; without it the link is text |
| `ribbon` | A row of links under the navbar: `pages` for the content's top level, or a list of `{ title, url, pages }` paths in this site. Off by default |

- `ribbon` keeps the navbar to search and icons on a site with several collections. It shows on every page, centred, and scrolls sideways where it does not fit. It stays in the site: a link to another address fails the build. Link another site from the navbar, as an icon.
- Each link is a collection: the list of pages at the left keeps to it, and the build checks that no two overlap. [Collections](/configure/organize#collections)
- Over the sidebar are the page's options: **Info** shows these blocks, **Filter** narrows a listing, and **Export** saves the page as a PDF or as PowerPoint, a slide for each section. On a small screen they are beside the title.
- The sidebar is a stack of blocks that fold, and stay folded from page to page. They always run in the order below; `toc` only chooses which appear. Empty blocks are left out.
- Below 1280px wide, a button beside the title opens the same blocks inline.

| Block | `toc` | Lists |
|---|---|---|
| **Description** | `description` | The page's `description` |
| **Sections** | `sections` | Its headings, the one being read marked |
| **Media** | `media` | Its presentations, diagrams, pictures, recordings and files. A row brings its own into view, and a presentation's plays it |
| **Activity** | `activity` | With a [network](/advanced/specifications/network), when each of its sites last changed, the newest five. Without one, this site's newest posts |
| **Related** | `related` | Linked and `related` pages, each after its folder or this site, then outside links and `related_links`, each after its site |

- The [Feed](/configure/publishing) page has blocks of its own: **Filters**, **Tags** and **Subscribe**. The first two work as those of [Pages](#pages-and-search) do.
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
- Heading links and search results open the matching card. [Frontmatter keys](/configure/frontmatter#keys)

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

A colormap gives pages a colour by their labels, in the format the mnd suite
shares. Without one, each top-level folder wears its own identity colour.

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
- That facet's chips are outlined in their rule's colour.
- A page no rule matches keeps its folder's identity colour.
- A rule with no colour, two colours, or one out of range fails the build.

## Related links [#related-links]

```yaml
related_links:
  - title: Project guide
    url: /get-started/first-site/
  - title: Community forum
    url: https://example.com/forum
```

Each entry needs a title and an HTTP(S) URL or a path starting with `/`. These
appear at the end of **Related** with any external links from the article body.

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
Actions variables. [Deployment](/configure/deployment#repository-variables)
