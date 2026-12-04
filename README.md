# MndSite

MndSite turns a folder of Markdown or MDX into a static website with navigation,
search, label filters, and optional feeds. Publish the exported folder on any
static host.

## Quick start

Requires Node.js 18.17 or later.

```bash
npm ci
node scripts/cli.js build --config mndsite.yaml
npm run preview
```

This builds the repository's `docs/` into `dist/`. For your own site, run
`npx github:kotulc/mndsite init` in its folder, then `npx github:kotulc/mndsite dev`.
[Getting Started](docs/getting-started.md) · [Site Projects](docs/features/site-projects.md)

## Core rules

| Rule | In practice |
|---|---|
| Folders are the site structure | URLs and navigation follow the content tree. `nav_order` only orders siblings. |
| Frontmatter holds facts about one page | `title`, `description`, `date`, `status`, `tags`, `categories`, `related` |
| Site config holds site-wide settings | `mndsite.yaml`: paths, navigation order, label types, display, feed selection, theme |
| `status: draft` unpublishes a page | Remove it to publish; the URL never changes |
| Dated pages can join the feed | A valid `date` plus a path under `feed.include` |
| Labels are authored, never generated | No keyword extraction, tagging, or related-page scoring |
| Releases live in the changelog | `MAJOR.MINOR` is the config contract; retired keys are ignored |

Details: [About](docs/about.md#rules).

## Features

- Navigation, breadcrumbs, and per-page section links from the folder tree.
- **Pages**: site-wide search and label filters with shareable URLs.
- **Reading cards** that fold long articles into sections and open from search results.
- **Feed** of dated posts, plus RSS, JSON Feed, and an optional OPML blogroll.
- Four themes, configurable page chrome, and custom MDX components and assets.
- One build command for local, container, and CI use.

## Documentation

| Guide | Covers |
|---|---|
| [Getting Started](docs/getting-started.md) | Install, build, and local development |
| [Configuration](docs/configuration.md) | Every `mndsite.yaml` setting |
| [Frontmatter](docs/frontmatter.md) | Every page-level key, including `status` |
| [Publishing and versions](docs/features/publishing.md) | Drafts, the Feed, subscriptions, releases, and the changelog |
| [Site Projects](docs/features/site-projects.md) | A site in its own repository: CLI, components, packages |
| [Content Pipeline](docs/features/content-pipeline.md) | How folders become pages, navigation, and indexes |
| [Deployment](docs/features/deployment.md) | Hosting, `BASE_PATH`, containers, and CI |
| [Specifications](docs/specifications/format.md) | Contracts and the tests that verify them |
| [CHANGELOG](CHANGELOG.md) | Changes and migrations by release |

## Commands

| Command | Purpose |
|---|---|
| `npx github:kotulc/mndsite init` | Start a site project in the current folder |
| `npx github:kotulc/mndsite build [--config <path>] [--content <dir>] [--output <dir>]` | Full static build of the site in the current folder |
| `npx github:kotulc/mndsite dev [--config <path>] [-p <port>]` | Development server, rebuilding on save |
| `npm run build`, `npm run dev` | The same, for MndSite's own docs in a checkout |
| `npm run ingest` | Regenerate pages from the repository's `mndsite.yaml` |
| `npm test` | Tests; build the docs first, since the smoke tests read `dist/` |

## Container and publishing

```bash
docker run --rm -v "${PWD}:/workspace" ghcr.io/kotulc/mndsite:latest build
```

- The deploy workflow builds the docs on pushes to `main` and uploads `dist/` to the static host.
- Pushing a `v*` tag publishes the container image as that tag and `latest`.
- For a subpath host, set `BASE_PATH` (for example `/mndsite`) and include it in `rss.site_url`.
- Other repositories publish to Pages with the reusable workflow `init` writes.

See [Deployment](docs/features/deployment.md).
