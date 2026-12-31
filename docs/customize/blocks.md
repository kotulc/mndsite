---
title: Pictures, video and forms
description: Captions, rows of pictures, videos, before-and-after pictures, a banner and a contact form
categories:
  - features
tags:
  - markdown
related:
  - title: Presentations
    url: /customize/presentations
  - title: Bring an existing site
    url: /get-started/existing-site
---

# Pictures, video and forms

All of these are written in a plain `.md` page. None needs a component or an import.

## Pictures [#pictures]

| Write | Shows |
|---|---|
| `![A wheel](images/wheel.jpg)` | The picture, published from the folder beside the page |
| `![A wheel](images/wheel.jpg "Thirty-two spokes")` | The same with a caption, when it is on a line of its own |
| Two or more in one paragraph, with captions or without | A row of pictures of one size |

## Video [#video]

The address of a YouTube or Vimeo video on a line of its own becomes that video. A `video` block does the same, with
more to say:

````md
```video
url: https://www.youtube.com/watch?v=R8i-ZYlUobw
title: A network as it learns
image: images/first-frame.jpg
```
````

- Only a picture is loaded at first. The player is asked for when a reader presses it.
- `image` is that picture. YouTube has one of its own; without `image` it is loaded from there. Vimeo shows a plain box.
- `url` can also be a file of the site, such as `/assets/ride.mp4`.

## Before and after [#compare]

A `compare` block lays an older picture over a newer one. Drag, or use the arrow keys, to wipe it away.

````md
```compare
before: images/home-2020.jpg
after: images/home-now.jpg
names: [2020, Today]
title: The front page
```
````

Take both at the same size. A list of these shows several. On a slide, a
[figure](https://kotulc.github.io/mndmap/configure/plots/) does the same with `before`.

## A form [#form]

A static site has nowhere of its own to send a form, so a `form` block takes one of two:

| Key | Sends |
|---|---|
| `to` | An email: the reader's own mail program opens with the message written |
| `action` | To a form service, at the `https` address it gives you |

````md
```form
to: hello@example.org
button: Write to us
fields:
  - { name: Name, required: true }
  - { name: Email, type: email, required: true }
  - Subject
  - { name: Message, type: long }
```
````

Without `fields` it asks for a name, an email address and a message. A field's `type` is `text`, `email`, `tel`, `url`,
`number`, `date` or `long`.

## A banner [#banner]

A picture across the window, over the page. It is in the page's frontmatter:

```yaml
banner:
  image: images/wheel.jpg
  alt: A wheel on a stand
  lines: [Strong., Light.]
  note: "[Pick two]"
```

`banner: images/wheel.jpg` is the picture alone.
