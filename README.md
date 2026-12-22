# MndSite

**Static sites from a folder of Markdown.** MndSite turns Markdown or MDX into a website with
navigation, search, a cards view of the whole site, slide decks, and optional feeds. The output
is plain static files for any host.

MndSite is the publisher of the mnd suite, alongside [mndmap](https://github.com/kotulc/mndmap)
(decks and the shared look) and mndflow (modelling).

- **Docs:** <https://kotulc.github.io/mndsite/>
- **Requires:** Node.js 20 or later


## Start a site

```bash
npx github:kotulc/mndsite init     # write mndsite.yaml, docs/index.md and a Pages workflow
npx github:kotulc/mndsite dev      # serve it, rebuilding on save
npx github:kotulc/mndsite build    # export the static site to dist/
```

Push to `main` and the workflow from `init` publishes to GitHub Pages.
[Getting Started](docs/getting-started.md)


## What you get

| Feature | In short |
|---|---|
| Navigation | Sidebar, breadcrumbs and page sections, all from the folder tree |
| Pages and search | Search with label filters and shareable URLs; optionally across every MndSite site |
| Cards view | The whole site as cards, from folders down to sections |
| Reading cards | Long articles folded into the sections you choose |
| Presentations | mndmap decks played inside a page |
| Feed | Dated posts, RSS, JSON Feed, and an OPML blogroll |
| Themes | Light, Dark, Modern and Neo, plus your own MDX components |


## Core rules

| Rule | In practice |
|---|---|
| Folders are the site structure | URLs and navigation follow the tree; `nav_order` only orders siblings |
| Frontmatter holds facts about one page | `title`, `description`, `date`, `status`, `tags`, `categories`, `related` |
| Site config holds site-wide settings | `mndsite.yaml`: paths, order, labels, display, feed, theme |
| `status: draft` unpublishes a page | Remove it to publish; the URL never changes |
| Labels are authored, never generated | No keyword extraction, tagging or related-page scoring |
| Releases live in the changelog | `MAJOR.MINOR` is the config contract; retired keys are ignored |

[All rules](docs/about.md#rules)


## Documentation

| Guide | Covers |
|---|---|
| [Getting Started](docs/getting-started.md) | Install, build, and local development |
| [Configuration](docs/configuration.md) | Every `mndsite.yaml` setting |
| [Frontmatter](docs/frontmatter.md) | Every page-level key |
| [Site Projects](docs/features/site-projects.md) | A site in its own repository: CLI, components, packages |
| [Content Pipeline](docs/features/content-pipeline.md) | How folders become pages, navigation, and indexes |
| [Publishing and versions](docs/features/publishing.md) | Drafts, the Feed, subscriptions, releases |
| [Presentations](docs/features/presentations.md) | Playing mndmap decks in a page |
| [Deployment](docs/features/deployment.md) | Hosting, `BASE_PATH`, containers, and CI |
| [Specifications](docs/specifications/format.md) | Contracts and the tests that verify them |
| [CHANGELOG](CHANGELOG.md) | Changes and migrations by release |


## Commands

| Command | Does |
|---|---|
| `npx github:kotulc/mndsite init` | Start a site project in the current folder |
| `npx github:kotulc/mndsite build [--config <path>] [--content <dir>] [--output <dir>]` | Export the site; `--config` defaults to `./mndsite.yaml` |
| `npx github:kotulc/mndsite dev [--config <path>] [-p <port>]` | Development server, rebuilding on save |
| `docker run --rm -v "${PWD}:/workspace" ghcr.io/kotulc/mndsite build` | The same build in a container |

Pin a release with a tag: `npx github:kotulc/mndsite#v0.6.0 build`.


## Working on MndSite

```bash
npm ci
npm run build      # build these docs into dist/
npm run preview    # serve dist/
npm test           # after a build: the smoke tests read dist/
```

- `npm run dev` serves the docs and rebuilds on save; `npm run ingest` regenerates pages only.
- mndmap is a git dependency, pinned to a full commit sha in `package.json`.
- Pushes to `main` deploy the docs. A `v*` tag publishes the container image as that tag and `latest`.
