---
title: Deployment
moved_from: /features/deployment/
description: Publish the static export to GitHub Pages, any static host, or from a container
categories:
  - features
tags:
  - static-hosting
  - containers
reading_cards: [full-pipeline-in-ci, included-deployment-workflow, container-build, local-build]
related:
  - title: Configuration
    url: /configure/configuration
  - title: Content Pipeline
    url: /advanced/content-pipeline
status: stable
---

# Deployment

import Deck from '@site/Deck'

Build a static export locally or in a container, then publish it with your hosting
workflow. This guide covers the included workflow, deployment subpaths, and the public
URLs used by feeds. The output defaults to `dist/` beside the YAML config.

<Deck src="/_assets/decks/publish.md" />

## Publish a site project [#publish-a-site-project]

A [site project](/advanced/site-projects) publishes to GitHub Pages through MndSite's reusable
workflow. `init` writes the caller; it is all the site's repository needs:

```yaml
jobs:
  publish:
    uses: kotulc/mndsite/.github/workflows/pages.yml@main
    permissions: { contents: read, pages: write, id-token: write }
```

1. Turn on **Settings → Pages → Source: GitHub Actions**.
2. Push to `main`, or run the workflow from **Actions**.

| Input | Default | Purpose |
|---|---|---|
| `config` | `mndsite.yaml` | The site's config, relative to its repository |
| `prepare` | none | A command run before the build, its packages installed: `npm run build:app` builds an app the site [holds](/advanced/site-projects#app) |
| `base_path` | `auto` | Route prefix; `auto` uses the Pages site's own, none for a custom domain |

- After deploying, it pings the config's [`search.ping`](/configure/configuration#all-sites-search), unless that is `none`.
- It builds with the MndSite commit it is called at: `@v0.6.0` pins a release.
- It installs the site's own packages when the repository has a `package.json`.
- With subscriptions on, set `rss.site_url` to the published address.

## Host the export

Serve the build output as a directory, including `_next/`, copied assets, and any
enabled feed files. Preserve directory URLs such as `/guide/`, backed by
`guide/index.html`.

For hosting under a path such as `https://example.org/project/`, set
`BASE_PATH=/project` during the production build. When subscriptions are enabled,
set `rss.site_url: https://example.org/project/` as well. `BASE_PATH` prefixes site
routes and assets, and `rss.site_url` sets the absolute URLs used in subscriptions.
Leave `BASE_PATH` unset for an export hosted at the domain root.

## Full pipeline in CI

Run the build after the content tree and site config are available:

```bash
node scripts/cli.js build --config mndsite.yaml
```

Publish the configured output directory in the next CI step. Use `--content`
if your workspace uses a separate prepared directory.

## Included deployment workflow

The included [workflow](https://github.com/kotulc/mndsite/blob/main/.github/workflows/deploy.yml)
runs on pushes to `main` and can also be run manually. It installs dependencies,
runs the CLI, verifies the standard docs export with smoke tests, and uploads
`dist/`. A separate job deploys that artifact. Container images are published
only from tags.

### One-time setup

1. Enable workflow-based deployment in the repository’s static hosting settings.
2. For a project site served under the repository slug, set the Actions
   variable `BASE_PATH` to that subpath, for example `/mndsite`.
3. Push to `main` or run the workflow manually and check the result in **Actions**.

### Repository variables

| Variable | Default | Purpose |
|---|---|---|
| `CONTENT_SOURCE` | Use YAML `content` | Optional path to a different content tree, relative to the workspace |
| `BASE_PATH` | Empty | Prefix for routes and assets on project sites |

The included workflow uploads `./dist`. Update the artifact path in your workflow
if you change where the renderer writes the export.

## Container build

From the workspace containing the config and content, run:

```bash
docker run --rm -v "${PWD}:/workspace" ghcr.io/kotulc/mndsite:latest build
```

In PowerShell, run the command on one line or use a backtick as the continuation
character. For a locally built image, run `docker build -t mndsite .` from the
renderer checkout and use `mndsite` as the image name.

Keep the output directory under the mount to retrieve it on the host. Use
`-e BASE_PATH=/project` before the image name to pass a deployment subpath.

### Publishing the image

The tag workflow builds and pushes `ghcr.io/<owner>/<repository>:<tag>` and
`ghcr.io/<owner>/<repository>:latest` when a `v*` Git tag is pushed.

## Local build

```bash
npx github:kotulc/mndsite build    # from the site's folder; npm run build in a checkout
npm run preview                    # in a checkout: serve its dist/
```

Omit `BASE_PATH` for this root-hosted preview. `npm run preview` serves `dist/`
from the renderer checkout. Serve a different output directory directly if you
used a custom YAML `output` or a CLI override.
