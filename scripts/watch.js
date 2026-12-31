/** Rebuild a site's generated pages in its workspace (`scripts/workspace.js`) whenever its
 *  content, cards, components, styles, assets or configuration change. Used by `mndsite dev`. */
const fs = require('fs')
const path = require('path')
const { load_config, write_site_config } = require('./config')
const { run } = require('./ingest')
const { prepare } = require('./workspace')


function watch(config_path, root, flags = {}) {
  /** Ingest the site into `root` now and again on every change; resolves after the first build. */
  let watchers = []
  let running = false
  let pending = false
  let timer
  let watched = ''

  const schedule = () => {
    clearTimeout(timer)
    timer = setTimeout(rebuild, 180)
  }

  // Follow the config's folder, and the content, cards, components, styles and assets it names
  const follow = config => {
    const directories = [...new Set([config.content, config.assets, config.components, config.styles, ...(config.cards?.from ?? [])].filter(Boolean))]
    if (JSON.stringify(directories) === watched) return
    for (const watcher of watchers) watcher.close()
    watchers = [fs.watch(path.dirname(config_path), (_, filename) => {
      if (!filename || [path.basename(config_path), 'feeds.yaml', 'cards'].includes(filename)) schedule()
    })]
    for (const directory of directories) {
      if (fs.existsSync(directory)) watchers.push(fs.watch(directory, { recursive: fs.statSync(directory).isDirectory() }, schedule))
    }
    watched = JSON.stringify(directories)
  }

  async function rebuild() {
    if (running) {
      pending = true
      return
    }
    running = true
    try {
      const config = load_config(config_path, flags)
      follow(config)
      await run({ ...config, root: prepare(root) })
      write_site_config(config, root)
    } catch (error) {
      console.error(`[watch] ${error.message}`)
    } finally {
      running = false
      if (pending) {
        pending = false
        schedule()
      }
    }
  }

  return rebuild()
}


module.exports = { watch }
