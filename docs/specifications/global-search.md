---
title: Global Search
description: The service contract behind search.global, which searches other sites from a site's search bar
categories:
  - spec
status: preview
---

# Global Search

`search.global: <url>` in `mndsite.yaml` names a search service, MndSite's own by default. Readers
can then search other sites from the same search bar; with `none`, search stays local. Any service that answers
the request below can be the one named. The site calls it from the reader's browser.

## Request [#request]

`GET <url>?q=<text>&limit=<n>`

| Parameter | Value |
|---|---|
| `q` | The reader's text, trimmed and URL-encoded. Never empty from the client; an empty `q` answers no results |
| `limit` | The most results wanted; the client asks for 20. The service may cap it |

The request carries no cookies or credentials and no custom headers, so it needs no CORS preflight.

## Response [#response]

`200` with `application/json`:

```json
{
  "version": 1,
  "results": [
    {
      "url": "https://example.org/notes/first-post/",
      "title": "First Post",
      "site": { "title": "Example Notes", "url": "https://example.org/notes/" },
      "summary": "The match in context, as one or two plain sentences",
      "date": "2026-12-01",
      "tags": ["notes"]
    }
  ]
}
```

| Field | Required | Value |
|---|---|---|
| `version` | yes | `1` |
| `results` | yes | Best first; the client keeps the order |
| `url` | yes | Absolute; a section's carries its `#anchor` |
| `title` | yes | Plain text |
| `site.title`, `site.url` | yes | The site the result is from; `site.url` absolute |
| `summary` | no | Plain text |
| `date` | no | `YYYY-MM-DD` |
| `tags` | no | List of plain text |

- All text is plain, not HTML. The client escapes it and highlights the reader's words itself.
- Fields not listed are ignored, so later versions can add them.
- The service answers GET with `Access-Control-Allow-Origin: *`.

## Client behavior [#client]

1. Search is local by default. The mode the reader picks is remembered in the browser.
2. In global mode, local results show at once while the service answers. The answer replaces
   them while the reader's text is unchanged, however late it comes.
3. Any other `version`, a non-`200`, invalid JSON, or no answer within 3 seconds leaves the
   local results, with a quiet note. Local search always works.
4. Results from the current site are marked as this site's.
5. In global mode, what the reader types is sent to the service; the toggle says so.

## Test Cases

- Checked in a browser against a service answering this contract: local by default with the offer;
  the offer turns it on and explains it; the mode survives a reload; off returns local results; a
  failing service and one slower than 3 seconds leave local results with a note; a late answer
  replaces them. Automated tests follow once the design settles.
