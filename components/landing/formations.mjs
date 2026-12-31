/**
 * What the blocks of a landing page can stand as. Every illustration (`show`, checked by scripts/visuals.js) is one formation:
 *
 *   { blocks, lines, live }
 *
 * There is one block per index in each of them, so that any can turn into any other. A block is `{ x, y, w, h }`, its top left
 * corner and size in pixels, with `tone` (0 the ground to 1 full), `hue` (0 to 1 along the page's colors, null for ink), `fade`,
 * an `rgb` of its own in place of those, and the `name` it wears as a card. A line is `{ points, tone, flow }`. `live(clock, copy)`
 * moves what moves by itself: it is given the time and copies to change. Nothing here touches the page, so all of it is tested as is.
 */
const EDGE = /^\s*(.+?)\s*->\s*(.+?)\s*$/

export const PITCH = 24   // the lattice, in pixels
export const clamp = t => Math.max(0, Math.min(1, t))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = t => t * t * (3 - 2 * t)


export function random(seed) {
  /** A repeatable stream of numbers in 0..1 (mulberry32). */
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const speck = (x, y = 0) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n) }

export function noise(x, y, clock) {
  /** A cell's value now, 0 to 1: it steps to another now and then, each cell in its own time, as a matrix being learned does. */
  const beat = clock / 2600 + speck(x, y) * 7
  const step = Math.floor(beat)
  return mix(speck(x + step * 13, y), speck(x + step * 13 + 13, y), smooth(clamp((beat % 1) * 3)))
}


export function fit(ratio, { x, y, w, h }) {
  /** The largest box of this shape, in the middle of another. */
  const wide = Math.min(w, h * ratio)
  return { x: x + (w - wide) / 2, y: y + (h - wide / ratio) / 2, w: wide, h: wide / ratio }
}


function pixels({ item, box, samples }) {
  /** A drawing, in text or from a picture's outline, each cell a value that keeps changing. */
  const cells = item.drawing ? text_cells(item.drawing) : samples?.cells ?? []
  const [across, down] = item.drawing ? size_of(cells) : [samples?.across ?? 1, samples?.down ?? 1]
  const step = Math.min(box.w / across, box.h / down)
  const [left, top] = [box.x + (box.w - across * step) / 2, box.y + (box.h - down * step) / 2]
  const gap = Math.min(3, step * .12)
  const blocks = cells.map(({ x, y, hue }) => ({ x: left + x * step, y: top + y * step, w: step - gap, h: step - gap, tone: 1, hue: hue ?? noise(x, y, 0) }))
  return { blocks, live: (clock, copy) => cells.forEach(({ x, y, hue }, i) => { if (copy[i]) copy[i].hue = hue ?? noise(x, y, clock) }) }
}

function text_cells(drawing) {
  /** `.` and spaces are empty, 0 to 9 a place along the colors, anything else a value that changes. */
  return String(drawing).split('\n').filter(row => row.trim())
    .flatMap((row, y) => [...row].map((c, x) => /[.\s]/.test(c) ? null : { x, y, ...(/\d/.test(c) && { hue: c / 9 }) }).filter(Boolean))
}

const size_of = cells => [Math.max(1, ...cells.map(c => c.x + 1)), Math.max(1, ...cells.map(c => c.y + 1))]


function matrix({ item, box, count }) {
  /** Cells of values that change, with each row's sum at the left and each column's above. */
  const columns = item.columns ?? 16
  const rows = item.rows ?? Math.max(3, Math.round(columns * box.h / box.w * .92))
  const step = Math.min(box.w / (columns + 1.6), box.h / (rows + 1.6))
  const [left, top] = [box.x + (box.w - (columns + 1.6) * step) / 2, box.y + (box.h - (rows + 1.6) * step) / 2]
  const gap = Math.min(3, step * .12)
  const places = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) places.push([c, r])
  for (let c = 0; c < columns; c++) places.push([c, -1])
  for (let r = 0; r < rows; r++) places.push([-1, r])
  const cell = ([c, r]) => ({ x: left + (c < 0 ? 0 : 1.6 + c) * step, y: top + (r < 0 ? 0 : 1.6 + r) * step, w: step - gap, h: step - gap })
  const sum = (c, r, clock) => {
    let all = 0
    const along = c < 0 ? columns : rows
    for (let i = 0; i < along; i++) all += c < 0 ? noise(i, r, clock) : noise(c, i, clock)
    return clamp((all / along - .5) * 2.4 + .5)
  }
  const at = ([c, r], clock) => c < 0 || r < 0 ? sum(c, r, clock) : noise(c, r, clock)
  return {
    blocks: places.slice(0, count).map(place => ({ ...cell(place), tone: 1, hue: at(place, 0) })),
    live(clock, copy) {
      const now = Math.floor(clock / 420) % (columns + 6)   // the column being read
      places.slice(0, copy.length).forEach((place, i) => {
        copy[i].hue = at(place, clock)
        copy[i].tone = place[0] === now ? 1 : place[0] >= 0 && place[1] >= 0 ? .82 : 1
      })
    },
  }
}


function network({ item, box }) {
  /** Layers of units, each joined to all of the next, and a signal that goes through them. */
  const { layers } = item
  const most = Math.max(...layers)
  const foot = item.names ? 26 : 0
  const size = Math.min(box.h / most * .56, box.w / layers.length * .34, 44)
  const spots = layers.flatMap((n, l) => Array.from({ length: n }, (_, i) => ({
    l, i, x: box.x + size / 2 + (box.w - size) * l / (layers.length - 1), y: box.y + (box.h - foot) * (.5 + (i - (n - 1) / 2) / most),
  })))
  const blocks = spots.map(({ x, y, l, i }) => ({ x: x - size / 2, y: y - size / 2, w: size, h: size, tone: .38, hue: speck(l, i) }))
  const lines = spots.flatMap((a, from) => spots.flatMap((b, to) => b.l === a.l + 1 ? [{ points: [a.x + size / 2, a.y, b.x - size / 2, b.y], tone: .16, from, to }] : []))
  if (item.names) layers.forEach((_, l) => item.names[l] && blocks.push({ x: spots.find(s => s.l === l).x - 60, y: box.y + box.h - 18, w: 120, h: 18, tone: 0, bare: true, name: String(item.names[l]) }))
  const rounds = layers.length + 1.5
  // How far each unit answers, this time round
  const heat = (spot, clock) => {
    const at = clock / 620 % rounds
    return Math.max(0, 1 - Math.abs(at - spot.l - .3) * 1.15) * (.25 + .75 * speck(spot.l * 5 + spot.i, Math.floor(clock / 620 / rounds)))
  }
  return { blocks, lines, live(clock, copy, strokes) {
    spots.forEach((spot, i) => { const h = heat(spot, clock); copy[i].tone = .38 + .62 * h; copy[i].hue = .15 + .85 * h })
    strokes.forEach(line => { line.tone = .2 + .8 * copy[line.from].tone * heat(spots[line.from], clock + 120); line.hue = copy[line.from].hue })
  } }
}


function chart({ item, box, count }) {
  /** Bars, and lines of steps over them. */
  const bars = item.bars ?? []
  const series = item.lines ? typeof item.lines[0] === 'number' ? [item.lines] : item.lines : []
  const all = [...bars, ...series.flat(), 0]
  const [low, high] = [Math.min(...all), Math.max(...all)]
  const foot = item.names ? 24 : 0
  const y = value => box.y + (box.h - foot) * (1 - (value - low) / (high - low || 1))
  const step = box.w / Math.max(bars.length, 1)
  const blocks = bars.map((value, i) => ({ x: box.x + (i + .14) * step, y: Math.min(y(value), y(0)), w: step * .72, h: Math.max(2, Math.abs(y(value) - y(0))), tone: series.length ? .45 : .9, hue: bars.length > 1 ? i / (bars.length - 1) : .5 }))
  const lines = [{ points: [box.x, y(0), box.x + box.w, y(0)], tone: .5, ink: true }]
  const dots = []
  series.forEach((line, s) => {
    const x = i => box.x + box.w * (bars.length ? (i + .5) / line.length : i / (line.length - 1))
    const hue = series.length > 1 ? s / (series.length - 1) : .85
    lines.push({ points: line.flatMap((value, i) => [x(i), y(value)]), tone: 1, hue, wide: 2 })
    line.forEach((value, i) => dots.push({ x: x(i) - 3.5, y: y(value) - 3.5, w: 7, h: 7, tone: 1, hue, s, i, n: line.length }))
  })
  const shown = dots.slice(0, Math.max(0, count - blocks.length - (item.names?.length ?? 0)))
  const names = (item.names ?? []).map((name, i, { length }) => ({ x: box.x + box.w * i / length, y: box.y + box.h - 18, w: box.w / length, h: 18, tone: 0, bare: true, name: String(name) }))
  const first = blocks.length
  return { blocks: [...blocks, ...shown.map(({ s, i, n, ...dot }) => dot), ...names], lines, live(clock, copy) {
    // A reading goes along each line
    shown.forEach(({ i, n }, k) => {
      const near = clamp(1.6 - Math.abs(clock / 260 % (n + 6) - i))
      const dot = copy[first + k]
      dot.x -= near * 3; dot.y -= near * 3; dot.w += near * 6; dot.h += near * 6
    })
  } }
}


function flow({ item, box }) {
  /** Named cards by column and row, with what goes from one to the next. */
  const names = Object.keys(item.nodes)
  const spots = names.map(name => item.nodes[name])
  const span = axis => { const all = spots.map(spot => spot[axis]); return [Math.min(...all), Math.max(1, Math.max(...all) - Math.min(...all))] }
  const [[left, across], [top, down]] = [span(0), span(1)]
  const w = Math.min(box.w / (across + 1) * .8, 210)
  const h = Math.max(40, Math.min(box.h / (down + 1) * .56, w * .5))
  const cards = spots.map(([c, r], i) => ({ x: box.x + (c - left) / across * (box.w - w), y: box.y + (r - top) / down * (box.h - h), w, h, tone: names[i] === item.mark ? .32 : 0, hue: names[i] === item.mark ? 1 : i / Math.max(1, names.length - 1), name: names[i], card: true }))
  const lines = (item.edges ?? []).map(edge => {
    const [a, b] = EDGE.exec(edge).slice(1).map(name => cards[names.indexOf(name)])
    return { points: joined(a, b), tone: 1, ink: true, flow: true }
  })
  // A few small blocks at each card's foot, its parts
  const part = Math.max(5, Math.round(h * .12))
  const parts = cards.flatMap((card, i) => Array.from({ length: 4 }, (_, k) => ({ x: card.x + 14 + k * part * 1.6, y: card.y + h - 10 - part, w: part, h: part, tone: .9, hue: speck(i, k) })))
  return { blocks: [...cards, ...parts], lines, live: (clock, copy) => parts.forEach((_, i) => { copy[cards.length + i].hue = noise(i, 3, clock) }) }
}

function joined(a, b, gap = 5) {
  /** From side to side, or top to bottom, whichever way the two lie: one square step. `gap` leaves room for an arrow's head. */
  const [ax, ay, bx, by] = [a.x + a.w / 2, a.y + a.h / 2, b.x + b.w / 2, b.y + b.h / 2]
  if (Math.abs(bx - ax) > Math.abs(by - ay)) {
    const side = Math.sign(bx - ax)
    const [x1, x2] = [ax + side * a.w / 2, bx - side * (b.w / 2 + gap)]
    return [x1, ay, (x1 + x2) / 2, ay, (x1 + x2) / 2, by, x2, by]
  }
  const side = Math.sign(by - ay) || 1
  const [y1, y2] = [ay + side * a.h / 2, by - side * (b.h / 2 + gap)]
  return [ax, y1, ax, (y1 + y2) / 2, bx, (y1 + y2) / 2, bx, y2]
}


const outline = ({ x, y, w, h }) => ({ points: [x, y, x + w, y, x + w, y + h, x, y + h, x, y], tone: 1, ink: true })


function page({ box }) {
  /** A site's page: its bar, list, title, text round a figure, and contents. */
  const frame = fit(1.3, box)
  const at = (x, y, w, h, more) => ({ x: frame.x + x * frame.w, y: frame.y + y * frame.h, w: w * frame.w, h: h * frame.h, tone: .25, hue: null, ...more })
  const text = (x, y, w, more) => ({ ...at(x, y, w, 0, { tone: .4, ...more }), h: Math.max(3, Math.round(frame.h * .013)) })
  const widths = [.46, .44, .4, .46, .3]
  const lit = { tone: 1, hue: 1 }
  const figure = at(.27, .43, .46, .27, { tone: 0 })
  const cells = [.34, .455, .57].map(x => at(x, .52, .09, .09, { tone: .35, hue: 1 }))
  const list = Array.from({ length: 11 }, (_, i) => { const inset = [0, 1, 1, 1, 0, 1, 1, 0, 0, 1, 1][i] * .025; return text(.03 + inset, .165 + i * .062, .15 - inset - (i * 7 % 3) * .015) })
  const blocks = [
    figure, ...cells, ...list,
    at(.27, .16, .34, .06, { tone: 1 }), at(.03, .035, .035, .045, { tone: 1 }), at(.8, .035, .17, .045, { tone: 0 }),
    ...Array.from({ length: 5 }, (_, i) => at(.27 + i * .066, .242, .05, .022, { tone: 0 })),
    ...widths.map((w, i) => text(.27, .29 + i * .027, w)), ...widths.map((_, i) => text(.27, .76 + i * .032, widths[4 - i])),
    ...Array.from({ length: 7 }, (_, i) => text(.8, .165 + i * .05, .15 - (i * 5 % 4) * .02, i === 1 ? lit : { tone: .25 })),
  ]
  const [left, top] = [frame.x + .22 * frame.w, frame.y + .11 * frame.h]
  const lines = [outline(frame), { points: [frame.x, top, frame.x + frame.w, top], tone: .6, ink: true }, { points: [left, top, left, frame.y + frame.h], tone: .6, ink: true }]
  return { blocks, lines, live(clock, copy) {
    // The page being read goes down the list, and its figure changes with it
    const on = Math.floor(clock / 1600) % list.length
    Object.assign(copy[4 + on], lit)
    cells.forEach((_, i) => { copy[1 + i].tone = i === on % 3 ? 1 : .35 })
  } }
}


function slide({ item, box }) {
  /** Up to four cards on a slide with their line of text, and the slides of the deck in a strip. */
  const names = item.cards.map(String)
  const [w, h] = [box.w, Math.min(box.h * .76, box.w * .58)]
  const stage = { x: box.x, y: box.y + (box.h - h * 1.3) / 2, w, h }
  const step = Math.min(w / names.length, w * .32)
  const [cw, ch] = [Math.min(step * .74, 210), Math.max(40, h * .24)]
  const cards = names.map((name, i) => ({ x: box.x + w / 2 + (i - (names.length - 1) / 2) * step - cw / 2, y: stage.y + h * .46 - ch / 2, w: cw, h: ch, tone: name === item.mark ? .32 : 0, hue: name === item.mark ? 1 : i / Math.max(1, names.length - 1), name, card: true }))
  const lines = [outline(stage), ...cards.slice(1).map((card, i) => ({ points: joined(cards[i], card), tone: 1, ink: true, flow: true }))]
  const unit = w * .012
  const said = [5, 3, 7, 4, 6, 2, 5, 8, 4]
  let x = box.x + w / 2 - (said.reduce((a, b) => a + b + 1.2, -1.2) * unit) / 2
  const words = said.map(n => { const word = { x, y: stage.y + h * .84, w: n * unit, h: 4, tone: .5, hue: null }; x += (n + 1.2) * unit; return word })
  const strip = Array.from({ length: 4 }, (_, i) => ({ x: box.x + w / 2 + (i - 1.5) * w * .26 - w * .1, y: stage.y + h * 1.08, w: w * .2, h: h * .22, tone: 0, hue: 1 }))
  const size = Math.round(w * .02)
  const marks = strip.flatMap((thumb, n) => Array.from({ length: 8 }, (_, i) => ({ x: thumb.x + thumb.w / 2 + (i % 4 - 2) * size * 1.6, y: thumb.y + thumb.h / 2 + (Math.floor(i / 4) - .85) * size * 1.6, w: size, h: size, tone: .8, hue: speck(n, i) })))
  return { blocks: [...cards, ...words, ...strip, ...marks], lines, live(clock, copy) {
    strip.forEach((_, i) => { copy[cards.length + words.length + i].tone = i === Math.floor(clock / 2400) % 4 ? .3 : 0 })
  } }
}


function terms({ item, box }) {
  /** Words as cards, lit in turn. */
  const list = item.terms.map(String)
  const columns = item.columns ?? (box.w < 340 ? 1 : list.length > 12 ? 3 : 2)
  const rows = Math.ceil(list.length / columns)
  const gap = 10
  const w = (box.w - gap * (columns - 1)) / columns
  const h = Math.min(58, (box.h - gap * (rows - 1)) / rows)
  const top = box.y + (box.h - rows * h - gap * (rows - 1)) / 2
  const blocks = list.map((name, i) => ({ x: box.x + (i % columns) * (w + gap), y: top + Math.floor(i / columns) * (h + gap), w, h, tone: 0, hue: list.length > 1 ? i / (list.length - 1) : .5, name, card: true, middle: true }))
  return { blocks, live(clock, copy) {
    const at = clock / 1500 % list.length
    list.forEach((_, i) => { copy[i].tone = .42 * clamp(1.35 - Math.abs(at - i - .5) * 1.7) })
  } }
}


export function heights_of(given, across) {
  /** The tops of a ridge's columns, 0 to 1: between the heights given, roughened, or one of its own. */
  return Array.from({ length: across }, (_, i) => {
    const t = i / Math.max(1, across - 1)
    if (!given) return clamp(.42 + .2 * Math.sin(t * 9 + 1) + .14 * Math.sin(t * 21 + 2) + .1 * (speck(i) - .5))
    const at = t * (given.length - 1)
    const low = Math.min(Math.floor(at), given.length - 1)
    const most = Math.max(...given, 1)
    return clamp(mix(given[low], given[Math.min(low + 1, given.length - 1)], smooth(at - low)) / most * .94 + .06 * speck(i))
  })
}


function ridge({ item, box, count }) {
  /** Columns as high as the land is, and someone on the way over them. */
  const across = Math.min(count - 1, Math.max(12, Math.floor(box.w / 14)))
  const tops = heights_of(item.heights, across)
  const step = box.w / across
  const blocks = tops.map((top, i) => ({ x: box.x + i * step, y: box.y + box.h * (1 - top * .86), w: step - 2, h: box.h * top * .86, tone: .3 + .6 * top, hue: top }))
  const size = Math.min(14, step)
  blocks.push({ x: box.x, y: blocks[0].y - size - 2, w: size, h: size, tone: 1, hue: null })
  return { blocks, live(clock, copy) {
    const at = Math.min(clock / 240 % (across + 10), across - 1)
    const i = Math.floor(at)
    const walker = copy[across]
    walker.x = blocks[i].x + (step - size) / 2
    walker.y = blocks[i].y - size - 2
    tops.forEach((_, k) => { copy[k].tone += .3 * clamp(1 - Math.abs(k - i) / 3) })
  } }
}


function loose({ box, count, lines, open }) {
  /** Blocks on a lattice, before they mean anything: a few of them step about. */
  if (lines) return traced(open ?? box, count)
  const next = random(7)
  const [across, down] = [Math.floor(box.w / PITCH), Math.floor(box.h / PITCH)]
  const taken = new Set()
  const blocks = []
  const most = Math.min(count, Math.floor(across * down * .3))
  for (let n = 0; blocks.length < most && n < most * 12; n++) {
    const [x, y, w] = [Math.floor(next() * across), Math.floor(next() * down), next() < .2 ? 2 : 1]
    if (Math.sin(y * 2.4) + Math.sin(y * .9 + 1) < next() * 1.7 - .9 || x + w > across) continue
    if (Array.from({ length: w + 1 }, (_, i) => `${x + i},${y}`).some(key => taken.has(key))) continue
    for (let i = 0; i <= w; i++) taken.add(`${x + i},${y}`)
    blocks.push({ x: box.x + x * PITCH, y: box.y + y * PITCH, w: w * PITCH - 4, h: PITCH - 4, tone: [.12, .3, .6, 1][Math.floor(next() ** 1.7 * 4)], hue: next() })
  }
  return { blocks, live: (clock, copy) => copy.forEach((block, i) => {
    if (drifts(i)) step_about(block, i, clock)
  }) }
}

const drifts = i => i % 4 === 1

function step_about(block, i, clock) {
  /** Round a square of one cell and home again, a step now and then. */
  const beat = clock / 1400 + i * .37
  const step = smooth(clamp((beat % 1) * 4))
  const [x, y] = [[step, 0], [1, step], [1 - step, 1], [0, 1 - step]][Math.floor(beat) % 4]
  block.x += x * PITCH
  block.y += y * PITCH
}


function traced(box, count) {
  /** Loose blocks in the look of lines: few and far apart, some large and empty, with traces from one to another that keep hold as they step. */
  const next = random(7)
  const [across, down] = [Math.floor(box.w / PITCH), Math.floor(box.h / PITCH)]
  const most = Math.min(count, 48, Math.max(12, Math.round(across * down * .07)))
  const large = Math.round(most / 8)
  const taken = new Set()
  const blocks = []
  for (let n = 0; blocks.length < most && n < 6000; n++) {
    // Rows are busy or quiet, and the far side is fuller than the near one
    const [y, x] = [Math.floor(next() * down), Math.floor((1 - next() ** 1.25) * across)]
    if (Math.sin(y * 2.4) + Math.sin(y * .9 + 1) < next() * 1.7 - .9) continue
    const i = blocks.length
    const [w, h] = i < large ? [3 + Math.floor(next() * 3), 2] : [next() < .3 ? 2 : 1, 1]
    const spare = drifts(i) ? 1 : 0
    if (x + w + spare > across || y + h + spare > down) continue
    const cells = Array.from({ length: (w + spare) * (h + spare) }, (_, k) => [x + k % (w + spare), y + Math.floor(k / (w + spare))])
    if (cells.some(([c, r]) => taken.has(`${c},${r}`) || taken.has(`${c - 1},${r}`) || taken.has(`${c + 1},${r}`))) continue
    cells.forEach(cell => taken.add(String(cell)))
    const hot = i % 13 === 8
    blocks.push({ x: box.x + x * PITCH + 2, y: box.y + y * PITCH + 2, w: w * PITCH - 4, h: h * PITCH - 4, tone: hot ? 1 : i < large ? 0 : [.1, .22, .45, .8][Math.floor(next() ** 1.6 * 4)], hue: hot ? 1 : null })
  }
  const lines = blocks.flatMap((a, from) => {
    if (from % 3) return []
    const near = blocks.map((b, to) => ({ to, far: Math.hypot(b.x - a.x, b.y - a.y) })).filter(({ to, far }) => to > from && far > PITCH * 3 && far < PITCH * 9).sort((p, q) => p.far - q.far)[0]
    return near ? [{ from, to: near.to, points: joined(a, blocks[near.to], 0), tone: .6, ink: true }] : []
  })
  return { blocks, lines, live(clock, copy, strokes) {
    copy.forEach((block, i) => { if (drifts(i)) step_about(block, i, clock) })
    strokes.forEach(line => { line.points = joined(copy[line.from], copy[line.to], 0) })
  } }
}


function mosaic({ box, count, samples }) {
  /** A picture as blocks of its own colors, over which the picture itself then comes. */
  const frame = fit(samples?.ratio ?? 1.6, box)
  const across = Math.max(1, Math.floor(Math.sqrt(count * frame.w / frame.h)))
  const down = Math.max(1, Math.floor(count / across))
  const [w, h] = [frame.w / across, frame.h / down]
  const at = (c, r) => samples?.grid && samples.grid[Math.floor(r / down * samples.down) * samples.across + Math.floor(c / across * samples.across)]
  const blocks = Array.from({ length: across * down }, (_, i) => {
    const [c, r] = [i % across, Math.floor(i / across)]
    const rgb = at(c, r)
    // Overlapping by a hair, or the ground shows between them
    return { x: frame.x + c * w, y: frame.y + r * h, w: w + .6, h: h + .6, tone: .5, hue: noise(c, r, 0), ...(rgb && { rgb }) }
  })
  return { blocks, frame }
}


const SHAPES = { pixels, matrix, network, chart, flow, page, slide, terms, ridge, loose, picture: mosaic, pictures: mosaic, compare: mosaic }

// Those that are drawings of something in the look of lines: in ink, with the page's color for what is lit alone
const INKED = new Set(['flow', 'slide', 'page', 'terms'])

function ink(block) {
  if (block.card) return block.tone > .05 ? { ...block, tone: block.tone * .3, hue: 1, lit: true } : { ...block, hue: null }
  if (block.hue === 1 && block.tone && block.tone <= .3) return { ...block, tone: .1, lit: true }   // a panel in its turn
  if (block.hue == null || block.tone === 1 && block.hue === 1) return block
  return { ...block, tone: block.tone * (.2 + .7 * block.hue), hue: null }
}

function inked({ blocks, live, ...made }) {
  return { ...made, blocks: blocks.map(ink), live: live && ((clock, copy, strokes) => {
    // What moves is told by the colors, so it moves first
    copy.forEach((block, i) => { block.tone = blocks[i].tone; block.hue = blocks[i].hue })
    live(clock, copy, strokes)
    copy.forEach((block, i) => Object.assign(block, { lit: false }, ink(block)))
  }) }
}

// The picture an illustration's blocks take their colors, or their outline, from
export const picture_of = item => item.show === 'pictures' ? item.images[0].image : item.show === 'compare' ? item.after : item.show === 'pixels' || item.show === 'picture' ? item.image : undefined


export function formation(item, box, count, samples, { lines = false, open } = {}) {
  /** An illustration standing in `box`: `count` blocks, those it has no use for unseen where others stand. `lines` is the look of
   *  lines (`landing.look`), and `open` the room past the box that loose blocks may take in it. */
  const plain = SHAPES[item.show]({ item, box, count, samples, lines, open })
  const made = lines && INKED.has(item.show) ? inked(plain) : plain
  const used = made.blocks.slice(0, count)
  const [x, y] = [box.x + box.w / 2, box.y + box.h / 2]
  const blocks = Array.from({ length: count }, (_, i) => {
    if (used[i]) return { fade: 1, ...used[i] }
    const near = used.length ? used[(i * 7) % used.length] : { x, y, w: 0, h: 0 }
    return { x: near.x + near.w / 2 - 2, y: near.y + near.h / 2 - 2, w: 4, h: 4, tone: near.tone ?? 0, hue: near.hue ?? 0, fade: 0 }
  })
  return { lines: [], frame: box, ...made, blocks, used: used.length }
}


export function scattered(box, count) {
  /** Where the blocks of an illustration that stands alone come from: all over its box, unseen. */
  const next = random(11)
  return { blocks: Array.from({ length: count }, () => ({ x: box.x + Math.floor(next() * box.w / PITCH) * PITCH, y: box.y + Math.floor(next() * box.h / PITCH) * PITCH, w: PITCH - 6, h: PITCH - 6, tone: .4, hue: next(), fade: 0 })), lines: [], frame: box, used: 0 }
}


export function along(points, t) {
  /** The place `t` of the way (0 to 1) along a line of points. */
  const parts = []
  for (let i = 2; i < points.length; i += 2) parts.push(Math.hypot(points[i] - points[i - 2], points[i + 1] - points[i - 1]))
  let left = clamp(t) * parts.reduce((a, b) => a + b, 0)
  for (const [i, part] of parts.entries()) {
    if (left <= part || i === parts.length - 1) {
      const u = part ? Math.min(left / part, 1) : 0
      return [mix(points[i * 2], points[i * 2 + 2], u), mix(points[i * 2 + 1], points[i * 2 + 3], u)]
    }
    left -= part
  }
}


/** How far along the scenes one is, with a rest at each: 1.5 is halfway from the second to the third. */
export function rested(at, hold = .3) {
  const from = Math.floor(at)
  return from + clamp((at - from - hold) / (1 - 2 * hold))
}


/** Where a page of several scenes puts each, where none is said: a square spiral, so that the next is always beside. */
export function spiral(count) {
  const places = [[0, 0]]
  let [x, y, dx, dy, run] = [0, 0, 1, 0, 1]
  while (places.length < count) {
    for (let turn = 0; turn < 2; turn++) {
      for (let i = 0; i < run; i++) { x += dx; y += dy; places.push([x, y]) }
      ;[dx, dy] = [-dy, dx]
    }
    run++
  }
  return places.slice(0, count)
}
