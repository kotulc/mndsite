/** A landing page's colors on a canvas: the site's tokens as numbers, and the way along `landing.colors`. */
const STOPS = {
  accent: ['var(--mnd-stroke)', 'var(--mnd-accent)'],
  mono: ['var(--mnd-stroke)', 'var(--mnd-ink)'],
  identity: ['var(--mnd-id-1)', 'var(--mnd-id-3)', 'var(--mnd-id-2)', 'var(--mnd-id-4)'],
  // The maps of Matplotlib, without the ends that are lost on a dark or a white page
  plasma: ['#6a1b9a', '#a62d8c', '#d5546e', '#f0834c', '#f7b14a'],
  viridis: ['#46408a', '#2f6c8e', '#21918c', '#3dbc74', '#a8db34'],
  ember: ['#5b2a4a', '#9c3b3f', '#d5663a', '#eda252'],
}
const TOKENS = { ground: '--mnd-ground', ink: '--mnd-ink', dim: '--mnd-dim', line: '--mnd-line', stroke: '--mnd-stroke', raised: '--mnd-raised', accent: '--mnd-accent' }

export const stops_of = colors => Array.isArray(colors) ? colors : STOPS[colors] ?? STOPS.accent


export function palette(host, colors) {
  /** The tokens as `[r, g, b]`: mixed ones are only worked out on an element, and any notation only on a canvas. */
  const probe = host.appendChild(document.createElement('i'))
  const dot = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  const read = color => {
    probe.style.color = ''
    probe.style.color = color
    dot.clearRect(0, 0, 1, 1)
    dot.fillStyle = getComputedStyle(probe).color
    dot.fillRect(0, 0, 1, 1)
    return [...dot.getImageData(0, 0, 1, 1).data.slice(0, 3)]
  }
  const got = Object.fromEntries(Object.entries(TOKENS).map(([name, token]) => [name, read(`var(${token})`)]))
  got.stops = stops_of(colors).map(read)
  probe.style.fontFamily = 'var(--mnd-mono)'
  got.font = getComputedStyle(probe).fontFamily
  probe.remove()
  return got
}


const blend = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t)
export const css = ([r, g, b]) => `rgb(${r | 0},${g | 0},${b | 0})`

export function ramp({ stops, ink }, hue) {
  /** The color at `hue` along the stops, or ink. */
  if (hue === null) return ink
  const at = Math.max(0, Math.min(1, hue ?? .5)) * (stops.length - 1)
  const low = Math.min(Math.floor(at), Math.max(0, stops.length - 2))
  return stops.length === 1 ? stops[0] : blend(stops[low], stops[low + 1], at - low)
}

/** A block's color: its own, or its place along the page's, as strong as its tone. */
export const tint = (colors, block) => block.rgb ?? blend(colors.raised, ramp(colors, block.hue), block.tone)
export { blend }
