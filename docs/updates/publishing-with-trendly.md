---
title: Publishing with Trendly
date: 2026-11-22
description: Preview a post in Trendly, publish it from Git, and subscribe to the resulting site feed.
tags: [publishing, rss]
---

# Publishing with Trendly

Use Trendly to preview posts and decide which drafts to publish. MndSite builds
the public site and subscription feeds from those saved choices. This walkthrough
takes you from the repository preview to subscribing to the deployed feed.

Open the content repository in Trendly and work on the Markdown in your editor
or agent workspace. Give the post a valid publication date, then check its card
in **Site feed**. Save the publication choices and commit the content and config
to the branch your publishing workflow builds.

MndSite selects posts using `feed.include` and skips `drafts`. The build can
render a public Feed page at `feed.path` and export `rss.xml` and `feed.json`
when `rss.site_url` is set. From the deployed site, copy **Subscribe via RSS** or
the `feed.json` URL into Trendly's **Subscriptions**.

With the Trendly service and a signed-in account, opening a repository can add
its site feed to the Trendly index. The repository's `feeds.yaml` stores
recommended external feeds. MndSite exports them as a `feeds.opml` blogroll
when subscription publishing is enabled.

See [Updates and subscriptions](/configuration#updates-and-subscriptions) for the
publication settings and required public URL.
