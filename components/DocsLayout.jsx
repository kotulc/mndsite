import { useEffect, useMemo } from 'react'
import DocsTheme from 'nextra-theme-docs'
import { SectionProvider } from './SectionContext'
import { alone, collected, ordered } from './collections.mjs'
import useListingTree from './feed/feedTree'
import { profile_tree } from './Profile'
import { ribbon_links } from './Ribbon'
import siteConfig from '../site.config'
import siteMeta from '../public/site-meta.json'
import topLevel from '../pages/_meta.json'

const RIBBON = ribbon_links(siteConfig.display.ribbon, topLevel, siteMeta.pages || [])

export default function DocsLayout(props) {
  useEffect(() => {
    const sidebar = document.querySelector('.nextra-sidebar-container')
    if (!sidebar) return
    const layout = sidebar.parentElement
    const desktop = window.matchMedia('(min-width: 768px)')
    let frame = 0
    let height

    function sizeSidebars() {
      frame = 0
      if (!desktop.matches) return
      const inset = parseFloat(getComputedStyle(sidebar).top) || 0
      const bottom = Math.min(window.innerHeight, layout.getBoundingClientRect().bottom)
      const available = Math.max(0, Math.floor(bottom - inset))
      if (height === available) return
      height = available
      layout.style.setProperty('--site-sidebar-height', `${available}px`)
    }

    function scheduleSize() {
      if (!frame) frame = requestAnimationFrame(sizeSidebars)
    }

    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      sizeSidebars()
    })
    observer.observe(layout)
    window.addEventListener('scroll', scheduleSize, { passive: true })
    window.addEventListener('resize', scheduleSize)
    sizeSidebars()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', scheduleSize)
      window.removeEventListener('resize', scheduleSize)
      layout.style.removeProperty('--site-sidebar-height')
    }
  }, [props.pageOpts.filePath])

  // The tree and the links to the next page keep to the page's own collection
  const { pageMap, route } = props.pageOpts
  const collection = useMemo(() => collected(ordered(pageMap, siteMeta.numbered), RIBBON, route), [pageMap, route])
  const listed = useListingTree(collection, route)
  const page = listed === collection && alone(collection)
  const tree = useMemo(() => page ? profile_tree(collection, page) : null, [collection, page])
  const pageOpts = { ...props.pageOpts, pageMap: tree ?? listed }

  // Nextra gives a `raw` page no <main> of its own (`layout: landing`, scripts/ingest.js)
  const landing = props.pageOpts.frontMatter?.layout === 'raw'
  return (
    <SectionProvider headings={props.pageOpts.headings} filePath={props.pageOpts.filePath} landing={landing} lone={Boolean(page)}>
      <DocsTheme {...props} pageOpts={pageOpts}>
        {landing ? <main className="site-landing">{props.children}</main> : props.children}
      </DocsTheme>
    </SectionProvider>
  )
}
