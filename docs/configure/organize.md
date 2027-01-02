---
title: Organize pages
description: Folders group pages, the ribbon sets collections apart, and what else decides where a page shows up
categories:
  - guide
tags:
  - navigation
  - folders
  - ribbon
related:
  - title: Navtree Naming
    url: /advanced/specifications/navtree-naming
  - title: System cards
    url: /advanced/specifications/system-cards
---

# Organize pages

Two things organize a site. **Folders** group its pages. **Collections**, the links of the ribbon, set whole parts of it apart.
A small site needs only folders.

| | Folder | Collection |
|---|---|---|
| **Is** | A folder of `content` | A link of `display.ribbon` |
| **Holds** | Its files and folders | The folder or page its link opens, or the `pages` it lists |
| **Shows as** | A heading that opens in the list of pages at the left | That whole list, and the marked link in the ribbon |
| **Decides** | The address, the breadcrumbs, and the **Sections** filter of [Pages](/configure/configuration#pages-and-search) | Which pages stand beside each other, and which is next |
| **Can be nested** | Yes | No |

## Folders [#folders]

```text
docs/
  index.md             /
  guide/
    index.md           /guide/
    install.md         /guide/install/
    advanced/
      hosting.md       /guide/advanced/hosting/
```

- A folder is the only way to group pages. Tags, dates and settings never make a group in the list.
- Moving a file changes its address. Keep the old one working with [`moved_from`](/configure/frontmatter#keys).
- `nav_order` orders what is in a folder and moves nothing. [Navigation order](/configure/configuration#navigation-order)
- `nav_closed: [posts]` starts a long folder closed. It opens beside its own pages.

## Collections [#collections]

```yaml
display:
  ribbon:
    - { title: About, url: / }              # one page
    - { title: Projects, url: /projects/ }  # a folder
    - { title: Docs, url: /guide/, pages: [guide, reference] }  # several folders
```

Each link is a collection of its own. Beside its pages, the list at the left has that collection and nothing else, and so do the
links to the next page. A link to one page is a collection of one page, with the [profile](#profile) beside it.

| Write | The collection is |
|---|---|
| `url` alone | The folder it opens, or that one page |
| `pages: [guide, net/join]` | These pages and folders, in this order. `/` is the front page alone |
| `pages: all` | Every page no other link has. One link can have it |
| `ribbon: pages` | One for each folder and page at the top of `content` |

A page that one link lists by name leaves the collection of the folder it is in: with the second line above, `net/join` is with the
guide, and no longer beside the rest of `net`. Its address and breadcrumbs stay those of its folder. Move the file where you can,
and keep this for pages that must stay where they are.

### What the build checks [#checks]

| Found | The build |
|---|---|
| A folder or page listed by two links | Stops |
| A name in `pages` that is no page or folder | Stops |
| A link that opens a page of another collection, or one it doesn't list | Stops |
| Pages in no collection | Warns, and names them |

A page in no collection has its own folder beside it. The front page, the Feed and Pages may be in none: the site's name, the feed
icon and the search box lead to them.

Without a ribbon the whole site is one collection.

## A page by itself [#profile]

A list of one page says nothing, so beside a page alone in its collection there is none. A site can say whose it is there, as a
résumé, a portfolio or a shop does:

```yaml
profile:
  picture: /assets/me.jpg
  name: Ada Example
  text: Bridges and other structures
  email: ada@example.org
  links:
    - { title: github.com/ada, url: "https://github.com/ada" }
  groups:
    - title: Studies
      links:
        - { title: Wind on wires, url: "https://ada.example.org/wind/", icon: "https://ada.example.org/wind/assets/icon.svg" }
  pages: [projects]
```

| Key | Shows |
|---|---|
| `picture` | A path of the site, or a web address |
| `name`, `text` | A name, and a few words under it |
| `email`, `links` | Where else to find you. A link is `{ title, url, icon }`; the icon is `mail`, `phone`, `github`, `linkedin`, `instagram`, `facebook`, `youtube` or `link`, told from the address when left out, or the address of a picture, shown as one shape in the color of the words. `tel:` addresses work too |
| `groups` | Links under a title of their own, `{ title, url, links }`. The `url` is optional: it makes the title a link |
| `pages` | Folders and pages of the site. A folder lists the pages right in it, in their order, so a new one appears by itself |

All of it is optional. On a phone it is in the menu, as the list of pages is elsewhere. Without a `profile` the column stays empty, so the text does
not move from page to page.

## What does not follow the folders [#apart]

| What | How it is placed |
|---|---|
| [Feed](/configure/publishing#feed) | By date, from any folder in `posts.include`. The posts also stay pages of their folder |
| [Tags and categories](/configure/configuration#facets) | They filter Pages and the Feed, across all folders and collections |
| [Pages](/configure/configuration#pages-and-search), Cards and the Feed page | Made by the build, at `/browse/`, `/cards/` and `posts.path`. They are not in the list |
| [System cards](/advanced/specifications/system-cards) | From a `cards` folder beside `mndsite.yaml`. They are data and make no pages: a `cards` block draws them on a page of yours, and `card: Shop` says a page is about one |
| [Landing and app pages](/advanced/site-projects#landing) | In their folder, but shown without the list beside them |
| `landing_page` | Opens another page at `/`, for a site with no front page of its own |
| [Network](/advanced/specifications/network) | Other sites, in the search, the Feed and **Activity**. Each keeps its own folders and collections |
| `_assets/`, `_parts/`, drafts | Never pages of the site |

**Sections** in the sidebar are the headings of the page being read, not folders. [Reading cards](/configure/configuration#reading-cards) fold those headings.
