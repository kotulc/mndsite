---
title: Site Configuration
moved_from: /specifications/site-configuration/
categories:
  - spec
status: stable
---

# Site Configuration

This specification documents how the renderer resolves site settings, including
which values come from YAML and which the CLI can override.

Author site settings in `mndsite.yaml`. Supply a prepared Markdown or MDX tree
through `content`, or override it with the CLI. Upstream tools can supply a
compatible YAML file and `nav_order`. [Configuration reference](/configure/configuration#settings)

## Requirements

1. A title-only YAML resolves to the documented defaults, with `./docs` input and `./dist` output.
2. Relative YAML paths resolve beside the config file. Relative CLI overrides resolve from the working directory.
3. Ingest consumes the resolved config. The entry points generate `site.config.js` for the renderer after successful ingest.
4. The sidebar respects the declared `nav_order`. Generated URLs respect the production `BASE_PATH`.
5. Feed permalinks use the absolute `rss.site_url`.
6. Unknown and retired keys are ignored. `CHANGELOG.md` records renamed and removed settings.

## Test Cases

- `tests/build/config.test.js` covers defaults, validation, path resolution, and generated config.
- `tests/build/ingest.test.js` covers sidebar order and generated routes.
- `tests/build/rss.test.js` covers feed selection and public URLs.
