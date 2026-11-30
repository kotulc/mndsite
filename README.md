# MndSite

A portable static site renderer for publication-ready Markdown and MDX — drop it into any CI/CD pipeline as a build step.

Point it at a directory of content with a YAML config, and it outputs a fully-built static website ready to deploy anywhere.


## Purpose

`mndsite` is a Next.js + Nextra-based static site renderer designed to work at the end of a markdown publishing pipeline. In the typical workflow, **mndmap** organizes source markdown, enriches frontmatter, and emits a destination directory; `mndsite` mirrors that tree, builds navigation, and produces a `dist/` folder. Publishing is left to the caller.

[Trendly](https://github.com/kotulc/trendly) opens the same repository to preview posts, manage draft publication, and read RSS subscriptions. Editors and agents work on the Markdown files. mndsite builds the public pages, post feed, and RSS from those files and `mndsite.yaml`.

Raw markdown directories also work when content is already publication-ready — the same YAML config and CLI apply.

The engine is packaged as a Docker image: mount your content and config, get a static site.


## How It Works

```text
source Markdown/MDX
  → mndmap (optional — organization, metadata, assets)
  → mndsite ingest + build
  → dist/
```

1. Prepare a content directory (from mndmap or your own markdown tree)
2. Provide an `mndsite.yaml` config pointing at that content
3. Run the CLI or Docker container to ingest and build
4. A fully-built static site appears in your output directory

See [Getting Started](docs/getting-started.md) to have a site running in minutes,
or browse [Features](docs/features/overview.md) for the full capability overview.


## Features

- **Markdown → MDX** — automatic conversion; mirrors any folder structure without regrouping
- **MDX and inline SVG** — publication-ready MDX and diagrams preserved from upstream
- **`_assets/` handoff** — static assets copied to `public/_assets/` with path rewriting
- **Images** — legacy `images/` subtrees copied and path-rewritten; corrupt EXIF stripped
- **Reading time** — displayed when supplied in frontmatter
- **Facets** — tags, categories, or any declared frontmatter dimension, rendered as colored chips
- **Pages** — browse and filter published pages with shareable URLs
- **Related links** — outbound links and frontmatter `related` entries in the ToC sidebar
- **Nav ordering** — sibling order via `nav_order` from mndmap or YAML
- **Custom components** — optional consumer React components synced each build
- **Breadcrumbs** — trail above the title (`display.crumbs`)
- **Right sidebar** description, sections, related pages, related links, and recent posts (`display.toc`)
- **Theme toggle** — light / dark / system toggle in the navbar (`display.navbar`)
- **GitHub header icon** — circular GitHub repo link, auto-shown from `repo_url`
- **YAML config** — single file drives the entire build
- **Docker** — packaged as a container for use in any CI/CD pipeline


## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- npm (bundled with Node.js)

### Install

```bash
npm install
```

### Local Development

Configure via `mndsite.yaml` (or copy the included one), then:

```bash
npm run ingest              # mirror docs/ into pages/ (default source)
npm run dev                 # development server with hot reload
npm run watch               # re-ingest on markdown changes (second terminal)
npm run build               # production build → dist/
npm run preview             # serve dist/ locally
npm test                    # run all tests
```

### CLI Usage

For config-driven builds (required for Docker and CI), use the CLI:

```bash
node scripts/cli.js build --config mndsite.yaml
```

| Flag | Description |
|---|---|
| `--config <path>` | **(required)** Path to an `mndsite.yaml` config file |
| `--content <path>` | Override the content directory from YAML |
| `--output <path>` | Override the output directory from YAML |

The CLI reads the YAML, ingests content, generates `site.config.js`, runs Next.js build,
and exits with the build's exit code.


## mndsite.yaml Reference

Save [the starter](site/assets/starter.yaml) as `mndsite.yaml` beside your content:

```yaml
title: My Project
content: ./docs
output: ./dist
```

Only `title` is required. The source and output paths shown here are the defaults
and resolve relative to the YAML file. mndmap can supply `content` and `nav_order`
when it prepares the destination tree.

See the [configuration guide](docs/configuration.md) for all settings, including
[Pages and Browse](docs/configuration.md#pages), [feeds and RSS](docs/configuration.md#updates-and-subscriptions),
and [subpath deployments](docs/configuration.md#base_path-environment-variable).
This repository's [mndsite.yaml](mndsite.yaml) is the worked example that builds
the MndSite docs.

For local preview with a custom config, run `npm run watch -- --config <path>`
and `npm run dev` in separate terminals.


## Docker

### Build the image

```bash
docker build -t mndsite .
```

### Run a build

```bash
# Linux / macOS
docker run --rm \
  -v $(pwd):/workspace \
  mndsite build --config /workspace/mndsite.yaml

# Windows (PowerShell)
docker run --rm `
  -v ${PWD}:/workspace `
  mndsite build --config /workspace/mndsite.yaml
```

The container mounts your workspace, reads `mndsite.yaml`, and writes the built site to the
`output` path defined in the YAML (default: `./dist` relative to the YAML file).

### Using from another project

Pull the published image from GHCR and add a build step to your CI:

```yaml
- name: Build docs
  run: |
    docker run --rm \
      -v ${{ github.workspace }}:/workspace \
      ghcr.io/kotulc/mndsite:latest \
      build --config /workspace/mndsite.yaml
```

Ship an `mndsite.yaml` in your repo root pointing at your docs folder:

```yaml
title: My Project
repo_url: https://github.com/username/my-project
content: ./docs
output: ./dist
```

If the site is served from a subpath, pass `BASE_PATH` as an environment variable at
build time (see above) — it does not belong in `mndsite.yaml`.

Then add your own publish step (GitHub Pages, Vercel, S3, etc.) after the build step.


## Publishing to GitHub Pages

The included workflow (`.github/workflows/deploy.yml`) builds and deploys automatically
on every push to `main`. One-time setup:

**1. Enable GitHub Pages**
- Repository **Settings → Pages → Build and deployment**
- Set **Source** to `GitHub Actions` → **Save**

**2. Set BASE_PATH** *(project pages repos only)*
- **Settings → Secrets and variables → Actions → Variables → New repository variable**
- Name: `BASE_PATH`, Value: `/repo-name` (e.g. `/mndsite`)

**3. Push to main**

```bash
git push
```

Go to the **Actions** tab to watch progress. Your site will be live at:
```
https://<username>.github.io/<repo-name>/
```


## Publishing the Docker Image

Tag a release to publish the image to GHCR automatically:

```bash
git tag v1.0.0
git push origin v1.0.0
```

The publish workflow (`.github/workflows/publish-image.yml`) builds and pushes:
- `ghcr.io/kotulc/mndsite:latest`
- `ghcr.io/kotulc/mndsite:v1.0.0`
