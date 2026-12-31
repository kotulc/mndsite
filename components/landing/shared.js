/** What a landing page's templates share: addresses, whether to move, and how far down the page one is. */
import { createContext, useContext, useEffect, useRef } from 'react'
import { clamp } from './formations.mjs'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
export const at_site = url => /^\/(?!\/)/.test(url) ? BASE + url : url
export const calm_query = () => window.matchMedia('(prefers-reduced-motion: reduce)')

export const Paused = createContext(false)
export const usePaused = () => useContext(Paused)


export function useGlide(where, draw, deps, ms = 90) {
  /** Calls `draw(at)` as `where()` changes with scrolling, following it by a little. The page's height and width count too. */
  const run = useRef(() => {})
  const drawing = useRef(draw)
  drawing.current = draw
  useEffect(() => {
    const calm = calm_query()
    let [frame, last, at] = [0, performance.now(), where()]
    const step = now => {
      frame = 0
      const goal = where()
      at = calm.matches ? goal : at + (goal - at) * (1 - Math.exp(-clamp((now - last) / 50) * 50 / ms))
      last = now
      if (Math.abs(goal - at) < .0004) at = goal
      drawing.current(at, calm.matches)
      if (at !== goal) ask()
    }
    const ask = () => { if (!frame) { frame = requestAnimationFrame(step) } }
    const start = () => { if (!frame) last = performance.now(); ask() }
    run.current = start
    window.addEventListener('scroll', start, { passive: true })
    window.addEventListener('resize', start)
    drawing.current(at, calm.matches)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', start); window.removeEventListener('resize', start) }
  }, deps)
  return run
}


const bar = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nextra-navbar-height')) || 64

/** Under the navbar, and the ribbon with it: where a pinned stage stands. */
export const pinned_at = node => parseFloat(getComputedStyle(node).top) || bar()


export function usePinned(count, api) {
  /** A tall holder with a stage pinned in it, each scene taking the same part of the height. Gives refs for both, and where one
   *  is; `api` is told how to go to a scene, for links, keys and the bar. */
  const holder = useRef(null)
  const stage = useRef(null)
  const reach = () => holder.current.offsetHeight - stage.current.offsetHeight
  const where = useRef(() => {
    if (!holder.current) return 0
    const gone = pinned_at(stage.current) - holder.current.getBoundingClientRect().top
    return clamp(gone / Math.max(1, reach())) * (count - 1)
  })
  useEffect(() => {
    api.current = {
      where: () => where.current(),
      go: (i, behavior = 'smooth') => window.scrollTo({ top: window.scrollY + holder.current.getBoundingClientRect().top - pinned_at(stage.current) + reach() * i / (count - 1), behavior: calm_query().matches ? 'instant' : behavior }),
    }
  }, [count])
  // A link reached by the keyboard is in a scene that may be out of sight
  const focus = event => {
    const scene = event.target.closest('[data-scene]')
    if (scene && event.target.matches(':focus-visible') && Math.round(where.current()) !== Number(scene.dataset.scene)) api.current.go(Number(scene.dataset.scene), 'instant')
  }
  return { holder, stage, where: where.current, focus }
}


export function useRows(root, api, low = false) {
  /** The same for a page that simply scrolls: its `[data-scene]`s, by their middles. `low` is for words that pass under a drawing
   *  on an upright window, where they are at their place farther down. */
  const line = () => window.innerHeight * (low && window.innerWidth < 900 ? .72 : .55)
  const where = useRef(() => {
    const scenes = [...root.current?.querySelectorAll('[data-scene]') ?? []]
    const middle = line()
    const at = scenes.map(scene => { const box = scene.getBoundingClientRect(); return box.top + box.height / 2 })
    const next = at.findIndex(y => y >= middle)
    if (next < 0) return Math.max(0, scenes.length - 1)
    return next ? next - (at[next] - middle) / (at[next] - at[next - 1]) : 0
  })
  useEffect(() => {
    api.current = {
      where: () => where.current(),
      go(i, behavior = 'smooth') {
        const scene = root.current.querySelector(`[data-scene="${i}"]`)
        const box = scene.getBoundingClientRect()
        // One taller than the window is gone to by its top
        const top = !i ? 0 : window.scrollY + box.top + (box.height > window.innerHeight * .9 && !low ? -bar() : box.height / 2 - line())
        window.scrollTo({ top, behavior: calm_query().matches ? 'instant' : behavior })
      },
    }
  }, [])
  return where.current
}
