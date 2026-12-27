/**
 * The deck: one card in focus at a time, its scene on the stage, and one tile of that scene picked,
 * told in the panel (the focus itself, while none is). A card with nothing to tell starts with its
 * first page picked. A card with parts is shown as its own scene; one without is lit in the scene
 * of the card holding it. mndmap's `table` draws the scenes and zooms between them; the pick is its
 * marked card.
 *
 * | Move | Does |
 * |---|---|
 * | ← ↑ ↓ → | pick the next tile that way |
 * | Enter, a click on a tile or chip, a card named in the panel | open that card |
 * | Enter on a tile with no parts (or none picked), a double click on one | read its page, at its heading |
 * | Esc, Backspace, a click on the ground | drop the pick, where the card in focus tells something itself; else out a scene, to where it was opened from by a click, else to the one holding it, with what was left picked |
 * | Esc held, Home | all the way out |
 * | Space, Shift+Space, the panel's → and ← | the next card in reading order, the one before |
 */
import { table } from 'mndmap'
import 'mndmap/style.css'
import { bare, beside, kind, stage as markup, tree } from './blocks'
import { key, key_rows, panel, reading, turn } from './panel'


export function mount(host, data, { start, picked, signal, focused, label, list } = {}) {
  /** Run the deck in `host`, which it fills. It opens at `start` (else the url's hash, else the
   *  root) with `picked` picked; tells `focused` of each card it focuses; shows a page's label as
   *  `label` gives it; leads to the pages' listing at `list`; and stops listening when `signal` is aborted. */
  host.innerHTML = markup(list)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const viewport = host.querySelector('.cards-viewport')
  const cards = table(viewport.querySelector('.mm-cards'), tree(data), reduce)

  // With a colormap, the Key at the end of the hint row, saying what the colours mean
  const rows = key_rows(data)
  if (rows.length) viewport.insertAdjacentHTML('beforeend', key(rows))
  const side = host.querySelector('.cards-panel')
  const status = host.querySelector('.cards-status')

  let focus = data.root
  let pick = null

  // The card each was opened from by a click on the stage, for the focus and what holds it: where
  // going back out returns to. Each holds the card opened, so going out always ends at the root
  const opened = new Map()


  // The card an address names: itself, or for an old part's (`#heading.item`), its heading's
  const known = id => {
    let at = id
    while (!data.cards[at] && /\.[^.#/]+$/.test(at)) at = at.replace(/\.[^.#/]+$/, '')
    return data.cards[at] ? at : undefined
  }

  // The card whose scene shows `id`: itself, or what holds it when it has no parts
  const staged = id => data.cards[id].kids.length ? id : data.cards[id].parent ?? id

  // `id` and every card holding it, from it up
  const line = id => {
    const out = []
    for (let c = id; c; c = data.cards[c].parent) out.push(c)
    return out
  }

  // Mark the tile picked; the card in focus, its scene ringed, while none is
  const mark = () => cards.light(new Map([[pick ?? focus, { className: 'mm-marked', now: false }]]))

  // The scene shown, once a zoom has landed
  const scene = () => viewport.querySelector(`.mm-scene[data-scene="${CSS.escape(staged(focus))}"]`)

  // The card drawn in the scene `to` that shows `id`: what holds it, just under `to`
  const tiled = (to, id) => line(id).find(c => data.cards[c].parent === to) ?? null

  // The tile picked as a scene opens: its first page, when it has nothing to tell itself
  const first_pick = id => {
    if (!bare(data, id)) return null
    const first = c => kind(c) === 'page' && !bare(data, c) ? c : data.cards[c].kids.map(first).find(Boolean)
    return data.cards[id].kids.map(first).find(Boolean) ?? null
  }

  // The card the panel tells
  const told = () => pick ?? focus

  // Tell a card, turned to from `before`, the way the reader moved; a screen reader hears its name
  const tell = (before, still = reduce) => {
    turn(side, panel(data, told(), label), data.order.indexOf(told()) >= data.order.indexOf(before), still)
    status.textContent = data.cards[told()].title
  }

  // Pick a tile of the scene shown
  const choose = id => {
    const before = told()
    pick = id
    mark()
    if (told() !== before) tell(before)
  }

  // Move the focus to a card, zooming to its scene; `by` says how (start, click, enter, jump, out)
  const show = (asked, by = 'jump') => {
    const first = by === 'start'
    const id = known(asked)
    if (!id) return
    const to = staged(id)
    if (id === focus && !first) { choose(to === id ? first_pick(id) : id); return }
    const [before, was] = [focus, told()]
    const holders = line(id)
    for (const c of opened.keys()) if (!holders.includes(c)) opened.delete(c)
    if (by === 'click' && holders.slice(1).includes(before)) opened.set(id, before)
    else if (by !== 'out') opened.delete(id)
    focus = id

    // A card without parts is picked where it is drawn; going out, what was left is
    pick = to !== id ? id : by === 'out' ? tiled(to, was)
      : first && picked && data.cards[picked] ? tiled(to, picked) : first_pick(id)
    mark()
    tell(was, reduce || first)
    if (location.hash.slice(1) !== id) history.replaceState(history.state, '', `#${id}`)
    focused?.(id)
    cards.show(to)
  }

  // A link to a page (or a section of one) that is a card moves the focus there
  const pages = new Map(Object.entries(data.hrefs).map(([url, h]) => [new URL(h, location.href).pathname, url]))
  const carded = a => {
    const to = new URL(a.getAttribute('href'), location.href)
    const url = to.origin === location.origin ? pages.get(to.pathname) : undefined
    const id = url !== undefined && to.hash ? `${url}#${decodeURIComponent(to.hash.slice(1))}` : url
    return id !== undefined && data.cards[id] ? id : url
  }

  // Moving: tiles and named cards focus; the ground goes up; links to cards focus them
  const named = e => e.target.closest('[data-card]')
  host.addEventListener('click', e => {
    // A label leads out of the deck, though it is drawn in a card's entry; the Key opens itself
    if (e.target.closest('a.cards-label, .cards-key, .view-switch')) return
    const at = named(e)
    if (at?.dataset.card) {
      e.preventDefault()
      show(at.dataset.card, viewport.contains(at) ? 'click' : 'jump')
      return
    }
    const a = e.target.closest('a[href]')
    const to = a && !a.dataset.read ? carded(a) : undefined
    if (to !== undefined && data.cards[to]) { e.preventDefault(); show(to); return }
    if (viewport.contains(e.target) && !e.target.closest('a')) up()
  }, { signal })
  const step = by => show(beside(data, told(), by) ?? told())

  // Back a step: the pick dropped, telling the card in focus, when it has something to tell (or a
  // card without parts in focus, its scene's card told); else out a scene, past whatever is drawn
  // in the one shown
  const up = () => {
    if (pick && pick !== focus && !bare(data, focus)) { choose(null); return }
    if (staged(focus) !== focus && !bare(data, staged(focus))) { show(staged(focus)); return }
    const from = staged(focus)
    let to = focus
    while (to && staged(to) === from) to = opened.get(to) ?? data.cards[to].parent
    if (to) show(to, 'out')
  }
  const top = () => { if (staged(focus) !== data.root) show(data.root, 'out') }

  // Pick the nearest tile one way; the first, when none is picked
  const move = way => {
    const el = scene()
    const next = el && nearest(el, pick, way)
    if (next) choose(next)
  }

  // Enter: open the tile picked, or read it when it has no parts (the card in focus, none picked)
  const open = () => {
    if (pick && pick !== focus && data.cards[pick].kids.length) show(pick, 'enter')
    else read(told())
  }

  // Read a card's page, at its heading: its panel link, clicked in the panel so the host takes it
  // as it would the link (the panel may not show it yet)
  const read = id => {
    const link = document.createRange().createContextualFragment(reading(data, id)).firstElementChild
    if (!link) return
    link.hidden = true
    side.append(link)
    link.click()
    link.remove()
  }

  // A tile or chip with no parts, double clicked, is read
  host.addEventListener('dblclick', e => {
    const id = named(e)?.dataset.card
    if (id && viewport.contains(e.target) && !data.cards[id].kids.length) read(id)
  }, { signal })

  document.addEventListener('keydown', e => {
    const at = e.target
    if (e.altKey || e.ctrlKey || e.metaKey || at.closest('input, textarea, select, [contenteditable]')) return
    // A button or link with the keyboard's focus keeps the keys that press it
    if ((e.key === 'Enter' || e.key === ' ') && at.closest('a, button, summary')) return
    const keys = {
      ArrowLeft: () => move('left'), ArrowRight: () => move('right'), ArrowUp: () => move('up'), ArrowDown: () => move('down'),
      Enter: () => { if (!e.repeat) open() }, ' ': () => step(e.shiftKey ? -1 : 1),
      Escape: e.repeat ? top : up, Backspace: up, Home: top,
    }
    if (keys[e.key]) { e.preventDefault(); keys[e.key]() }
  }, { signal })
  addEventListener('hashchange', () => show(decodeURIComponent(location.hash.slice(1)) || data.root), { signal })

  signal?.addEventListener('abort', () => cards.close())

  // A swipe across the stage or the panel steps, as a feed is read on a phone
  let touch = null
  host.addEventListener('pointerdown', e => { touch = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY } }, { signal })
  host.addEventListener('pointerup', e => {
    const dx = touch ? e.clientX - touch.x : 0
    if (touch && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - touch.y) * 1.5) step(dx < 0 ? 1 : -1)
    touch = null
  }, { signal })

  // Arrival: the first scene rises in, the keys its own
  viewport.tabIndex = -1
  viewport.focus({ preventScroll: true })
  const hash = decodeURIComponent(location.hash.slice(1))
  show([start, hash].map(id => id && known(id)).find(id => id) ?? data.root, 'start')
}


function nearest(el, id, way) {
  /** The tile of a scene nearest the one showing `id`, one way (`left`, `right`, `up`, `down`): by
   *  the gap to it, how far it is off to the side (dearer), and how far their middles are apart.
   *  The scene's first, from none. */
  const cells = [...el.querySelectorAll('.mm-cell')]
  const here = cells.find(c => c.dataset.card === id)
  if (!here) return cells[0]?.dataset.card

  // Each tile's span along the way moved and across it, from the window's own corner
  const flat = way === 'left' || way === 'right'
  const spans = c => {
    const { left, right, top, bottom } = c.getBoundingClientRect()
    return flat ? [[left, right], [top, bottom]] : [[top, bottom], [left, right]]
  }
  const [[from, to], [near, far]] = spans(here)
  const ahead = way === 'right' || way === 'down'
  const ranked = cells.filter(c => c !== here).map(c => {
    const [[a, b], [c0, c1]] = spans(c)
    const gap = ahead ? a - to : from - b
    return { c, gap, cost: gap + 2 * Math.max(0, c0 - far, near - c1) + .3 * Math.abs(c0 + c1 - near - far) / 2 }
  }).filter(({ gap }) => gap > -2).sort((p, q) => p.cost - q.cost)
  return ranked[0]?.c.dataset.card
}
