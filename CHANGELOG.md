# Changelog

The release's `MAJOR.MINOR` identifies the `mndsite.yaml` config contract.
The **Unreleased** section documents changes in the working tree. The release
sections describe the behavior at the time of each release. The
[configuration reference](docs/configure/configuration.md) covers current behavior.


## Unreleased

- **Changed:** a site in no network searches itself alone, and no deploy pings anything unless `search.ping` names it. Both went to a service of MndSite's before.
- **Changed:** `feed` is now `posts`, in the config and in `display.navbar`. The old name still works.
- The posts page has tabs in a network: **Feed** (every site's posts, with `posts.network`), **Posts** (this site's own) and **Git activity** (the last 12 weeks of commits in each repository). News of joined sites and changed pages is out of the list; changed pages are under Git activity.
- A post opens in the list to show how it begins. Another site's post is read from its `feed.json`.
- **Page options** at the right of every page: **Info**, **Filter** on a listing, and **PDF** on a page with `export: pdf` in its frontmatter.
- The `hub` icon is a filled circle on the hub's own pages.
- **Changed:** a posts page nobody wrote is titled Recent Posts, or Feed with `posts.network`.
- `mnd.json` lists video and audio too, and `pages.json` says what each section is made of and where each page links to elsewhere.
- **Landing pages** in Markdown need no component of their own: `landing: { template: thread }` with `layout: landing` draws them by one of eight templates, each `##` a section that shows one of thirteen illustrations (`show`). Its last sections can be `wide`: they stand still under the rest and hold tables and components. `switch: true` puts a bar on the page to try the templates, colors, looks, backdrops and type, with their YAML to copy. The illustrations are a `visual` block in any other page, and `@mndsite/scenes` in a site's own components. `sections` still names a component of the site's own. [Landing pages](docs/customize/landing.md)
- **Changed:** each link of the ribbon is a collection of pages, apart from every other. A link to one page is a collection of that page, where the whole site stood beside it before, and a page in no collection has its own folder. The build stops where two overlap, or where one names what is not there, and lists the pages in none. `/` in `pages` is the front page. [Organize pages](docs/configure/organize.md)
- Ordinary Markdown builds as it is: pictures and files beside a page are published with it (`images/a.jpg`), links between `.md` files lead to their pages, and HTML that MDX refuses is written as it wants it. A missing picture is a warning. Dot folders and `node_modules` are not read.
- A site can be built in a folder that held another app: its `postcss` settings and module type are left alone.
- A page whose title is in its frontmatter alone opens with that title, its breadcrumbs, date and labels.
- `nav_order` holds for folders named by a number too, such as years.
- A `grid` block shows projects or pages as a wall of pictures, all at once. It takes what a `stage` takes.
- A Jupyter notebook (`.ipynb`) in the content is a page.
- New blocks: `video` (a player only once it is pressed; a YouTube or Vimeo address alone on a line is one too), `compare` (two pictures, before and after) and `form` (an email, or a form service). A picture's title is its caption, and pictures in one paragraph stand in a row.
- New settings: `brand` (words at the start of the navbar in place of the title), `nav_closed` (folders that start closed in the sidebar), `styles` (a folder of the site's own CSS), `profile` (whose site it is, with groups of links and their sites' icons, beside a page alone in its collection, which has no list of pages), and `moved` (old addresses that are now on another site). `banner` in a page's frontmatter is a picture across the window.
- `posts.path: /` puts the feed on the front page, and `posts.lead: true` shows the newest post there with its picture.
- `mirrors` takes a host's front page as itself alone, not as every site on the host.
- Search of all sites works over a network that is only files: its one answer is searched in the browser.
- `mnd.json` lists the images and diagrams the pages show (`media`), for MndMap's library.
- A `cards` block takes `show: matrix`: cards as columns and what you ask of them as `rows`, or a table by two of status, type, tag and part of (`rows`, `columns`). What a card lists stands in its answer as chips.
- A drawing of the system's cards opens in what explores the cards, at the same place in the system. It opened a one-slide presentation before. A slide drawn from the cards has MndFlow's reader behind **Explore**. `system.json` names the reader the site carries (`reader`).
- The Pages listing has the Feed's layout, with its filters in the sidebar: what a page holds (`?media=`: posts, presentations, diagrams, pictures, video, audio, code), the sections of the one site picked (`?section=`) and the most used tags, with the rest behind **more**. `site-meta.json` tells what each page holds (`shows`). The tree lists the sites a search covers. A search of all sites is grouped by site, in the box and on Pages, this site first: the best of each, and a link to the rest (`?site=`), which the tree at the left offers too. **Media** in the sidebar is one line for each thing, as Activity is, and **Related** (was Related pages) gives one step before every name: the page's folder, or the site it is on.
- Pages lists every site's pages from the start, where search covers all sites of a network, and tags narrow all of them. No link of the ribbon is current on it.
- A `stage` opens on its middle item. The search box offers every page before anything is typed.
- Search text and excerpts leave out HTML tags and list marks, and a result shows the page's own description where it holds the words.
- An app (`layout: app`) shows where one is in it above its own content, where a page has its breadcrumbs, and the ribbon holds the site's sections alone. **Removed:** `ribbon: app` and the `mnd:bar` messages; a leftover `ribbon: app` is no ribbon.
- **Activity** in the sidebar is one line for each site of the network: its icon, its name and the day.
- **Related pages** lists an outside page once, whichever of its places are linked to.
- `cards.explorer` may be `/`, for a site whose front page is the app.
- Beside a Feed with other sites' news (`feed.network`) the tree lists the sites, each a filter (`?site=`), in place of the feed's own posts.
- News of a site's pages, in the Feed and in a `network` block, names each page that is new or changed as a chip that leads to it.
- The navbar's icons are `[github, feed, theme]` by default, in that order. The footer's "Built with MndSite" is now "Powered by MndSite", and leads to mndspace.io.
- A block shows its own text under it with `source` after its kind (```` ```stage source ````).
- A card's status shows on its face only where `look.yaml` asks for it (`show: [status, ...]`).
- `hub: { title, url }` puts a link to the site this one belongs to first among the navbar's icons, on every page.
- A link in a page opens in the same tab, on another site too, so that Back comes back. `mirrors` leads links to a published site to the copy served beside this one.
- An `app` block is a way into an app from any page, as a picture of it.
- Where one is in an app is kept in the page's address (`mnd:at`), and an app is told its site and its network's index.
- `card` in a page's frontmatter says which system card it is about. `cards.explorer` names a page that explores the cards, or an app on another site, in place of `/cards/`.
- A ribbon link takes `pages: all`: every page no other link has.
- **Related pages** calls an outside page what the page calls it, in place of its host.
- `moved_from` in a page's frontmatter lists its old addresses, whose readers the published site sends to it.
- System cards: a `cards` folder beside `mndsite.yaml` (or the `cards` setting) is published whole as `system.json`, for pages to draw and other tools to read ([system cards](docs/advanced/specifications/system-cards.md)). The cards make no pages of their own.
- A site can be explored as cards, at `/cards/`: its system cards as a diagram, with its pages as a view of their own (**Pages**); without system cards, it is a map of its pages.
- `look.yaml` can set one card's look (`cards`), and what a card shows (`show`).
- `show: flow` draws how work flows through the cards, from their `inputs` and `outputs`, on any page. A card can say what it `contains`.
- `feed.network: true` puts what is new on a network's other sites in the Feed page.
- `relations.md` beside the cards defines how they relate: each relation's name, meaning and color. A drawing explains those it has.
- One frame for every page, the Cards view and apps: the navbar, the ribbon, the content and the side columns share a grid, so their edges line up at every width, and nothing moves between views. The columns stand at the window's edges, the search and the article in the middle. Its widths are variables in `styles/frame.css`, and `.site-frame` puts a component of your own on it. The ribbon's links stay centred over the content. The navbar's icons start where the sidebar does. Room is kept for the scrollbar, so a page that scrolls is as wide as one that does not.
- The search box finds what the open app holds too, and lists it, this site and other sites apart. All-sites search starts on.
- Chips and tags are filled blocks with no outline.
- The page's sidebar is sections that fold, in the look of the diagram's side panel. *On this page* is now **Sections**. New ones: **Media**, what the page shows, and **Activity**, what is new round it (`display.toc: media, activity`).
- Each ribbon link leads to a group of pages, and the tree lists that group alone. A link's `pages` puts pages from anywhere in its group.
- The Feed's subscription, filters and tags are sections of its sidebar. Its filters are the Pages listing's: posts, their kinds and other sites' updates (`?media=`), in place of a badge on each.
- A diagram's cards show the cards inside them. A thick border is a card that opens onto more, and a stack of slides a `presentation`, never both: the same two marks in MndFlow, MndMap and here. The way down to where you are stays at the drawing's top left.
- A `cards` block shows one card, a list of them, or a drawing of several, on any page.
- `network: <address>` joins the site to an index of sites ([mndfeed](https://github.com/kotulc/mndfeed)): its search, and a ping on each deploy. The site publishes who it is, its app and its decks in `mnd.json`.
- A `network` block lists a network's projects, activity or charts on any page. A site in no network shows nothing there.
- `search.global` may be a path at the site's own address.
- Fixed: results stayed hidden for some seconds after turning on all-sites search, behind its explanation.
- **Removed:** the cards view of the whole site, its **List | Cards** switch and `cards_view`. The search box opens the page list; `cards.json` is replaced by the much smaller `stacks.json`. A leftover `cards_view` setting is ignored.
- Typing in the search box answers under it, on any page, in place of jumping to Pages: matching tags, then the best pages. Arrows, Enter and Esc work through it.
- Tags are chosen in the search box (a click into it lists them all) or from a row of chips, on Pages and the Feed, in place of the "All labels" menu. Several combine. Addresses take `tag` more than once, and `facet:value` for other facets; older `?facet=&tag=` links still work.
- Pages lists pages by folder in the sidebar's order, and search results best first, each in the look of a feed entry. Words typed apart now match.
- `site-meta.json` lists pages in the sidebar's order, and so do `stage` and `stack` blocks of a folder.
- The navbar has no icon for the page list: the search box leads to it. `display.pages: false` leaves the list and the Cards view out; `browse` in `display.navbar` is ignored.
- Tags are square and tinted with the theme's accent, stronger the more pages use them. Pointing at one names the first of them, by site while search covers a network.
- The search box is the same on the Feed as on every page, and searches the whole site. The Feed itself is filtered by tag and media.
- A `stage` item takes `open` (its app), `learn` (a page about it) and `docs` (its own docs), shown as buttons.
- A `stage` of one item is a figure in the page, for a showcase under a heading of its own.
- A `stack` with one deck spans the text column.
- Each page's slide in a `stack` of a folder links to the page.
- Search text and excerpts leave out table rules and keep punctuation after code.
- On a phone the navbar's icons no longer run into the site's name.
- A `stack` block shows a deck, or a folder of pages, as a closed pile of cards that opens over the whole window. A `stage` block shows projects or pages one large at a time. Both are fenced YAML in any page.
- A `display.navbar` link can be an icon: `docs`, `app` or `home`.
- `display.ribbon` puts the site's main sections in a row under the navbar: `pages` for the content's top level, or a list of links within the site.
- Drawings of cards and decks run their lines straight or with square corners, in place of curves.
- A deck plays by itself once it is in sight on a page or opened over the window, until the reader takes over; a line under its button shows how long until the next step. Less motion asked for, it waits.
- The site's name starts at the page's left edge and the icons end at its right, over the outer edges of the tree and the sidebar.
- A deck opens on a cover: its title, its line, and its `cover` image or first drawing.
- The navbar is one height on every page; it was shorter on the feed. On an app page its search is centred in the window.
- `credit` takes a `{ title, url }` link, shown in the footer in place of "Built with MndSite".
- `icon_mono: accent` paints the site's mark in the theme's accent.
- On a `layout: app` page the navbar spans the window, in line with the app under it.
- `layout: app` fills the window under the navbar with a web app the site serves (`app: /assets/app/`), in the reader's theme. The publish workflow's `prepare` runs a command before the build, to build such an app.
- A landing page can be written in Markdown: `sections: home/Landing` hands each `##` section to the site's own component, with the settings in its fenced `section` block. `parts` lists more files whose sections follow; a `_parts/` folder holds them and is not published as pages.
- `theme.tokens` sets the suite's colours and corner radii, for every theme or one of them.
- A page's `cover` is in the page index, and a site's components can import the resolved config as `@mndsite/config`.
- `layout: landing` in a page's frontmatter gives it the whole width under the navbar: no sidebar, title, contents or page links, only its own components. Navbar, footer, search and the cards view are unchanged.
- `display.navbar` takes text links, `{ title, url }`, among its icons. They show from 768px; a phone has the pages in its menu.
- Outside links to one host are told apart in **Related Pages**: `mndmap (github.com)` in place of `github.com` several times.
- Fixed: a font, text file or any other non-script in a site's `components` folder no longer fails the build.
- A site's components can import the page index as `@mndsite/meta`, to list posts or pages at build time.
- A Presentations page plays an mndmap deck written as a Markdown page; the Site Projects `Deck` example reads `.md` decks with `readPage`.
- A deck in a page shows its stage alone; **Present** opens it over the whole window with its grid and stack, and **Close** or Esc returns to the page. A `Deck` written from the example passes `embed` to `Player` for this.
- Takes the mnd suite's look from `mndmap/theme.css`: `--site-*` are aliases of `--mnd-*`, `theme.color` sets the accent and `theme.typeset` sets `--mnd-font`. Nextra's chrome, the cards view, chips (`.mnd-chip`) and navbar tools (`.mnd-tool`) follow it in every theme; embedded players follow it on their own.
- Every control reaches the suite's target size (40px on touch screens): buttons grow, and links and chips get a larger hit area. Chip tooltips show on tap and keyboard focus; heading anchors show on touch screens.
- `site-deck` frames an embedded player (a bordered, rounded surface a step off the page) and sizes it to the screen (16:10, 3:4 under 640px, at most 85vh); the Site Projects `Deck` example uses it in place of a fixed height and no longer installs mndmap itself.
- `"wide"` frames an `_assets/` SVG across the whole article, past the text column, alone or as `"inline wide"`. Inlined SVGs with a percent width fill the column.
- Small text (footer meta, loading notes) and Nextra's links meet WCAG AA contrast in every theme. Reduced motion turns off animations and smooth scrolling.
- Printing opens every collapsed section and leaves out the navigation, controls, decks and cards view.
- The cards view's panel is brief, like mndmap's overview panel: the card's place in its crumbs, an excerpt (cut at 280 characters) in place of the full text, its pages, sections and related cards, and **Read the page** between the back and next steps.
- On a phone held sideways the cards view hides the page sidebar and keeps the panel beside the cards.
- The cards view draws its cards with mndmap's card code (`table`), in the suite's one card look: pages as filled tiles with a coloured edge, their sections and pages as outlined chips. A chip no longer shows its card's description.
- A section whose `[#anchor]` equals the page title's slug no longer hangs the build; two sections with one anchor fail it, naming the page and the anchor.
- Asset references inside code spans and fences are left as written, not rewritten into images.
- `theme.colormap` colours pages by their labels with a colormap file in the mnd suite's shared format: the first matching rule wins, that facet's chips are outlined in its colour, the cards view colours each page's card, the panel lists the colours in use by name, and a Key pill at the end of the cards view's hint row opens the same list. Without one, nothing changes.
- Tags keep `/` as a path separator (`Risk / Critical` → `risk/critical`), normalized as mndflow and mndmap do. A tag already holding `/` now filters as `?tag=risk%2Fcritical`, so older `?tag=risk%20critical` links to it no longer match.
- A page's `reading_cards` can list heading anchors: only those `##` sections fold into cards, and the rest read in place between them.
- The search box is an outline on the bar, with one × that clears the search and its filters in place of the listings' Clear buttons. Its text says whether it searches this site or all sites.
- All-sites search lists other sites' results above this site's instead of replacing them, leaves out this site's own from the service, and loads in the background: the service is woken as the box is focused, asked as the reader types on any page, and its answers are kept for the visit. The **Search all sites** link under results is gone; the globe does it.
- The Pages listing and the cards view have a **List | Cards** switch between them. A search made from the cards opens its results.
- mndmap is a git dependency pinned to a full commit (`0.4.0-unify.41`, `19a665a`), built by its `prepare` on install, in place of the vendored tarball.


## 0.6.0 — 2026-12-05

- A folder's breadcrumb uses its `folder_title`. Page excerpts and word counts come from the page as written, not from inlined SVG markup.
- A missing `"inline"` SVG is reported as a build warning. Site Projects' `Deck` example takes `start`, the slide to open at.
- `search.global` and the new `search.ping` default to MndSite's search service; `none` turns either off, `search: none` both. The Pages workflows ping `search.ping` from the config, replacing the `ping_url` input and the `PING_URL` repository variable.


## 0.5.2 — 2026-12-05

- A monochrome site icon takes the colour of the title beside it in every theme and browser (a CSS mask, not a filter).
- `credit` (on by default) adds a "Built with MndSite" link at the bottom of the footer. `footer` no longer falls back to "Powered by mndsite and Nextra".
- The sidebar always runs Description, Page sections, Related Pages, Recent Posts, also above 1280px wide. Related Links merge into Related Pages, outside links last. Neither list shows the page being read.
- MndSite's own docs deploy pings the search service named by the `PING_URL` repository variable, when set, as `ping_url` does for site projects.

## 0.5.1 — 2026-12-04

- The reusable Pages workflow takes `ping_url`: after deploying, it asks that search service to re-read the site.
- The cards view's panel is a tray below the deck whenever the screen is portrait, not only below 980px wide.

## 0.5.0 — 2026-12-04

- Math renders with KaTeX in every page: `$...$`, `$$...$$` and ```` ```math ```` blocks. A literal `$` is written `\$`.
- `![alt](/_assets/x.svg "inline")` inlines the SVG so `currentColor` follows the theme.
- The Feed filters by any facet, as the Pages listing does, not just tags.
- Fixed: on Windows, a build run from a path whose drive letter differs in case (`c:` and `C:`) crashed every page with "NextRouter was not mounted".
- `search.global` names a search service: a globe in the search bar switches between this site and all sites, remembered per reader, falling back to local results when the service fails. [Global search contract](docs/advanced/specifications/global-search.md)

## 0.4.1 — 2026-12-04

- An `index` page's `folder_title` labels its folder in the sidebar and cards view, apart from the page's own title.
- Embedded mndmap players (`.mm-player`) take the site theme's colours. Site Projects shows a `Deck` component for mndmap decks.

## 0.4.0 — 2026-12-03

- Sites are their own projects: `npx github:kotulc/mndsite <build|dev>` from the site's folder. Each builds in `.mndsite/` beside its config, never in the MndSite checkout. `dev` ingests, watches and serves in one command; `npm run watch` and `scripts/dev.js` are gone.
- `mndsite init` starts a site project: config, first page, `.gitignore`, and a GitHub Pages workflow that calls MndSite's reusable `pages.yml`. It replaces the starter YAML.
- The container and CI run on Node 22 (Node 20 or newer is required); the image runs in the mounted site, so `build` needs no `--config`.
- Site components import as `@site/Name`; the whole `components` folder is copied, subfolders and all. A site may install its own packages, which share MndSite's React.
- Browse Pages opens the cards view: the whole site as cards, from folders to sections, moved through with the arrow keys, Enter and Esc. `cards_view: false` keeps the Pages listing. Ingest writes the deck to `public/cards.json`.
- Browse published pages from the navbar or an article label. The listing combines text search with a tag or custom facet filter.
- Retired sidebar groups, release inference, semantic version normalization, and tagged Git snapshots.
- Added a configurable root landing page. Text search can open a matching article section by its heading anchor.
- Reading cards start with the first section open and use an accent-tinted **Continue reading** hint. The toolbar uses **Expand sections** and **Collapse sections**.
- Light, Dark, Modern, and Neo are selectable through the navbar. The site config sets the starting mode.
- Build, direct ingest, and watch share YAML resolution. The example config groups settings by purpose and keeps the prepared content path near the top.
- Removed `homepage_feed` and the reading-order page cards. `landing_page` is the only setting for `/`; point it at `feed.path` to open the Feed.
- Removed legacy inputs: `feed_url`, `expandable_feed`, `versioning`, content `images/` folders, and the `?view=` sidebar links. Retired keys are now ignored instead of raising migration errors. Use the content-root `_assets/` folder for images.
- Removed the `drafts` list and the special `drafts/` folder. A page with `status: draft` in its frontmatter is unpublished; remove it to publish at the same URL. Folders are always the site structure.
- `card_meta()` no longer takes a `draft` argument; a draft's status chip comes from its frontmatter.
- The CLI build clears the `.next` production cache so pages with unchanged source never keep a stale sidebar.
- `site.config.js` is generated by every build and no longer tracked. Container images publish only from `v*` tags.
- `rss.site_url` also writes `feed.json` (JSON Feed 1.1) with post bodies, tags, cited sources, and media attachments, plus autodiscovery.
- A `feeds.yaml` beside `mndsite.yaml` publishes recommended feeds as a `feeds.opml` blogroll linked from both feeds. The watcher rebuilds when it changes.

## 0.3.0 — 2026-08-29

Facets describe content; groups browse it; versioning tracks editions. `fields` and the
top-level `facets` block fold into one `frontmatter` block, the per-facet index flags move
out to a dedicated `versioning` block, and the left nav is driven by `display.sidebar`
instead of a flag on each facet.

### Added

- `frontmatter` — the block that owns every frontmatter key mndsite reads, with `facets`
  and `groups` nested inside it.
- `frontmatter.groups` — named bundles of facet names, or the bare word `versioning`.
  A group's chip order follows its facet list.
- `display.sidebar` — left-nav views in order: `pages` (the directory tree) plus group
  names. `[pages]` alone renders no view chips.
- `versioning` — optional edition tracking: `key`, `label`, `color`, `inherit`, `history`,
  `default`, `group_by`. Omitting the block turns it off. Stamps always sort as semver.
- `?field=<key>` — selects which of an open group's fields supplies the value chips.
- Semver values normalize to major.minor.patch (`0.2` → `0.2.0`; `v0.4.1` → `0.4.1`).
- A facet's `key` accepts a list, folding several frontmatter keys into one facet.

### Changed

- `sort: semver` compares major.minor.patch. Two-part stamps pad with `.0`.
- `display.crumbs` is a boolean. The trail is all-or-nothing, so a list said nothing a
  boolean does not.
- `theme.navbar` / `theme.footer` accept `background` to match the page background.
- `latest` is a value of the versioning stamp only. On any other field it is validated
  against the field's domain like any other value.

### Removed

- `collections` — named filter presets. Groups select a value; they do not hide the tree.
- `sidebar.views` — replaced by `display.sidebar`.
- `facets.*.ui` — page chips follow `display.header`; group chips are the view switcher.
- `facets.*.values` and `sort: listed` — facet values are open. Config declares dimensions,
  not vocabularies.
- `fields.identity` — never read by the renderer.

### Migration from 0.2

These renames are rejected at load time with the key to use instead:

| 0.2 | 0.3 |
|---|---|
| `fields:` | `frontmatter:` |
| top-level `facets:` | `frontmatter.facets:` |
| top-level `groups:` | `frontmatter.groups:` |
| `facets.<name>.field` | `facets.<name>.key` |
| `versioning.field` | `versioning.key` |
| `display.crumbs: [home, path]` | `display.crumbs: true` |

And these move out of a facet into the `versioning` block, which a group opts into by
listing the literal `versioning`:

| 0.2 | 0.3 |
|---|---|
| `facets.<name>.index: true` | add the group to `frontmatter.groups` and `display.sidebar` |
| `facets.<name>.inherit` | `versioning.inherit` |
| `facets.<name>.history` | `versioning.history` |
| `facets.<name>.default` | `versioning.default` |
| `facets.<name>.group_by` | `versioning.group_by` |
| `facets.<name>.values` | Removed — any frontmatter value renders |


## 0.2.0 — 2026-08-28

The first versioned contract. Facets, fields, and display lists are settled; collections
and sidebar views are declared and validated but not yet rendered.

### Added

- `facets` — declared content dimensions with `field`, `label`, `color`, `values`, `sort`,
  `default`, and `ui`. Chip colors are generated per facet hue in both themes.
- `fields` — the frontmatter keys mndsite reads. Frontmatter is inert unless named here.
- `display` — `crumbs`, `header`, `toc`, `contents`, `navbar`. Order is display order and
  omission is how an element is turned off.
- `collections` — named facet presets; `default` names the active one.
- `sidebar.views` — left-tree views: `tree` plus any facet name.
- `edit` — "Edit this page" targets, used only when `repo_url` is set.
- `theme.navbar` / `theme.footer` — background overrides.

### Changed

- **Every optional key has a named default instead of `""`.** `none` turns a feature off,
  `auto` derives a value, `default` keeps the built-in. A blank still reads as the default,
  so existing files keep working.

  | Key | 0.1 | 0.2 |
  |---|---|---|
  | `description`, `repo_url`, `feed_url` | `""` | `none` |
  | `components`, `assets` | `""` | `none` |
  | `footer` | `""` | `default` |
  | `theme.navbar`, `theme.footer` | `""` | `none` |
  | `edit.url` | `""` | `auto` |
  | `edit.path` | *(null)* | `auto` |

- **`fields.title` can now be disabled.** `title: none` means no frontmatter key names the
  page title, and pages fall back to their slug. It was previously the one field that
  ignored its mapping and always read `title`.

- **The emitted frontmatter `title` now tracks the resolved title.** Remapping
  `fields.title` used to change the nav label while the renderer kept deriving `<title>` and the
  search index from the original `title` key, so the two disagreed.

### Removed

- Load-time rejection of retired keys (`meta`, `flatten`, `toc`, `reading_time`,
  `theme_toggle`, `limits`, `display.title_row`, `display.info`). Pre-release, an unknown
  key is ignored rather than raising a migration error.

### Migration from 0.1

| 0.1 | 0.2 |
|---|---|
| `meta`, `flatten` | Set the content layout and frontmatter directly |
| `toc: false` | Drop `sections` from `display.toc` |
| `reading_time: false` | Drop `reading_time` from `display.header` |
| `theme_toggle: false` | Drop `theme` from `display.navbar` |
| `limits` | Removed — content renders as supplied |
| `display.title_row` | Removed — the Contents button follows `display.contents` |
| `display.info` | Renamed to `display.contents` |


## 0.1.0

Initial renderer: YAML config, ingest pipeline, container image, static deployment workflow.
Never tagged.
