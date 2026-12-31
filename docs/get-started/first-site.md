---
title: Your first site
moved_from: /getting-started/
description: Build this site, then point MndSite at your own Markdown
categories:
  - guide
tags:
  - setup
  - npm
related:
  - title: Configuration
    url: /configure/configuration
  - title: Frontmatter
    url: /configure/frontmatter
status: stable
---

# Your first site

Build the example site, then use the same command for your own Markdown or MDX.

## Prerequisites [#prerequisites]

- Node.js 20 or later (`node --version`) and npm.
- For a container build instead, see [Deployment](/configure/deployment#container-build).

## Build this site [#build-this-site]

```bash
npm ci
npm run build
npm run preview
```

The repository's `mndsite.yaml` builds `docs/` into `dist/`, and `npm run preview` serves it.

## Build your own site [#your-own-site]

1. Start the project in a new folder or an existing repository. Files already there are kept.

   ```bash
   npx github:kotulc/mndsite init
   ```

   This writes `mndsite.yaml`, `docs/index.md`, a publishing workflow, and a `.gitignore`.
   Edit `title` in `mndsite.yaml`.

2. Add Markdown or MDX under `content`. Folders become sections and files become pages.
   Name a folder's landing page `index.md` (or `home.md`).
3. Give each page a title and anything else it needs:

   ```yaml
   ---
   title: My Page
   description: One line for the sidebar and search.
   date: 2026-01-15
   tags: [markdown]
   ---
   ```

4. Build from the site's folder:

   ```bash
   npx github:kotulc/mndsite build
   ```

5. Serve the output folder with any static file server, or push to publish on GitHub Pages.
   [Publish a site project](/configure/deployment#publish-a-site-project)

Add `status: draft` to a page to keep it out of the build until it is ready.
[Frontmatter](/configure/frontmatter) · [Configuration](/configure/configuration) · [Core rules](/get-started/introduction#rules)

## Local development [#local-development]

```bash
npx github:kotulc/mndsite dev    # serve the site in the current folder, rebuilding on save
npm run dev                      # in a MndSite checkout: serve MndSite's own docs
```

- `dev` follows the content, `assets`, and `components` folders, the YAML, and `feeds.yaml`.
- Components, packages and the build workspace: [Site Projects](/advanced/site-projects)
- Use the CLI build for a production export. Run `npm test` after building this site, since the export smoke tests read `dist/`.
