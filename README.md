# MndSite

MndSite turns publication-ready Markdown and MDX into a portable static website.
Use your own content tree or run [mndmap](https://github.com/kotulc/mndmap) first to
render diagrams. MndSite preserves the prepared routes and builds navigation, page
metadata, search, and optional feeds. Your CI or static host publishes the export.

## Getting Started

From the MndSite checkout, use Node.js 18.17 or later and npm.

```bash
npm ci
node scripts/cli.js build --config mndsite.yaml
npm run preview
```

The checked-in config builds this repository's `docs/` into `dist/`. To build your
own content, save a config beside it and pass that config to the same command. See
[Getting Started](docs/getting-started.md).

## Features

- Navigation follows the Markdown folder tree and explicit `nav_order` entries.
- **Pages** searches published text, headings, titles, and labels. Published pages can also be shown in reading order as cards.
- Optional **reading cards** fold sections within articles and let search open matching headings directly.
- A separate **Feed** page shows selected dated posts. The same selection can publish RSS and JSON Feed, with an optional OPML blogroll.
- Four built-in themes, frontmatter facets, configurable page chrome, and optional custom components and assets adapt the site to the content.

See the [feature overview](docs/features/overview.md) for the published guides.

## mndsite.yaml Reference

Copy [the starter](site/assets/starter.yaml) as `mndsite.yaml` beside your content.

```yaml
title: My Project
content: ./docs
output: ./dist
```

Only `title` is required. The paths shown are defaults and resolve relative to the
config file. The repository's [mndsite.yaml](mndsite.yaml) is the worked example.

### CLI usage

| Build flag | Purpose |
|---|---|
| `--config <path>` | Required path to the site YAML |
| `--content <path>` | Override the YAML content directory |
| `--output <path>` | Override the YAML static export directory |

See [Configuration](docs/configuration.md) for settings, [updates and subscriptions](docs/configuration.md#updates-and-subscriptions)
for feed selection and drafts, and [CHANGELOG.md](CHANGELOG.md) for migrations.

## Local development

Run `npm run ingest` before starting `npm run dev` so Next.js has generated pages and metadata.
In a separate terminal, run `npm run watch` to keep them current. For another site config, use
`npm run watch -- --config <path>`. The watch command also performs an initial ingest.

Use the CLI for a fresh export. `npm run build` runs Next.js against the generated pages.
Run `npm test` after building the standard docs export because the smoke tests read `dist/`.

## Publishing with Trendly

[Trendly](https://github.com/kotulc/trendly) opens the same repository to preview posts,
manage which drafts are public, and read subscriptions. Editors and agents edit the Markdown.
MndSite reads the saved files to build pages and feeds. See [Publishing with Trendly](docs/updates/publishing-with-trendly.md).

## Docker

Run from the directory containing your config and content.

```bash
docker run --rm -v "${PWD}:/workspace" ghcr.io/kotulc/mndsite:latest \
  build --config /workspace/mndsite.yaml
```

In PowerShell, put the command on one line or use a backtick for continuation.
Use `docker build -t mndsite .` in the renderer checkout to build the image locally.
Keep the configured output under the mounted workspace so the export is available on the host.

## Publishing to GitHub Pages

The included workflow builds the docs on pushes to `main` and on manual runs.
It uploads `dist/` to GitHub Pages and also publishes a `latest` container image.
For a project subpath, set the build environment variable `BASE_PATH` to that path,
such as `/mndsite`. Include the same subpath in `rss.site_url` if publishing feeds.
The [deployment guide](docs/features/deployment.md) covers setup and CI examples.

## Publishing the Docker image

The separate tag workflow publishes both the `v*` tag and `latest` to GHCR for
the repository. See [Container publishing](docs/features/deployment.md#publishing-the-image).
