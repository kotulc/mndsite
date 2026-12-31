/**
 * The blocks of a landing page on a canvas (`formations.mjs`): one set of them, standing as each of `scenes` in turn. `where()`
 * says how far along the scenes one is, 1.5 halfway from the second to the third. On its way a block goes along one axis and then
 * the other. What a scene shows besides blocks (a picture, two to compare) comes over them once they stand.
 *
 * The canvas is decoration: `alt` and the words beside it say what there is. It rests off screen, in a hidden tab and when
 * paused, and for a reader who asks for less motion shapes change at once and nothing moves by itself.
 */
import { useEffect, useMemo, useRef } from 'react'
import { along, clamp, formation, mix, picture_of, rested, scattered, smooth } from './formations.mjs'
import { blend, css, palette, ramp, tint } from './colors'
import Overlay from './Overlay'
import { at_site, calm_query, usePaused } from './shared'
import styles from './landing.module.css'

const ease = t => 1 - (1 - t) ** 4
const samples = new Map()


function sampled(item) {
  /** A picture's colors on a small grid, or for `pixels` the cells it covers. Kept, as every template asks for the same. */
  const url = picture_of(item)
  if (!url) return null
  const across = item.show === 'pixels' ? item.across ?? 22 : 48
  const key = `${item.show === 'pixels'} ${across} ${url}`
  if (!samples.has(key)) samples.set(key, new Promise(resolve => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onerror = () => resolve(null)
    image.onload = () => {
      const ratio = image.naturalWidth / image.naturalHeight || 1.6
      const down = Math.max(1, Math.round(across / ratio))
      const canvas = Object.assign(document.createElement('canvas'), { width: across, height: down })
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, 0, 0, across, down)
      try {
        const { data } = ctx.getImageData(0, 0, across, down)
        const grid = Array.from({ length: across * down }, (_, i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]])
        const cells = grid.flatMap((_, i) => data[i * 4 + 3] > 110 ? [{ x: i % across, y: Math.floor(i / across) }] : [])
        resolve({ ratio, across, down, grid, cells })
      } catch { resolve({ ratio, across, down }) }   // another site's picture, which may be shown and not read
    }
    image.src = at_site(url)
  }))
  return samples.get(key)
}


export default function Drawing({ scenes, where, from = false, options, room, glide = 110, hold = .3, className, onFrame }) {
  const canvas = useRef(null)
  const overlays = useRef([])
  const wake = useRef(() => {})
  const paused = usePaused()
  const still = useRef(paused)
  const { colors, blocks: asked = 360, look } = options
  // Fewer for one that has no use for more
  const count = useMemo(() => {
    const most = Math.max(...scenes.map(item => /^(picture|pictures|compare)$/.test(item.show) || item.show === 'pixels' ? asked
      : item.show === 'loose' ? 160 : item.show === 'matrix' ? (item.columns ?? 16) * (item.rows ?? 14) + 60 : 150))
    return Math.min(900, Math.max(from ? 60 : asked, most))
  }, [scenes, asked, from])

  useEffect(() => { still.current = paused; wake.current() }, [paused])

  useEffect(() => {
    const surface = canvas.current
    const host = surface.parentElement
    const ctx = surface.getContext('2d')
    const calm_wanted = calm_query()
    const lines = look === 'lines'
    const got = scenes.map(() => undefined)
    let colours = palette(host, colors)
    let places = []
    let [width, height, clock, last, frame, seen, live] = [0, 0, 0, 0, 0, false, true]
    let at = where()

    function lay() {
      if (!width || !height) return
      const box = room(width, height)
      places = scenes.map((item, i) => formation(item, box, count, got[i], { lines, open: box.open }))
      if (from) places.unshift(scattered(box, count))
      places.forEach((place, i) => {
        const over = overlays.current[from ? i - 1 : i]
        if (!over) return
        const { x, y, w, h } = place.frame
        Object.assign(over.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` })
      })
      wake.current()
    }

    function size() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const [w, h] = [surface.clientWidth, surface.clientHeight]
      if (w === width && h === height) return
      ;[width, height] = [w, h]
      surface.width = Math.round(width * ratio)
      surface.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      lay()
    }

    function moved(place) {
      /** A formation as it is now, with what moves by itself. */
      if (!place.live) return place
      const [blocks, lines] = [place.blocks.map((b, i) => i < place.used ? { ...b } : b), place.lines.map(line => ({ ...line }))]
      place.live(clock, blocks.slice(0, place.used), lines)
      return { ...place, blocks, lines }
    }

    function between(a, b, i, share) {
      const t = clamp((share - (i * 29 % count) / count * .42) / .58)
      if (!t) return { ...a, color: tint(colours, a), said: 1 }
      if (t === 1) return { ...b, color: tint(colours, b), said: 1 }
      const [first, second] = [ease(clamp(t / .55)), ease(clamp((t - .45) / .55))]
      const near = t < .5 ? a : b
      return {
        x: mix(a.x, b.x, i % 2 ? first : second), y: mix(a.y, b.y, i % 2 ? second : first),
        w: mix(a.w, b.w, smooth(t)), h: mix(a.h, b.h, smooth(t)), fade: mix(a.fade, b.fade, smooth(t)), tone: mix(a.tone, b.tone, smooth(t)),
        color: blend(tint(colours, a), tint(colours, b), smooth(t)),
        name: near.name, card: near.card, middle: near.middle, bare: near.bare, hue: near.hue, lit: near.lit, rgb: near.rgb, said: clamp(Math.abs(t - .5) * 6 - 2),
      }
    }

    function draw_lines({ lines }, shown) {
      const flows = lines.filter(line => line.flow)
      for (const line of lines) {
        const { points } = line
        ctx.globalAlpha = shown * line.tone
        ctx.strokeStyle = css(line.ink ? colours.stroke : ramp(colours, line.hue))
        ctx.lineWidth = line.wide ?? 1
        ctx.beginPath()
        ctx.moveTo(points[0], points[1])
        for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
        ctx.stroke()
        if (!line.flow) continue
        const [x2, y2] = points.slice(-2)
        const [sx, sy] = [Math.sign(x2 - points.at(-4)), Math.sign(y2 - points.at(-3))]
        ctx.fillStyle = css(colours.dim)
        ctx.beginPath()
        ctx.moveTo(x2 + sx * 4, y2 + sy * 4)
        ctx.lineTo(x2 - sx * 4 + sy * 4, y2 - sy * 4 + sx * 4)
        ctx.lineTo(x2 - sx * 4 - sy * 4, y2 - sy * 4 - sx * 4)
        ctx.fill()
        // One thing, handed along them in turn
        const t = clock / 900 % flows.length - flows.indexOf(line)
        if (t < 0 || t > 1) continue
        const [x, y] = along(points, t)
        ctx.fillStyle = css(ramp(colours, 1))
        ctx.fillRect(x - 4, y - 4, 8, 8)
      }
    }

    function draw_block(b) {
      const [x, y, w, h] = [Math.round(b.x * 2) / 2, Math.round(b.y * 2) / 2, b.w, b.h]
      ctx.globalAlpha = b.fade
      if (!b.bare) { ctx.fillStyle = css(b.color); ctx.fillRect(x, y, w, h) }
      if (lines && !b.bare && !b.rgb && h > 9 && b.tone < .3) {
        // An empty one has its edges drawn
        ctx.globalAlpha = b.fade * clamp((.3 - b.tone) * 8)
        ctx.strokeStyle = css(b.lit ? ramp(colours, 1) : colours.stroke)
        ctx.lineWidth = 1
        ctx.strokeRect(Math.round(x) + .5, Math.round(y) + .5, Math.round(w) - 1, Math.round(h) - 1)
      }
      if (!b.name || !b.said) return
      ctx.globalAlpha = b.fade * b.said
      const small = w < 130
      if (b.card) {
        ctx.fillStyle = css(b.hue === null ? colours.dim : ramp(colours, b.hue))
        ctx.fillRect(x, y, 3, h)
      }
      ctx.fillStyle = css(b.bare ? colours.dim : colours.ink)
      ctx.font = `${b.bare ? 400 : 600} ${small ? 11 : 13}px ${colours.font}`
      ctx.textBaseline = 'middle'
      ctx.textAlign = b.bare ? 'center' : 'left'
      ctx.fillText(b.name, b.bare ? x + w / 2 : x + (small ? 10 : 14), y + h * (b.bare || b.middle ? .5 : .36), w - (b.bare ? 0 : small ? 14 : 22))
    }

    function draw(now) {
      frame = 0
      const calm = calm_wanted.matches || still.current
      const lapse = clamp((now - last) / 50) * 50   // a frame's time may be a little before the last one's
      last = now
      if (!calm) clock += lapse
      const goal = where(lapse)
      at = calm_wanted.matches ? Math.round(goal) : glide ? at + (goal - at) * (1 - Math.exp(-lapse / glide)) : goal
      if (Math.abs(goal - at) < .0005) at = goal

      const eased = rested(at, hold)
      const one = Math.max(0, Math.min(Math.floor(eased), places.length - 1))
      const two = Math.min(one + 1, places.length - 1)
      const share = eased - one
      ctx.clearRect(0, 0, width, height)
      const [a, b] = [moved(places[one]), share ? moved(places[two]) : null]
      const [leaving, arriving] = [clamp(1 - share * 5), clamp(share * 5 - 4)]
      if (leaving) draw_lines(a, leaving)
      if (b && arriving) draw_lines(b, arriving)
      const blocks = b ? a.blocks.map((block, i) => between(block, b.blocks[i], i, share)) : a.blocks.map(block => ({ ...block, color: tint(colours, block), said: 1 }))
      // Large ones first: small ones are their parts, and sit on them
      const shown = blocks.filter(block => block.fade > .01)
      if (shown.some(block => block.card)) shown.sort((p, q) => q.w * q.h - p.w * p.h)
      shown.forEach(draw_block)
      overlays.current.forEach((over, i) => {
        if (!over) return
        const place = from ? i + 1 : i
        const lit = place === one ? clamp(1 - share * 7) : place === two ? clamp(share * 6 - 5) : 0
        over.style.opacity = lit
        over.style.visibility = lit > .01 ? 'visible' : 'hidden'
      })
      onFrame?.(at)
      // Again, while anything moves
      live = !calm && (a.live || b?.live || share > 0) || at !== goal || (from && !calm_wanted.matches && goal < places.length - 1)
      if (live) wake.current()
    }

    wake.current = () => { if (!frame && places.length && seen && !document.hidden) frame = requestAnimationFrame(draw) }
    const nudge = () => wake.current()
    const resized = new ResizeObserver(size)
    resized.observe(surface)
    const visible = new IntersectionObserver(entries => { seen = entries.at(-1).isIntersecting; last = performance.now(); nudge() }, { rootMargin: '10%' })
    visible.observe(surface)
    const themed = new MutationObserver(() => { colours = palette(host, colors); nudge() })
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    window.addEventListener('scroll', nudge, { passive: true })
    document.addEventListener('visibilitychange', nudge)
    calm_wanted.addEventListener('change', nudge)
    let gone = false
    scenes.forEach((item, i) => sampled(item)?.then(sample => { if (!gone) { got[i] = sample; lay() } }))
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      wake.current = () => {}
      resized.disconnect()
      visible.disconnect()
      themed.disconnect()
      window.removeEventListener('scroll', nudge)
      document.removeEventListener('visibilitychange', nudge)
      calm_wanted.removeEventListener('change', nudge)
    }
  }, [scenes, colors, look, count, from, room, where, glide, hold])

  return (
    <div className={`${styles.drawing} ${className ?? ''}`}>
      <canvas ref={canvas} aria-hidden="true" />
      {scenes.map((item, i) => <Overlay key={i} item={item} hold={node => { overlays.current[i] = node }} />)}
    </div>
  )
}
