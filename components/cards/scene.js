/**
 * A scene: one card open, filling the stage. Its parts are tiles, each filled with what it says and
 * chips naming its own parts; a folder is a box of tiles. Everything is set in the scene at the size
 * it is read, so nothing is added, dropped or moved while the camera zooms.
 */
import { described, esc, tally, tint } from './blocks'
import { tile } from './tiles'


// The room a scene keeps inside its edge, and its title's room above its tiles
const PAD = 12
const HEAD = 46
const FACED = 68

// The sizes a tile's name (and all in it, in step) is tried at, largest first: those everything is
// shown at, and those it may shrink to
const LARGE = [24, 22, 20, 18, 16.5, 15]
const PLAIN = 18
const SIZES = [15, 14, 13, 12, 11, 10]

// A line of a tile's text, and the room its name should leave below it
const LINE = 20
const BELOW = 36

// An excerpt's share of the room under a name, and the most lines of it shown
const SHARE = .4
const LINES = 40


export function scene(host, deck, id, folders, box) {
  /** `id`'s scene in `box`, added to `host` and fitted. */
  const card = deck.cards[id]
  const top = card.face ? FACED : HEAD
  const boxes = tile(deck, id, new Set(card.kids.filter(k => folders.has(k))),
    box.w - PAD * 2 - 2, box.h - top - PAD - 2)
  const el = document.createElement('section')
  el.className = `cards-scene cards-h${tint(card.hue)}`
  el.dataset.scene = id
  Object.assign(el.style, at(box))
  el.innerHTML = `<div class="cards-scene-body" style="width:${box.w - 2}px;height:${box.h - 2}px">`
    + card.kids.map(k => part(deck, k, boxes, { x: -PAD, y: -top })).join('')
    + `</div><header class="cards-scene-head" style="width:${box.w - 2}px">${head(deck, id)}`
    + (card.face ? `<div class="cards-face">${card.face}</div>` : '') + '</header>'
  host.append(el)
  fit([...el.querySelectorAll('.cards-cell')])
  return el
}


export function spot(el, deck, id) {
  /** Where `id`, or the nearest card holding it, is drawn in a scene, from the scene's corner: its
   *  tile, box or chip, never a link naming it in some tile's text, nor a chip that did not fit. */
  for (let c = id; c; c = deck.cards[c].parent) {
    const hit = [...el.querySelectorAll(`:is(.cards-group,.cards-cell,.cards-chips li)[data-card="${CSS.escape(c)}"]`)]
      .find(e => e.offsetWidth)
    if (!hit) continue
    const box = { x: 1, y: 1, w: hit.offsetWidth, h: hit.offsetHeight }
    for (let n = hit; n && !n.classList.contains('cards-scene-body'); n = n.offsetParent) {
      box.x += n.offsetLeft + (n === hit ? 0 : n.clientLeft)
      box.y += n.offsetTop + (n === hit ? 0 : n.clientTop)
    }
    return { el: hit, box }
  }
  return null
}


export function nearest(el, id, way) {
  /** The tile of a scene nearest the one showing `id`, one way (`left`, `right`, `up`, `down`): by
   *  the gap to it, how far it is off to the side (dearer), and how far their middles are apart.
   *  The scene's first, from none. */
  const cells = [...el.querySelectorAll('.cards-cell')]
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


export function at(b) {
  /** A box as an element's place and size. */
  return { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` }
}


function part(deck, id, boxes, from) {
  /** A part as a tile, or as a box of its own parts' tiles when they were laid; placed from
   *  `from`, its holder's corner. */
  const card = deck.cards[id]
  const b = boxes.get(id)
  const style = `left:${b.x - from.x}px;top:${b.y - from.y}px;width:${b.w}px;height:${b.h}px`
  const open = card.kids.length > 0 && boxes.has(card.kids[0])
  if (open) {
    // A box's parts are placed inside its border
    const inner = { x: b.x + 1, y: b.y + 2 }
    return `<div class="cards-group cards-h${tint(card.hue)}" data-card="${id}" style="${style}">${head(deck, id)}`
      + card.kids.map(k => part(deck, k, boxes, inner)).join('') + '</div>'
  }
  // What it says: its description, when it has one, its meaning and its detail, as written
  const said = (described(deck, id) ? `<p>${card.face}</p>` : '') + card.summary + card.body
  const chips = card.kids.map(k => `<li data-card="${k}">${esc(deck.cards[k].title)}`
    + `${deck.cards[k].face ? `<span class="cards-sub">${deck.cards[k].face}</span>` : ''}</li>`).join('')
  return `<div class="cards-cell cards-h${tint(card.hue)}" data-card="${id}" style="${style}">${head(deck, id, false)}`
    + `<div class="cards-said cards-md">${said}</div>${chips ? `<ul class="cards-chips">${chips}</ul>` : ''}</div>`
}


function head(deck, id, told = true) {
  /** A card's name and, unless its chips tell (a tile's), how much it holds. */
  const card = deck.cards[id]
  return `<div class="cards-name"><span class="cards-title">${broken(card.title)}</span>`
    + (told && card.kids.length ? `<span class="cards-count">${tally(deck, id)}</span>` : '') + '</div>'
}


function broken(title) {
  /** A name that may break after the joints of an identifier (`test_sort_array`, `a/b.js`). */
  return title.split(/(?<=[_/.]|\w\()/).map(esc).join('<wbr>')
}


function fit(tiles) {
  /** Fit every tile in step, so the page is laid out once a step, not once a tile. Each tile's
   *  fitting asks whether what it set fits, and is told once every tile has asked. */
  let live = tiles.map(el => ({ run: settle(el), ask: () => true }))
  let told = live.map(() => true)
  while (live.length) {
    live = live.filter((f, i) => {
      const { value, done } = f.run.next(told[i])
      if (!done) f.ask = value
      return !done
    })
    told = live.map(f => f.ask())
  }
}


function* settle(el) {
  /** Fit a tile's contents: all of them, at the largest size they fit whole. When they don't at
   *  any, its name at the largest size that fits whole and leaves room for a line, then an excerpt
   *  of its text and as many chips as fit, the rest counted; without chips, its text, fading where
   *  it ends. */
  const name = el.querySelector('.cards-name')
  const title = name.querySelector('.cards-title')
  const said = el.querySelector('.cards-said')
  const list = el.querySelector('.cards-chips')
  const tells = !!said.textContent.trim() || !!said.querySelector('img,svg')
  if (!tells) said.classList.add('cards-none')

  const named = () => name.scrollWidth <= name.clientWidth && title.scrollWidth <= title.clientWidth
  const left = () => el.clientHeight - name.offsetTop - name.offsetHeight
  const whole = () => named() && said.scrollHeight <= said.clientHeight + 1
    && left() >= (tells ? said.offsetHeight : 0) + (list?.offsetHeight ?? 0)
  const tries = function* (sizes, fits) {
    for (const size of sizes) {
      el.style.setProperty('--z', String(size / SIZES[0]))
      el.classList.toggle('cards-small', size < 13)
      if (yield fits) return true
    }
    return false
  }

  // A tile of names alone keeps near the others' size
  const large = tells ? LARGE : LARGE.filter(size => size <= PLAIN)

  el.classList.add('cards-rows')
  if (yield* tries(large, whole)) return
  el.classList.remove('cards-rows')
  if (list && (yield* tries(large, whole))) return
  if (!(yield* tries(SIZES, () => named() && left() >= BELOW)) && !(yield* tries(SIZES, () => named() && left() >= 0))) {
    el.classList.add('cards-break')
  }
  if (list && tells && (yield* brief(el, said, list, left))) return
  if (list) yield* chips(list, left)
  if (!(yield () => left() - (list?.offsetHeight ?? 0) >= LINE)) said.classList.add('cards-none')
  else if (yield () => said.scrollHeight > said.clientHeight + 2) said.classList.add('cards-fade')
}


function* brief(el, said, list, left) {
  /** Show an excerpt and chips together, if both fit: the excerpt gets its share of the room (two
   *  lines at least, else one), the chips what they fit of the rest, and the excerpt any room left. */
  const excerpt = said.appendChild(Object.assign(document.createElement('p'), { className: 'cards-excerpt' }))
  // Its prose, unless it is all code and tables; each block ends as a sentence, since they run on as one
  const prose = [...said.children].filter(c => !c.matches('pre,table,.cards-excerpt'))
  const ended = c => c.textContent.trim().replace(/(\w)$/, '$1.')
  excerpt.textContent = (prose.length ? prose : [...said.children]).map(ended).join(' ').replace(/\s+/g, ' ').slice(0, 900)
  el.classList.add('cards-brief')
  const lines = n => said.style.setProperty('--n', String(n))
  const rest = () => left() - said.offsetHeight

  let room = 0
  yield () => { room = left(); return true }
  const share = Math.max(2, Math.floor(room * SHARE / LINE))
  for (const n of new Set([share, 2, 1])) {
    lines(n)
    yield* chips(list, rest)
    if (list.hidden) { unchip(list); continue }
    for (let more = n + 1; more <= LINES; more++) {
      lines(more)
      if (!(yield () => list.offsetHeight <= rest())) { lines(more - 1); break }
    }
    return true
  }
  el.classList.remove('cards-brief')
  excerpt.remove()
  return false
}


function unchip(list) {
  /** Show a list's chips again, as they were before any were fitted. */
  list.querySelector('.cards-more')?.remove()
  for (const li of list.children) li.hidden = false
  list.hidden = false
}


function* chips(list, left) {
  /** Keep the chips that fit in the room `left`, in order, and count the rest; none when not one fits. */
  const fits = () => list.offsetHeight <= left()
  if (yield fits) return
  const items = [...list.children]
  const more = list.appendChild(Object.assign(document.createElement('li'), { className: 'cards-more' }))
  more.textContent = `+${items.length}`
  for (const li of items) li.hidden = true
  for (const li of items) {
    li.hidden = false
    if (!(yield fits)) li.hidden = true
  }
  const cut = items.filter(li => li.hidden).length
  more.textContent = `+${cut}`
  list.hidden = cut === items.length
}
