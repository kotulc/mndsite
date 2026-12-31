/**
 * Pages that moved: `moved_from` in a page's frontmatter lists its old addresses, and each gets a file that
 * sends readers on, keeping the place in the page. Static hosts have no redirects of their own.
 */
const fs   = require('fs')
const path = require('path')


function old_addresses(fm, url) {
  /** A page's old addresses, as folders of the site. */
  return [fm.moved_from ?? []].flat().map(said => {
    const old = String(said).trim().replace(/^\/+|\/+$/g, '')
    if (!old || old.split('/').some(part => !/^[\w-][\w.-]*$/.test(part))) throw new Error(`${url}: 'moved_from' lists old addresses of the page, such as /old-name/, not "${said}"`)
    return [old, url]
  })
}


function write_moved(output, moved) {
  /** `moved` as `[old, new]`: the new one a page of the site, or a whole address elsewhere. */
  for (const [old, url] of moved) {
    const dir = path.join(output, ...old.split('/'))
    if (fs.existsSync(path.join(dir, 'index.html'))) throw new Error(`${url}: 'moved_from' names /${old}/, which is a page of its own`)
    // Relative, so it holds under any route prefix
    const to = /^https?:/.test(url) ? url : '../'.repeat(old.split('/').length) + (url === '/' ? '' : `${url.slice(1)}/`)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><title>Moved</title><meta name="robots" content="noindex">`
      + `<script>location.replace(${JSON.stringify(to)}+location.search+location.hash)</script><meta http-equiv="refresh" content="1;url=${to}"><p>This page has <a href="${to}">moved</a>.</p></html>\n`)
  }
}


module.exports = { old_addresses, write_moved }
