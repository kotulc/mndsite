---
title: Intro
description: Static documentation sites from plain markdown
layout: landing
landing:
  template: notebook
  colors: viridis
  backdrop: none
  type: mono
---

# A folder of Markdown is a website.

MndSite adds the navigation, search, labels, slides and feeds. This page is one Markdown file: each cell is what is
written in it, and under it is what comes out.

[Build your first site](/get-started/first-site/) [Read the introduction](/get-started/introduction/)

```section
show: page
alt: A web page with a list of pages, an article and its contents
```

## Folders are the structure

Each folder is a section and each file is a page. Addresses and navigation follow the tree, and MndSite never moves
or renames a page.

[Organize pages](/configure/organize/)

```section
show: flow
nodes:
  docs/: [0, 1]
  guide/: [1, 0]
  blog/: [1, 2]
  first.md: [2, 0]
  news.md: [2, 2]
edges:
  - docs/ -> guide/
  - docs/ -> blog/
  - guide/ -> first.md
  - blog/ -> news.md
```

## Facts stay with their page

Title, date, tags and related links are lines at the top of the file. The labels, filters and search on the site come from
them, and nothing is made up.

[Frontmatter](/configure/frontmatter/)

```section
show: terms
terms: [title, description, date, tags, categories, related, cover, status]
```

## Slides play in the page

A deck is Markdown too. It plays where you put it, and opens full screen.

[Presentations](/customize/presentations/)

```section
show: slide
cards: [Write, Build, Publish]
mark: Build
```

## Pictures come from a few lines

Thirteen illustrations take their settings from a block like this one. Use them on a front page, or in any other.

[Every illustration, with its settings](/customize/landing/#illustrations)

```section
show: chart
bars: [3, 5, 4, 8, 7, 11]
lines: [2, 4, 5, 6, 9, 10]
names: [Jan, Feb, Mar, Apr, May, Jun]
```

## Eight ways to open a site

This page is a notebook. One word at the top of the file makes it a map, a journey or a wall of drawings, with the same text.

[Landing pages](/customize/landing/)

```section
show: matrix
columns: 18
rows: 10
```

## Publish it anywhere

One command writes a folder of static files, for GitHub Pages or any other host.

[Deployment](/configure/deployment/)

```section
show: flow
nodes:
  Markdown: [0, 0.5]
  mndsite build: [1, 0.5]
  GitHub Pages: [2, 0]
  Your host: [2, 1]
edges:
  - Markdown -> mndsite build
  - mndsite build -> GitHub Pages
  - mndsite build -> Your host
mark: mndsite build
```

## Start here

In a new folder, or in a repository you have. Files already there are kept.

```bash
npx github:kotulc/mndsite init
```

[Your first site](/get-started/first-site/) [Bring an existing site](/get-started/existing-site/)

```section
wide: true
```
