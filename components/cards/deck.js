/**
 * The deck: one card in focus at a time, its scene on the stage (`scene.js`), and one tile of that
 * scene picked, told in the panel (the focus itself, while none is). A card with nothing to tell
 * starts with its first page picked. A card with parts is shown as its own scene; one without is
 * lit in the scene of the card holding it. Moving between scenes is always one zoom (`camera.js`):
 * in to a card where it is drawn, out to where it is drawn, or out to what holds both and in again.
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
import { bare, beside, kind, stage as markup } from './blocks'
import { zoom } from './camera'
import { panel, reading, turn } from './panel'
import { nearest, scene, spot } from './scene'


// How long a zoom takes, each of the two when going out and in again, and the first scene's rise
const ZOOM = 880
const HOP = 640
const RISE = 420

// The room kept round a scene (over it, the stage's own padding)
const EDGE = 16
const FOOT = 30


export function mount(host, data, { start, picked, signal, focused, label } = {}) {
  /** Run the deck in `host`, which it fills. It opens at `start` (else the url's hash, else the
   *  root) with `picked` picked; tells `focused` of each card it focuses; shows a page's label as
   *  `label` gives it; and stops listening when `signal` is aborted. */
  host.innerHTML = markup()
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const viewport = host.querySelector('.cards-viewport')
  const world = viewport.querySelector('.cards-world')
  const side = host.querySelector('.cards-panel')
  const status = host.querySelector('.cards-status')

  // The site's folders (and its root): cards that hold pages, not sections
  const folders = new Set(Object.values(data.cards)
    .filter(c => kind(c.id) === 'page' && c.kids.some(k => kind(k) === 'page')).map(c => c.id))

  let focus = data.root
  let pick = null
  let shown = null
  let flight = 0

  // The card each was opened from by a click on the stage, for the focus and what holds it: where
  // going back out returns to. Each holds the card opened, so going out always ends at the root
  const opened = new Map()

  // Scenes already built for this window's size, so going back out builds nothing
  const built = new Map()


  // Where a scene is drawn: the stage, less the room round it and the hint's under it
  const stage = () => {
    const y = parseFloat(getComputedStyle(viewport).paddingTop)
    return { x: EDGE, y, w: viewport.clientWidth - EDGE * 2, h: viewport.clientHeight - y - FOOT }
  }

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

  // Light the tile picked in a scene; the scene itself, while none is
  const mark = el => {
    el.classList.toggle('cards-focus', !pick && el.dataset.scene === focus)
    for (const c of el.querySelectorAll('.cards-cell')) c.classList.toggle('cards-focus', c.dataset.card === pick)
  }

  // `id`'s scene, built for this window's size; not shown yet
  const make = id => {
    const el = built.get(id) ?? scene(world, data, id, folders, stage())
    if (!built.has(id)) el.remove()
    built.set(id, el)
    return el
  }

  // The tile of a scene that shows `id`, or what holds it; a box shows by its first tile
  const tiled = (el, id) => {
    for (const c of line(id)) {
      const hit = el.querySelector(`:is(.cards-cell,.cards-group)[data-card="${CSS.escape(c)}"]`)
      const cell = hit?.classList.contains('cards-group') ? hit.querySelector('.cards-cell') : hit
      if (cell) return cell.dataset.card
    }
    return null
  }

  // The tile picked as a scene opens: its first page, when it has nothing to tell itself
  const first_pick = id => {
    const cells = [...make(id).querySelectorAll('.cards-cell')].map(c => c.dataset.card)
    return bare(data, id) ? cells.find(c => kind(c) === 'page') ?? null : null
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
    if (shown) mark(shown.el)
    if (told() !== before) tell(before)
  }

  // Show `id`'s scene in place of the one shown, zooming in `ms`
  const go = async (id, ms) => {
    const last = shown
    const el = make(id)
    world.append(el)
    shown = { id, el }
    mark(el)
    if (last && ms) {
      const out = line(last.id).includes(id)
      const [outer, inner] = out ? [shown, last] : [last, shown]
      world.append(inner.el)
      const where = spot(outer.el, data, inner.id)
      if (where) await zoom(outer.el, inner.el, where, stage(), ms, out)
    }
    last?.el.remove()
  }

  // Move the focus to a card, zooming to its scene; `by` says how (start, click, enter, jump, out).
  // A move made mid-zoom lands that zoom first
  const show = async (asked, by = 'jump') => {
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
    const ticket = ++flight

    // A card without parts is picked where it is drawn; going out, what was left is
    land()
    const el = make(to)
    pick = to !== id ? id : by === 'out' ? tiled(el, was)
      : first && picked && data.cards[picked] ? tiled(el, picked) : first_pick(id)
    tell(was, reduce || first)
    if (location.hash.slice(1) !== id) history.replaceState(history.state, '', `#${id}`)
    focused?.(id)

    if (shown?.id === to) { mark(shown.el); return }
    if (first || reduce || !shown) { await go(to, 0); return }
    const [ups, downs] = [line(shown.id), line(to)]
    const over = downs.find(c => ups.includes(c))
    const stops = over === shown.id || over === to ? [to] : [over, to]
    for (const stop of stops) {
      if (ticket !== flight) return
      await go(stop, stops.length > 1 ? HOP : ZOOM)
    }
  }

  // Show the scene in focus at once, landing any zoom on its way there
  const arrive = () => {
    flight++
    land()
    if (shown?.id !== staged(focus)) go(staged(focus), 0)
  }

  // Land a zoom in flight: only the scene shown stays
  const land = () => {
    for (const a of world.getAnimations({ subtree: true })) a.cancel()
    world.querySelectorAll('.cards-ghost').forEach(g => g.remove())
    for (const el of [...world.children]) if (el !== shown?.el) el.remove()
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
    // A label leads out of the deck, though it is drawn in a card's entry
    if (e.target.closest('a.cards-label')) return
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
    if (pick && pick !== focus && !bare(data, focus)) { arrive(); choose(null); return }
    if (staged(focus) !== focus && !bare(data, staged(focus))) { show(staged(focus)); return }
    const from = staged(focus)
    let to = focus
    while (to && staged(to) === from) to = opened.get(to) ?? data.cards[to].parent
    if (to) show(to, 'out')
  }
  const top = () => { if (staged(focus) !== data.root) show(data.root, 'out') }

  // Pick the nearest tile one way; the first, when none is picked
  const move = way => {
    arrive()
    const next = nearest(shown.el, pick, way)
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

  // A window resized lays the scene anew, unless the deck is no longer shown
  const resized = new ResizeObserver(() => {
    if (!shown || !viewport.clientWidth || !viewport.clientHeight) return
    flight++
    const was = shown
    built.clear()
    shown = null
    land()
    was.el.remove()
    const el = make(staged(focus))
    choose(pick && tiled(el, pick))
    go(staged(focus), 0)
  })
  resized.observe(viewport)
  signal?.addEventListener('abort', () => resized.disconnect())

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
  if (!reduce) {
    world.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
      { duration: RISE, easing: 'cubic-bezier(.2,.8,.2,1)' })
  }
}
