---
title: Frontmatter
moved_from: /frontmatter/
description: Every page-level key MndSite reads, and where each one appears on the site
categories:
  - reference
tags:
  - frontmatter
  - facets
related:
  - title: Configuration
    url: /configure/configuration
  - title: Publishing and versions
    url: /configure/publishing
  - title: Metadata Contract
    url: /advanced/specifications/metadata
status: stable
---

# Frontmatter

Frontmatter holds facts about one page. MndSite reads the keys below. Any other key
is kept on the page for custom MDX components and otherwise ignored.
[Core rules](/get-started/introduction#rules)

```yaml
---
title: My Post
description: A one-line summary for the sidebar, cards, and search.
date: 2026-01-15
status: stable
categories: [guide]
tags: [yaml, markdown]
reading_time: 4
related:
  - title: Configuration
    url: /configure/configuration
---
```

## Keys [#keys]

| Key | Type | Effect |
|---|---|---|
| `title` | text | Page title, navigation label, and browser title. Falls back to the file name, or the folder name for an `index` page. A Markdown page with no `#` heading of its own opens with it. |
| `folder_title` | text | On an `index` page only: its folder's sidebar label, when it differs from the page's `title`. Defaults to the page's title. |
| `description` (or `desc`) | text | Summary in the sidebar, cards, search results, and `<meta name="description">` |
| `date` | `YYYY-MM-DD` | Publication date under the title. Required for the [Feed](/configure/publishing#feed). |
| `status` | text | Status chip. `draft` unpublishes the page; see [Status](#status). |
| `tags`, `categories` | list | Label chips and Pages filters. Tags are lowercased and normalized; a `/` keeps a path (`risk/critical`). |
| `reading_time` | number | Minutes shown under the title. Shown only when supplied. |
| `moved_from` | text or list | The page's old addresses, such as `/old-name/`. The published site sends their readers here |
| `banner` | text or map | A [picture across the window](/customize/blocks#banner) over the page |
| `card` | text | The [system card](/advanced/specifications/system-cards) this page is about, by name. Drawings of the card lead here |
| `related` | list | **Related** in the sidebar: `{ title, url }` entries or bare URLs |
| `reading_cards` | list, map, or `false` | A list of heading anchors folds only those sections; a map of anchor → preview folds every section with previews; `false` shows the whole article. |
| `reading_cards_depth` | `2` or `3` | Fold `##` sections (2) or also `###` subsections (3). [Reading cards](/configure/configuration#reading-cards) |
| `layout` | `landing` | The page's own components, edge to edge: no sidebar, title or contents. [Landing pages](/advanced/site-projects#landing) |
| `layout` | `app` | A web app fills the window under the navbar; `app` is its address in the site. [App pages](/advanced/site-projects#app) |
| `sections`, `parts` | text / list | On a landing page: the component that draws its `##` sections, and more files of them. [In Markdown](/advanced/site-projects#landing-markdown) |
| `export` | `pdf` | Adds a **PDF** button to the page, which opens the print window |
| `site`, `sources`, `cover` | text / list / map | Feed card source label, cited sources and media, and cover image. See [Feed cards](/configure/publishing#feed-cards). |

Site config can map these fields to other keys and declare more label types
(facets). [Frontmatter mappings](/configure/configuration#frontmatter-mappings)

## Status [#status]

`status` is both a label and the publication switch.

| Value | Meaning |
|---|---|
| `draft` | Unpublished. Left out of pages, navigation, search, Feed, RSS, and JSON Feed. |
| `preview` | Published, marked as early or incomplete |
| `stable` | Published and current |
| `deprecated` | Published, kept for reference |

- Only `draft` changes the build; other values are labels you can filter by.
- Publish by removing `status: draft` (or changing it). The URL and feed ID stay the same.
- A folder whose pages are all drafts disappears from navigation until one is published.
- Draft files still live in the repository. Keep private material out of public repositories.

## Where values appear [#where-values-appear]

| Place | Shows | Controlled by |
|---|---|---|
| Breadcrumbs | Section and page titles | `display.crumbs` |
| Under the title | Date, reading time, label chips | `display.header` |
| Right sidebar | Description, page sections, Related | `display.toc` |
| Pages listing | Title, description or excerpt, label chips | Search and label filters |
| Feed card | Title, date, description, source, media, chips | `posts.include` |

Label chips link to matching pages in the Pages listing.

## Rules [#rules]

- **Supplied, not generated.** MndSite never infers tags, categories, descriptions, or related pages.
- **Absent is fine.** A page without a key simply omits that element.
- **Links in the body** join **Related**: pages of this site first, then outside links.
- **Word count** is computed from the body; reading time is shown only when supplied.
- **Versions** are not page frontmatter. Record releases in the changelog. [Versions and releases](/configure/publishing#versions-and-releases)
