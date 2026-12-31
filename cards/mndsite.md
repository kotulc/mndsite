# MndSite

icon: web
color: yellow
description: A configuration-driven static site publication engine.
purpose: Provide a common organizational template for published content.
inputs: docs (Markdown pages), assets, config (the site), cards (system cards)
outputs: published sites

## Settings

type: library
status: active
description: Reads `mndsite.yaml`, fills in every default, and names a mistake in plain words.
inputs: config (the site)
outputs: settings

## Ingest

type: library
status: active
description: Turns a folder of Markdown into pages, with their tree, links, dates and tags.
inputs: docs (Markdown pages), assets, settings, drawings
outputs: pages, search words
depends on: Settings

## Card drawings

type: library
status: active
description: Publishes a folder of system cards as data, and draws them where a page asks.
inputs: cards (system cards), settings
outputs: drawings
depends on: Settings

## Reading frame

type: library
status: active
description: The navbar, tree, article and sidebar every page stands in, on one grid.
inputs: pages, search words
outputs: published sites
depends on: Ingest
