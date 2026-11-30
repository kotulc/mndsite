---
title: Publishing with Trendly
date: 2026-11-22
description: Preview a post in Trendly, publish it from Git, and subscribe to the resulting site feed.
tags: [publishing, rss]
---

# Publishing with Trendly

Open the site repository in Trendly and edit a Markdown post in your editor or agent workspace. Give the post a date and a description, then check its card in **Site feed**. Save your publication choices and commit the content and configuration to the branch your publishing workflow builds.

During the build, mndsite uses the same configuration to generate the public post, its entry on the Feed page, its RSS item, and its JSON Feed item. To follow future updates, open Feed using the RSS icon in the navbar and copy the **Subscribe via RSS** link into **Subscriptions** in Trendly or another feed reader.

When you open the repository in Trendly while signed in, Trendly publishes the site's `feed.json` to its index so other readers can search and subscribe to it. The subscriptions in your `feeds.yaml` become the site's recommended feeds through the `feeds.opml` blogroll.

See [Configuration](/configuration) for the feed selection, deployed URL, and draft settings.
