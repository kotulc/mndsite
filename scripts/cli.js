#!/usr/bin/env node
/**
 * mndsite CLI: builds or serves a site in its workspace (`scripts/workspace.js`).
 * Usage: mndsite <init|build|dev> [--config mndsite.yaml] [--content <dir>] [--output <dir>] [-p <port>]
 *   init   start a site project in the current folder (`template/`), keeping files already there
 *   build  ingest, then export the static site to the config's output folder
 *   dev    ingest, rebuild on every change, and serve with Next's dev server
 */
const fs                 = require('fs')
const path               = require('path')
const { spawn }          = require('child_process')
const { load_config, write_site_config } = require('./config')
const ingest             = require('./ingest')
const { write_moved }    = require('./moved')
const { watch }          = require('./watch')
const { prepare, real, workspace } = require('./workspace')


// Next's command line, run in the site's workspace
const NEXT = real(require.resolve('next/dist/bin/next'))

const USAGE = 'Usage: mndsite <init|build|dev> [--config mndsite.yaml] [--content <dir>] [--output <dir>] [-p <port>]'

// The files `init` writes, from `template/` (named apart from their places, which npm would not
// pack), by where they go
const TEMPLATE = {
  'mndsite.yaml': 'mndsite.yaml',
  'docs/index.md': 'index.md',
  '.github/workflows/pages.yml': 'pages.yml',
  '.gitignore': 'gitignore',
}


function parse_args(argv) {
  /** The command, its `--flags`, and the rest (passed to Next). */
  const [command, ...args] = argv.slice(2)
  const flags = {}
  const rest  = []
  for (let i = 0; i < args.length; i++) {
    const name = args[i].startsWith('--') && args[i].slice(2)
    if (!['config', 'content', 'output'].includes(name)) rest.push(args[i])
    else flags[name] = args[++i]
  }
  flags.config = path.resolve(flags.config || 'mndsite.yaml')
  return { command, flags, rest }
}


function next(root, args) {
  /** Run Next in the workspace (page-contents.js reads the working folder); resolves its status.
   *  Asynchronous, so `dev` keeps watching while it serves. */
  const child = spawn(process.execPath, [NEXT, ...args], { cwd: root, stdio: 'inherit', env: process.env })
  return new Promise(resolve => child.on('close', status => resolve(status ?? 1)))
}


async function cmd_init(flags) {
  /** Write each template file the site does not have yet; the config goes where `--config` says. */
  const dir = path.dirname(flags.config)
  for (const [place, name] of Object.entries(TEMPLATE)) {
    const dest = place === 'mndsite.yaml' ? flags.config : path.join(dir, place)
    // An existing docs/ folder is the site's content, which a first page would be added to
    const held = place === 'docs/index.md' ? path.dirname(dest) : dest
    if (fs.existsSync(held)) {
      console.log(`  kept     ${path.relative(dir, held)}`)
      continue
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.copyFileSync(path.join(__dirname, '..', 'template', name), dest)
    console.log(`  created  ${path.relative(dir, dest)}`)
  }
  console.log('\nNext: mndsite dev, to see the site while writing it.')
  return 0
}


async function cmd_build(flags) {
  const config = load_config(flags.config, flags)
  const root = prepare(workspace(flags.config))

  process.env.MNDSITE_OUTPUT = config.output
  console.log(`\nmndsite build`)
  console.log(`  config:    ${flags.config}`)
  console.log(`  content:   ${config.content}`)
  console.log(`  output:    ${config.output}`)
  console.log(`  workspace: ${root}\n`)

  const { moved } = await ingest.run({ ...config, root })
  write_site_config(config, root)

  // Ingest keeps unchanged page mtimes for the dev server; a stale production cache would
  // then reuse old compiled pages and their sidebar. Development uses .next-dev instead.
  fs.rmSync(path.join(root, '.next'), { recursive: true, force: true })
  const status = await next(root, ['build'])
  if (!status) write_moved(config.output, moved)
  return status
}


async function cmd_dev(flags, rest) {
  const root = workspace(flags.config)
  console.log(`\nmndsite dev\n  config:    ${flags.config}\n  workspace: ${root}\n`)
  await watch(flags.config, root, flags)
  return next(root, ['dev', ...rest])
}


const COMMANDS = { init: cmd_init, build: cmd_build, dev: cmd_dev }
const { command, flags, rest } = parse_args(process.argv)

if (!COMMANDS[command] || (command !== 'init' && !fs.existsSync(flags.config))) {
  console.error(COMMANDS[command] ? `No config at ${flags.config}` : `Unknown command: ${command || '(none)'}`)
  console.error(USAGE)
  process.exit(1)
}
COMMANDS[command](flags, rest).then(status => process.exit(status), error => {
  console.error(error.message)
  process.exit(1)
})
