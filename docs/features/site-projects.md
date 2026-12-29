---
title: Site Projects
description: Build a site from its own repository, with its own components and packages
categories:
  - features
tags:
  - cli
  - components
related:
  - title: Getting Started
    url: /getting-started
  - title: Components
    url: /features/components
  - title: Deployment
    url: /features/deployment
status: stable
reading_cards: [components, landing, workspace]
---

# Site Projects

A site is its own project: content, config, components and packages live in the site's
repository, and MndSite is a tool it runs. Nothing is added to or changed in MndSite to build a site.

## Layout [#layout]

```
mndsite.yaml          site config: content, output, components, assets
docs/                 content (Markdown, MDX, _assets/)
.github/workflows/    pages.yml publishes to GitHub Pages
site/components/      the site's components, imported from MDX as '@site/Name'
site/assets/          served at /assets/
package.json          optional: packages the site's components import
.mndsite/             the build workspace, generated and ignored by Git
```

## Commands [#commands]

Run from the site's folder; `--config` defaults to `./mndsite.yaml`.

| Command | Does |
|---|---|
| `npx github:kotulc/mndsite init` | Write the layout above, keeping any file already there |
| `npx github:kotulc/mndsite build` | Export the static site to `output` |
| `npx github:kotulc/mndsite dev [-p 3001]` | Serve the site and rebuild on every change |

- Pin a version with a tag: `npx github:kotulc/mndsite#v0.6.0 build`.
- From a MndSite checkout, `node <checkout>/scripts/cli.js build` is the same command.
- `--content` and `--output` override the config's folders.
- The container runs the same CLI: `docker run --rm -v "$PWD:/workspace" ghcr.io/kotulc/mndsite build`.

## Publish [#publish]

`init` writes `.github/workflows/pages.yml`, which publishes to GitHub Pages on every push to
`main`. Turn on **Settings → Pages → Source: GitHub Actions** once.
[Publish a site project](/features/deployment#publish-a-site-project)

## Components and packages [#components]

| Rule | Detail |
|---|---|
| Import | `import Widget from '@site/Widget'`, or `'@site/charts/Line'` from a subfolder |
| Files | The whole `components` folder is copied: subfolders, CSS modules, JSON |
| Packages | React, React DOM and MndSite's own packages are available; anything else goes in the site's `package.json` (`npm install` first) |
| React | Always MndSite's copy, so a library the site installs shares it |

| Server | Pages are rendered once at build: touch `window` and `document` only in effects |

Relative imports (`../components/custom/Widget`) still work, but break when a page moves.

### Example: an mndmap deck [#mndmap-deck]

[mndmap](https://github.com/kotulc/mndmap) plays slide decks. It ships with MndSite, so a
site only wraps its `Player` in a component that loads a deck from the content's `_assets/`:

```jsx
// site/components/Deck.jsx
/**
 * An mndmap deck played in a page: a YAML deck, or a Markdown page (`.md`) whose `##` sections
 * are its slides. Sized by `site-deck`; its Present button opens it over the whole window.
 */
import { useEffect, useState } from 'react'
import { gather, placed, Player, Problems, read, readPage } from 'mndmap'
import 'mndmap/style.css'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''


export default function Deck({ src, start }) {
  const [shown, setShown] = useState(null)

  // Load and read the deck in the browser; a bad deck shows its problems instead
  useEffect(() => {
    fetch(BASE + src).then(r => r.text()).then(async text => {
      try {
        const base = new URL(BASE + src, window.location.href).href
        const deck = src.endsWith('.md') ? readPage(text, await gather(text, base)) : read(text)
        setShown({ deck: placed(deck, base, BASE) })
      } catch (e) {
        setShown({ problems: e.problems ?? [e.message] })
      }
    })
  }, [src])

  return (
    <div className="site-deck">
      {shown?.deck && <Player deck={shown.deck} start={start} embed />}
      {shown?.problems && <Problems problems={shown.problems} />}
    </div>
  )
}
```

```mdx
import Deck from '@site/Deck'

<Deck src="/_assets/build.deck.yaml" start={2} />
```

- `src` is a YAML deck, or a Markdown page (`.md`) whose `##` sections are the slides.
- `start` opens the player at that slide, counted from 1.
- `embed` keeps the page to the stage, with **Present** to open the deck over the whole window.
- [Presentations](/features/presentations) plays one.
- `site-deck` frames the player as a card a step off the page and sizes it to the reader's
  screen: 16:10, or 3:4 under 640px, never taller than 85% of the screen.
- Players take the site's theme from the suite tokens (`--mnd-*`); set `--mm-*` on `.mm-player`
  to change one player.
- A player owns the arrow keys only once clicked or focused.

## Landing pages [#landing]

A home page often wants the whole window. `layout: landing` gives a page its own components and
nothing else, under the site's navbar and above its footer:

```mdx
---
title: My Project
layout: landing
---

import Home from '@site/Home'

<Home />
```

- Name it `docs/index.mdx` to make it the site's front page, and leave `landing_page` unset.
- The components bring their own `<h1>`; style them with CSS modules and the `--mnd-*` tokens, so they follow every theme.
- `import meta from '@mndsite/meta'` gives components the page index, `{ pages: [{ name, url, desc, published, facets }] }`, to list posts or pages at build time.
- Link sections of the site from the navbar with [`display.navbar`](/configuration#display).

### Written in Markdown [#landing-markdown]

A landing page can stay a Markdown file, with your component drawing its sections:

````markdown
---
title: My Project
layout: landing
sections: home/Landing            # site/components/home/Landing.jsx
parts: [_parts/more.md]           # optional: more files of sections, in order
---

# My project

What it is, in a line.

## See it work

Some words.

```section
kind: demo
deck: /_assets/decks/demo.md
```
````

- Each `##` starts a section; what comes before the first is the opening one.
- A fenced `section` block holds a section's settings, any YAML your component understands.
- `parts` are paths from the page. A folder named `_parts` is never published as pages.
- The component gets `page` (the frontmatter), `sections` (each one's `title` and settings) and, as
  children, each section's Markdown in a `<div>`, in the same order:

```jsx
import { Children } from 'react'

export default function Landing({ sections, children }) {
  return Children.toArray(children).map((words, i) =>
    <section key={i} data-kind={sections[i].kind}>{words}</section>)
}
```

## App pages [#app]

A project's site can hold the project itself. `layout: app` fills the window under the navbar with
a web app built to static files:

```md
---
title: Open the app
description: The editor, in your browser
layout: app
app: /assets/app/
---
```

- `app` is a folder with an `index.html`, or a file, that the site serves: build the app into
  `site/assets/app/`, with relative addresses (`base: './'` in Vite).
- Ignore that folder in Git and build it when publishing, with the workflow's
  [`prepare`](/features/deployment#publish-a-site-project) command.
- Words in the page follow the app; without any, the app is all there is.
- The page's query and hash are passed on: `/play/?deck=…#3` opens the app with both.

The app opens with the reader's theme in its address and hears of each change after, so it can
follow the site:

```js
const THEMES = ['light', 'dark', 'modern', 'neo']
const wear = theme => { if (THEMES.includes(theme)) document.documentElement.dataset.theme = theme }

wear(new URLSearchParams(location.search).get('theme'))
addEventListener('message', e => {
  if (e.origin === location.origin && e.data?.type === 'mnd:theme') wear(e.data.theme)
})
```

### The app's bar in the ribbon [#app-bar]

On a site with a [ribbon](/configuration#display), an app can hand over its title and controls, so the page
has one row of them and not two. The app opens with `?bar=host` in its address, leaves out its own bar, and
says what is in it:

```js
parent.postMessage({ type: 'mnd:bar', title: 'My deck', rename: true, tools: [
  { id: 'place', label: '2 / 7' },                              // no icon: words
  { id: 'save', label: 'Save', icon: 'M8 2v8M2 11v3h12v-3', grid: 16 },
] }, location.origin)

addEventListener('message', e => {
  if (e.origin !== location.origin) return
  if (e.data.type === 'mnd:press') press(e.data.id)
  if (e.data.type === 'mnd:rename') rename(e.data.title)
  if (e.data.type === 'mnd:bar-taken') show_own_bar(!e.data.taken)
})
```

- Send `mnd:bar` again whenever something in it changes.
- A tool's `icon` is one SVG path on a `grid` by `grid` square. It may be `pressed`, `disabled`, or start a `group`.
- Under 1200px there is no room beside the links: `mnd:bar-taken` says so, and the app draws its own bar.
- An app can be searched from the site's box. It sends `mnd:finds` once, hears `mnd:find` with the `words` typed, and answers
  `mnd:found` with those `words` and its `items` (`{ id, label, detail, icon }`). `mnd:pick` brings the `id` chosen.
- With `ribbon: app` there are no links. The ribbon shows on the app's page alone, at any width.

## Network lists [#network]

A `network` block lists what is on the [network](/configuration#network) the site belongs to. The reader's browser asks
for it, so it is up to date without a new build:

````md
```network
title: What's new
show: activity
limit: 5
```
````

| Key | Is |
|---|---|
| `show` | `projects`, `activity` or `charts` |
| `title` | A heading over the list. A site in no network shows neither |
| `limit` | The most to list |
| `kind` | With `projects`: `project`, `study` or `site` |
| `play` | With `charts`: the page of this site that holds mndmap's player, such as `/play/`. Without it, a chart opens on its own site |

## Workspace [#workspace]

Each site builds in `.mndsite/` beside its config (`.mndsite-<name>/` for `<name>.yaml`):
a copy of the app plus the site's generated pages, metadata and caches.

- It holds its own `.gitignore`, so nothing needs adding to the site's.
- Its `node_modules` links to MndSite's packages; the site's own resolve after them.
- Delete it to start fresh. The export still goes to the config's `output`.
- MndSite's own docs build in the checkout itself.
