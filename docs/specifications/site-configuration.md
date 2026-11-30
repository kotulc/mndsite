---
title: Site Configuration
categories:
  - spec
version: 0.3
status: stable
---

# Site Configuration

All site-level settings are authored in `mndsite.yaml`. In a mndmap workflow, mndmap emits this file at the destination root with precedence: mndmap template → workspace-root YAML → mndsite defaults.

The CLI loads and resolves the YAML once, passes that configuration to ingest,
and generates `site.config.js` for Next.js and Nextra. Ingest and watch use the
same YAML resolver. See the [Configuration reference](/configuration#fields)
for the supported fields and defaults.

### Removed fields

| Field | Status |
|-------|--------|
| `meta` | Ignored. Supply tags in frontmatter or through mndmap. |
| `flatten` | Ignored. Arrange directories in the content tree or through mndmap. |
| `toc`, `reading_time` | Ignored. Use `display.toc` and `display.header`. |
| `theme_toggle` | Ignored. Use `display.navbar`. |
| `limits` | Ignored. Content renders as supplied. |
| `display.title_row`, `display.info`, `display.contents` | Rejected — use `display.toc` for the right sidebar |

Site sub-path deployment uses the `BASE_PATH` environment variable at build time
(handled by Next.js `basePath`), not a YAML field.

## Requirements

1. REQ-1: Generated URLs resolve correctly under a `BASE_PATH` sub-path (via Next.js router basePath)
2. REQ-2: When `repo_url` is empty, the GitHub icon is hidden from the navbar
3. REQ-3: The theme toggle appears in the navbar when `display.navbar` lists `theme`; Nextra's built-in sidebar toggle is never shown
4. REQ-4: `nav_order[dir]` slug array pins listed slugs first; remaining pages sort alphabetically by slug
5. REQ-5: Retired top-level fields such as `meta` and `flatten` are ignored by the renderer

## Test Cases

REQ-4 is covered by `tests/build/ingest.test.js` (sort_entries suite).

REQ-2, REQ-3 are verified manually:

- Set `repo_url: ''` → GitHub icon absent from navbar
- Remove `theme` from `display.navbar` → no theme toggle anywhere
