/** Measures the page frame (styles/frame.css) in a browser: that the navbar, the ribbon and the content start and end
 *  on the same lines, on every page given and at every width, that nothing runs past the window, and that no part of
 *  the frame moves from one page to the next: give it a page, its cards and an app at least.
 *
 *    node scripts/check-frame.mjs http://localhost:3000 / /docs/ /cards/ [--widths 390,1440] [--browser webkit]
 *      [--scrollbars]  scrollbars that take room, as on Windows
 *
 *  It needs Playwright, which mndsite does not install: `npx playwright install chromium`, with `playwright` found from
 *  here or from the folder `PLAYWRIGHT_FROM` names. `CHROME` may name the browser to run. */
import { createRequire } from 'node:module'
import { join } from 'node:path'

const args = process.argv.slice(2)
const option = (name, usual) => { const at = args.indexOf(name); return at >= 0 ? args.splice(at, 2)[1] : usual }
const flag = name => { const at = args.indexOf(name); return at >= 0 && !!args.splice(at, 1) }
const widths = option('--widths', '390,768,820,1024,1100,1280,1440,1680,1920,2560').split(',').map(Number)
const engine = option('--browser', 'chromium')
const scrollbars = flag('--scrollbars')
const [base, ...paths] = args
if (!base) { console.error('Say where the site is: node scripts/check-frame.mjs http://localhost:3000 / /docs/'); process.exit(2) }

let browsers
try { (browsers = createRequire(process.env.PLAYWRIGHT_FROM ? join(process.env.PLAYWRIGHT_FROM, 'package.json') : import.meta.url)('playwright')) }
catch { console.error('Playwright is not here. Install it, or name a folder that has it in PLAYWRIGHT_FROM'); process.exit(2) }

/** In the page: the lines each part starts and ends on, by what is seen of it and not by its box. */
function measure() {
  const seen = s => [...document.querySelectorAll(s)].find(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
  const box = (s, edge) => { const e = seen(s); return e && Math.round(e.getBoundingClientRect()[edge] * 10) / 10 }
  const inner = (s, edge) => { const e = seen(s); if (!e) return; const [r, c] = [e.getBoundingClientRect(), getComputedStyle(e)]; return Math.round((edge === 'left' ? r.left + parseFloat(c.paddingLeft) : r.right - parseFloat(c.paddingRight)) * 10) / 10 }
  const wide = innerWidth >= 768
  // An app or a landing page has the whole window
  const whole = seen('.site-app') ?? seen('.site-landing')
  const { left, width } = whole?.getBoundingClientRect() ?? {}
  // The links' middle, where they have the room to stand in the window's
  const row = seen('.site-ribbon-row')
  const middle = innerWidth >= 1280 && row && row.scrollWidth <= row.clientWidth ? (box('.site-ribbon-row > :first-child', 'left') + box('.site-ribbon-row > :last-child', 'right')) / 2 : undefined
  // An explorer's own panel, in its frame
  const inside = edge => { const f = seen('.site-app iframe'); const e = f?.contentDocument?.querySelector('.rd-panel > :first-child'); return e?.getClientRects().length ? Math.round((f.getBoundingClientRect()[edge] + e.getBoundingClientRect()[edge]) * 10) / 10 : undefined }
  const panel = wide ? inside('left') : undefined
  // Where one is, over the content of a page and in an app alike, by how far under the navbar it stands
  const app = seen('.site-app iframe')
  const crumb = seen('.page-crumbs li') ?? app?.contentDocument?.querySelector('.mnd-crumbs li, .mm-trail > *')
  const crumbs = crumb && Math.round((crumb.getBoundingClientRect().top + (app ? app.getBoundingClientRect().top : scrollY) - box(seen('.site-ribbon') ? '.site-ribbon' : '.nextra-nav-container', 'bottom')) * 10) / 10
  const [searchLeft, searchRight] = [box('.nextra-nav-container .search-box', 'left'), box('.nextra-nav-container .search-box', 'right')]
  return {
    squeezed: whole && (left > 1 || Math.abs(width - document.documentElement.clientWidth) > 1) ? `its content is ${Math.round(width)}px wide from ${Math.round(left)}` : '',
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    // What stands in the same place on every page that has it
    fixed: {
      window: document.documentElement.clientWidth,
      breadcrumbs: crumbs,
      brand: box('.nextra-nav-container nav > a:first-child', 'left'),
      'search start': searchLeft, 'search end': searchRight,
      icons: box('.navbar-icons > :first-child svg', 'left'), 'icons end': box('.navbar-icons > :last-child svg', 'right'), 'icons top': box('.navbar-icons > :first-child svg', 'top'),
      'first link': box('.site-ribbon-row > :first-child', 'left'),
      ...(wide && { sidebar: panel ?? box('.nextra-toc .mnd-side > :first-child', 'left'), 'sidebar under the navbar': Math.round(((inside('top') ?? box('.nextra-toc .mnd-side > :first-child', 'top')) - box(seen('.site-ribbon') ? '.site-ribbon' : '.nextra-nav-container', 'bottom')) * 10) / 10 }),
    },
    lines: {
      ...(wide && searchLeft && { centre: { search: (searchLeft + searchRight) / 2, window: document.documentElement.clientWidth / 2 } }),
      middle: { links: middle, window: middle && document.documentElement.clientWidth / 2 },
      start: { brand: box('.nextra-nav-container nav > a:first-child', 'left'), tree: wide ? inner('.nextra-sidebar-container.md\\:nx-sticky li > :is(a, button)', 'left') : undefined, article: wide ? undefined : inner('article > main', 'left'), footer: inner('footer > .site-frame', 'left') },
      'content start': wide ? { search: box('.nextra-nav-container .search-box', 'left'), article: seen('.nextra-sidebar-container.md\\:nx-sticky') && inner('article > main', 'left') } : {},
      'content end': innerWidth >= 1280 ? { search: box('.nextra-nav-container .search-box', 'right'), article: seen('.nextra-toc') && inner('article > main', 'right') } : {},
      'aside start': wide ? { sidebar: box('.nextra-toc .mnd-side > :first-child', 'left'), section: box('.nextra-toc .mnd-block-name', 'left'), panel: panel } : {},
      end: { icons: wide ? box('.navbar-icons > :last-child svg', 'right') : box('.nextra-hamburger svg', 'right'), aside: box('.nextra-toc .mnd-block', 'right'), article: innerWidth < 1280 ? inner('article > main', 'right') : undefined, footer: inner('footer > .site-frame', 'right') },
    },
  }
}

const browser = await browsers[engine].launch({ ...(process.env.CHROME && { executablePath: process.env.CHROME }), ...(scrollbars && { ignoreDefaultArgs: ['--hide-scrollbars'] }) })
let wrong = 0
await Promise.all(widths.map(async width => {
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  const first = {}
  for (const path of paths.length ? paths : ['/']) {
    await page.goto(new URL(path.replace(/^\//, ''), base.replace(/\/*$/, '/')).href, { waitUntil: 'load' })
    if (scrollbars) await page.addStyleTag({ content: 'html::-webkit-scrollbar { width: 15px; }' })
    // The reader draws its panel once it has read its cards
    await page.waitForFunction(() => { const f = document.querySelector('.site-app iframe'); return !f || f.contentDocument?.querySelector('.rd-panel, body > *') }).catch(() => {})
    await page.waitForTimeout(600)
    const { over, squeezed, fixed, lines } = await page.evaluate(measure)
    const off = Object.entries(lines).flatMap(([line, parts]) => {
      const at = Object.entries(parts).filter(([, x]) => typeof x === 'number')
      const xs = at.map(([, x]) => x)
      return Math.max(...xs) - Math.min(...xs) > 1 ? [`${line}: ${at.map(([name, x]) => `${name} ${x}`).join(', ')}`] : []
    })
    for (const [name, x] of Object.entries(fixed)) {
      if (typeof x !== 'number') continue
      first[name] ??= { x, path }
      if (Math.abs(first[name].x - x) > 1) off.push(`moved: ${name} is at ${x}, and at ${first[name].x} on ${first[name].path}`)
    }
    if (scrollbars && fixed.window === width) off.push('no room is kept for the scrollbar')
    if (squeezed) off.push(squeezed)
    if (over > 0) off.push(`${over}px wider than the window`)
    wrong += off.length
    console.log(`${off.length ? 'OFF' : 'ok '} ${String(width).padStart(4)} ${path}${off.map(o => `\n         ${o}`).join('')}`)
  }
}))
await browser.close()
process.exitCode = wrong ? 1 : 0
