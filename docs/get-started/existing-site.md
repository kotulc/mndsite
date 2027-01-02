---
title: Bring an existing site
description: What MndSite reads as it is from Jekyll, WordPress or a folder of notebooks, and how to keep a site's look and addresses
categories:
  - guides
tags:
  - markdown
  - migration
related:
  - title: Pictures, video and forms
    url: /customize/blocks
  - title: Configuration
    url: /configure/configuration
---

# Bring an existing site

Start with the files as they are. A site that is Markdown already should build before you change a page.

```yaml
# mndsite.yaml
title: My site
content: ./docs      # or . when the pages are at the top of the repository
```

## What is read as it is [#as-it-is]

| In your files | Becomes |
|---|---|
| Pictures beside a page, or from the root: `images/a.jpg`, `../a.jpg`, `/images/a.jpg` | Published with the site. One that is missing is named in the build's output |
| A link to a file beside it: a PDF, a spreadsheet | The same |
| A link to another Markdown file, `notes/hours.md#open` | A link to its page |
| A video's address on a line of its own | [A video](/customize/blocks#video) |
| HTML comments, `<br>`, `class`, `style`, `<a@b.c>`, `x < 3`, `{: .note}` | What MDX accepts, in `.md` pages |
| A Jupyter notebook, `.ipynb` | [A page](#notebooks) |

Folders that start with a dot, and `node_modules`, are never read.

## Where to get the Markdown [#markdown]

- **Jekyll**: it is Markdown already. Remove `layout:` lines and leave `_config.yml` and `_layouts` behind.
- **WordPress**: **Tools**, **Export** gives one XML file. A converter such as `wordpress-export-to-markdown` makes a folder of pages
  and pictures from it. Shortcodes in square brackets do nothing here: write a [form](/customize/blocks#form) or a
  [video](/customize/blocks#video) where they were.

## Notebooks [#notebooks]

A notebook is a page like any other, with its text, its code, and what each cell printed or drew. Give it a title and a date in a first
cell, of the raw kind:

```yaml
---
title: House prices
date: 2020-06-01
---
```

- Data frames are tables, and pictures are published with the site.
- An interactive figure has no picture in the file. Save it with one, such as `fig.show("png")`.
- Tag a cell `remove-input`, `remove-output` or `remove-cell` to leave that part out.

## Keep its look [#look]

- `styles` names a folder of your own CSS, which comes after MndSite's. Fonts can be in it too.
- `theme.tokens` sets the colors. Prefer it to CSS, as every theme, chart and diagram follows.
- A `banner` in a page's frontmatter puts a [picture across the window](/customize/blocks#banner).
- `posts: { path: / }` makes the front page the latest posts, under whatever its own page says.

Colors that are right on white can be hard to read on black. Look at the site in all four themes.

## Keep its addresses [#addresses]

- `moved_from` in a page's frontmatter lists the addresses it had.
- `moved` in `mndsite.yaml` is for pages that are now on another site:

```yaml
moved:
  /shop/: https://shop.example.org/
```

[Two sites were converted this way](https://kotulc.github.io/gallery/conversions/), each shown before and after.
