---
title: Feed Selection
moved_from: /specifications/pipeline/dir-feed/
categories:
  - spec
status: stable
---

# Feed selection

Use **Feed** to share a selected set of dated posts. This specification explains
which posts qualify, how drafts are excluded, and how the same selection drives
the public listing, RSS, and JSON Feed. Use **Pages** to search and browse across
the site. [Pages and search](/configure/configuration#pages-and-search)

## Selection

- Set `feed.path` for the public Feed route. An authored page there can introduce the cards.
- Set `feed.include` to content-relative Markdown or MDX files or directories. A directory selects its descendants. Use `./` for the whole tree or `[]` for no entries.
- Entries need a valid calendar date from the configured date field. Drafts (`status: draft`), the site root, and the Feed route itself are excluded.
- Items are generated newest first, with equal dates ordered by route. Public posts keep their original URLs. Sidebar order follows `nav_order` and the tree.

The Feed page links each card to its post and shows the frontmatter description
or an excerpt. Readers can filter by tag or available media types (`media`),
and change the date order. With `feed.network`, `media=update` keeps to new and changed pages on other sites, and
`media=post` leaves them out. Query filters are shareable.

## Subscription files

Set `rss.site_url` to the absolute deployed site URL, including any deployment
subpath. MndSite writes `rss.xml` and `feed.json` and adds autodiscovery. Both
outputs share the Feed selection and use permanent post URLs as IDs. Without
`feed.path`, the selection can still publish subscriptions.

JSON Feed adds the post body, tags, an eligible cited source, and supported
audio or video attachments. With valid entries in an adjacent `feeds.yaml`,
the build also writes `feeds.opml` and links it from both subscription files.
[Publishing](/configure/publishing#subscriptions)

## Test Cases

`tests/build/rss.test.js` covers inclusion, draft filtering, feed path behavior,
stable URLs, JSON Feed and OPML contents, and cleanup when subscriptions are disabled.
