---
title: Publishing and versions
moved_from: /features/publishing/
description: Draft and publish pages, build the Feed and subscriptions, and record releases
categories:
  - features
tags:
  - publishing
  - rss
  - versions
related:
  - title: Frontmatter
    url: /configure/frontmatter
  - title: Feed Selection
    url: /advanced/specifications/pipeline/dir-feed
  - title: Configuration
    url: /configure/configuration
status: stable
reading_cards: [subscriptions, feed-cards, versions-and-releases]
---

# Publishing and versions

A page's own frontmatter decides whether it is published and whether it can appear
in the feed. Site config decides which folders feed the Feed and where subscriptions
live. Releases of MndSite itself are recorded in the changelog.

## Draft and publish [#draft-and-publish]

| Step | Edit | Result |
|---|---|---|
| Start a page | Create the file where it will live, with `status: draft` | Not built |
| Publish | Remove `status: draft`, or set `stable` / `preview` | Page, navigation, search, and feed (if dated) |
| Date it | Set `date: YYYY-MM-DD` when publishing | Enters the Feed, RSS, and JSON Feed |
| Unpublish | Set `status: draft` again | Removed on the next build |
| Republish | Remove `status: draft` | Same URL and the same feed ID |

The file never moves, so the URL and feed item ID never change.
[Status values](/configure/frontmatter#status)

## Posts [#feed]

```yaml
posts:
  path: /updates/            # the posts page
  include: [updates/]        # folders or files, relative to content
rss:
  site_url: https://example.org/my-site/
```

- A page joins the feed when it is published, has a valid `date`, and sits under `posts.include`.
- Items are newest first; equal dates sort by URL.
- `posts.include: [./]` selects the whole site, and `[]` selects nothing. Without a `posts` block, every dated page is selected.
- An authored page at `posts.path` introduces the cards. Otherwise MndSite generates the page.
- The site root (`/`) and the Feed page itself are never feed items.
- To open the Feed from `/`, set `landing_page` to the same path.
- A page you do not write is titled Recent Posts. Click a post to read its opening in the list. The sidebar holds **Filters** (one kind of post), **Tags** and **Subscribe**. On a small screen the **Filter** button opens them. Tabs, filters and order are shareable URLs.
- In a network the page has tabs: **Posts** (this site's own), **Git activity** (the last 12 weeks of commits) and, with `posts.network: true`, **Feed**. The Feed holds every site's posts and is titled Feed. Git activity then covers every site too.

## Subscriptions [#subscriptions]

Setting `rss.site_url` (the full public URL, including any subpath) writes:

| File | Contents |
|---|---|
| `rss.xml` | RSS 2.0 items with summaries and permanent links |
| `feed.json` | JSON Feed 1.1 with post bodies, tags, the first cited source, and audio or video attachments |
| `feeds.opml` | Recommended feeds from an adjacent `feeds.yaml`, linked from both feeds |

Pages include autodiscovery links. Without `posts.path`, the navbar feed icon links
straight to RSS.

```yaml
# feeds.yaml, beside mndsite.yaml
feeds:
  - name: Friend's notes
    url: https://friend.example/feed.xml
```

## Feed cards [#feed-cards]

Cards show the title, date, description (or the first paragraph), and label chips.
These optional frontmatter keys add more:

```yaml
site: Field Notes                 # source label on the card
cover:
  url: ../_assets/cover.jpg
  alt: Trail map
sources:
  - url: https://example.com/talk  # first source sets the media type and external link
    title: The talk
    audio_url: https://cdn.example.com/talk.mp3
```

In the body, give a YouTube, Vimeo, or direct media link the title `"embed"` to
show a player when the card expands.

## Versions and releases [#versions-and-releases]

MndSite does not track versions per page. Versions belong to releases:

| What | Where |
|---|---|
| Release number | `package.json` `version`; a `vX.Y.Z` Git tag publishes the container image |
| Config contract | The release's `MAJOR.MINOR` identifies the `mndsite.yaml` settings it accepts |
| What changed | `CHANGELOG.md`: an **Unreleased** section, then one section per release with migration notes |
| When a setting appeared | An inline note in the docs, such as the `<Since v="0.3" />` component |
| Docs for older releases | Keep them as ordinary folders, such as `docs/v0.2/`, if you need them online |

Rules:

- **Retired keys are ignored.** The loader does not raise migration errors; check the changelog when upgrading.
- **Record every user-visible change** under **Unreleased** in `CHANGELOG.md`. Move it under a version heading when tagging the release.
- **Mark new settings** with a `Since` note where they are documented. The component lives in this repository's `site/components/` and shows how custom components work. [Components](/customize/components#consumer-components)
