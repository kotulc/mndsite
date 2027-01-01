---
title: Site identity and networks
moved_from: /specifications/network/
description: What mnd.json says of a site, and how a site joins an index
categories:
  - spec
status: preview
---

# Site identity and networks

Every build publishes `mnd.json` at the site's root. An index reads it to know the site, and to know that its owner
agreed to be in the index.

```json
{
  "version": 1,
  "title": "Example Notes",
  "description": "One line about the site",
  "icon": "/assets/mark.svg",
  "repo": "https://github.com/example/notes",
  "network": "https://index.example.org/",
  "app": "/app/",
  "system": "/system.json",
  "charts": [
    { "title": "How it works", "text": "A tour", "url": "/_assets/decks/how.md", "page": "/overview" }
  ],
  "media": [
    { "kind": "image", "title": "The front desk", "url": "/_assets/desk.jpg", "page": "/overview", "on": "Overview" },
    { "kind": "diagram", "title": "How it flows", "shows": { "layout": "flow" }, "page": "/overview", "on": "Overview" }
  ]
}
```

| Field | Required | From |
|---|---|---|
| `version` | yes | `1` |
| `title` | yes | `title` |
| `description`, `icon`, `repo` | no | `description`, `icon`, `repo_url` |
| `network` | no | `network`; left out when the index serves the site itself |
| `app` | no | the first page with `layout: app` |
| `system` | no | the site's [system cards](/advanced/specifications/system-cards), when it has any |
| `charts` | yes | the site's own decks shown in a `stack` block or a `Deck`, each once, by the first page showing it |
| `media` | no | the images, diagrams, video and audio of the pages, each once, with the page it is `on` first and any other that shows it (`also`). A diagram's `shows` is its [`cards` block](/advanced/specifications/system-cards#blocks), to be drawn from `system`. MndMap's library lists them |

- Addresses starting with `/` are from the site's root, wherever it is served.
- Drafts are left out.
- Fields not listed are ignored, so later versions can add them.

## Joining [#joining]

1. The site publishes `mnd.json` with `network`.
2. The hub's owner lists the site, and it is in the next time the hub is published.
3. A live server ([MndFeed](https://github.com/kotulc/mndfeed)) can also be asked: the deploy posts `{"url": <site URL>}` to `search.ping`.
   It reads `mnd.json`, refuses a site that does not name its network, and drops one that no longer does.
