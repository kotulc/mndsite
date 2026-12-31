/** **Thread**: one line runs down the page as it is read, and draws the frame of each illustration on its way. */
import { useEffect, useRef, useState } from 'react'
import Words from './Words'
import { Visual } from './Visual'
import { stops_of } from './colors'
import { useGlide, useRows } from './shared'
import styles from './landing.module.css'

const OFF = 16   // from an illustration to the line round it, where there is room


function path_of(root) {
  /** The line's corners, down the gutter and round each illustration, with how long it is at each. */
  const from = root.getBoundingClientRect()
  const width = from.width
  const frames = [...root.querySelectorAll('[data-frame]')].map(node => {
    const box = node.getBoundingClientRect()
    return { l: box.left - from.left - OFF, r: Math.min(box.right - from.left + OFF, width - 8), t: box.top - from.top - OFF, b: box.bottom - from.top + OFF }
  })
  if (!frames.length) return null
  const wide = window.matchMedia('(min-width: 900px)').matches
  const x = wide ? Math.round(width / 2) : frames[0].l
  const points = [[x, frames[0].t]]
  const knots = []
  for (const { l, r, t, b } of frames) {
    const far = wide && (l + r) / 2 < x ? l : r
    knots.push([x, t])
    points.push([x, t], [far, t], [far, b], [x, b])
  }
  points.push([x, from.height - 60])
  let long = 0
  const at = points.map(([px, py], i) => { if (i) long += Math.abs(px - points[i - 1][0]) + Math.abs(py - points[i - 1][1]); return long })
  return { points, at, knots, long, width, height: from.height }
}

function reached({ points, at }, y) {
  /** How long the line is by the time it is this far down. */
  let i = 0
  while (i < points.length - 1 && points[i + 1][1] <= y) i++
  if (i === points.length - 1) return at[i]
  return at[i] + Math.max(0, y - points[i][1])
}

function spot({ points, at }, long) {
  const i = Math.max(1, at.findIndex(l => l >= long))
  const part = at[i] - at[i - 1]
  const t = part ? (long - at[i - 1]) / part : 1
  return [0, 1].map(k => points[i - 1][k] + (points[i][k] - points[i - 1][k]) * t)
}


export default function Thread({ parts, options, api }) {
  const root = useRef(null)
  const line = useRef(null)
  const head = useRef(null)
  const [path, setPath] = useState(null)
  useRows(root, api)
  useEffect(() => {
    const lay = () => setPath(path_of(root.current))
    const resized = new ResizeObserver(lay)
    resized.observe(root.current)
    return () => resized.disconnect()
  }, [parts])

  useGlide(() => path ? reached(path, window.innerHeight * .62 - root.current.getBoundingClientRect().top) : 0, long => {
    if (!path) return
    line.current.style.strokeDashoffset = path.long - long
    const [x, y] = spot(path, long)
    head.current.setAttribute('transform', `translate(${x - 6} ${y - 6})`)
    root.current.querySelectorAll('[data-knot]').forEach(knot => { knot.toggleAttribute('data-lit', Number(knot.dataset.knot) <= y + 1) })
  }, [path], 170)

  const stops = stops_of(options.colors)
  return (
    <div className={styles.thread} ref={root} style={{ '--pace': options.pace }}>
      {path && <svg className={styles.line} viewBox={`0 0 ${path.width} ${path.height}`} width={path.width} height={path.height} aria-hidden="true">
        <defs><linearGradient id="landing-thread" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={path.height}>
          {stops.map((color, i) => <stop key={i} offset={i / Math.max(1, stops.length - 1)} style={{ stopColor: color }} />)}
        </linearGradient></defs>
        <polyline points={path.points.join(' ')} className={styles.faint} />
        <polyline ref={line} points={path.points.join(' ')} stroke="url(#landing-thread)" strokeDasharray={path.long} strokeDashoffset={path.long} />
        {path.knots.map(([x, y], i) => <rect key={i} x={x - 5} y={y - 5} width="10" height="10" data-knot={y} />)}
        <rect ref={head} width="12" height="12" className={styles.head} />
      </svg>}
      {parts.map((part, i) => {
        const side = part.section.side ?? (i % 2 ? 'left' : 'right')
        return (
          <section key={i} className={styles.pair} data-scene={i} data-side={side} data-alone={part.section.show ? undefined : ''}>
            <Words part={part} />
            {part.section.show && <div data-frame=""><Visual item={part.section} options={options} /></div>}
          </section>
        )
      })}
    </div>
  )
}
