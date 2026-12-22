---
title: Publishing a site
description: Build for the address it will live at, upload the folder, and readers follow.
pace: 2
transition: shift
---

# Publishing a site

Build once for the address the site will have, then upload the folder.

## Build for its address

The address decides two settings.

A site served under a path, such as `example.org/project/`, builds with `BASE_PATH=/project`.
Feeds need the full address in `rss.site_url`.

```mndmap
nodes:
  - { id: config, label: mndsite.yaml, role: note, hue: 40, body: "rss.site_url" }
  - { id: base, label: BASE_PATH, role: note, hue: 40, body: "/project" }
  - { id: build, label: mndsite build }
  - { id: dist, label: dist/, role: folder, hue: 150 }
edges:
  - { from: config, to: build }
  - { from: base, to: build }
  - { from: build, to: dist, flow: true }
builds:
  - mark: [base]
    text: A path prefix only when the site lives under one.
  - mark: [config]
    text: The public address, for feed links.
```

## Upload, and it is live

Any static host serves `dist/` as it is.

On GitHub, the workflow `init` writes builds and publishes on every push to `main`.

```mndmap
nodes:
  - { id: dist, label: dist/, role: folder, hue: 150 }
  - { id: host, label: Static host, role: external, body: "GitHub Pages, a bucket, a server" }
  - { id: readers, label: Readers, role: actor }
  - { id: subs, label: Feed readers, role: actor }
edges:
  - { from: dist, to: host, label: upload, flow: true }
  - { from: host, to: readers, label: pages }
  - { from: host, to: subs, label: rss.xml, dash: dashed }
builds:
  - show: [readers, host->readers]
    text: Readers get pages, search and cards.
  - show: [subs, host->subs]
    text: Subscribers get the feed.
```
