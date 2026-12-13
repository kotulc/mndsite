/**
 * Integration tests for the cards view's deck (scripts/cards.mjs), run as ingest runs it.
 */
const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnSync } = require('node:child_process')


function deck(markdown) {
  /** The deck cards.mjs writes for one page `cell.md`, or its error; bounded, since a bad page once hung it. */
  const content = fs.mkdtempSync(path.join(os.tmpdir(), 'mndsite-cards-'))
  fs.writeFileSync(path.join(content, 'cell.md'), markdown)
  const pages = [{ url: '/cell', name: 'Cell', source: 'cell.md', slug: 'cell' }]
  const run = spawnSync(process.execPath, [path.join(__dirname, '../../scripts/cards.mjs')],
    { input: JSON.stringify({ pages, content, title: 'T', nav_order: {} }), encoding: 'utf8', timeout: 10000 })
  fs.rmSync(content, { recursive: true, force: true })
  return { status: run.status, error: run.stderr, cards: run.status === 0 ? JSON.parse(run.stdout).cards : null }
}


test('test_deck_anchor_matching_title_builds', () => {
  /** A section's stated anchor may equal the title's slug: the title is the page, not a section. */
  const { status, cards } = deck('# Cell\n\nIntro.\n\n## Equations [#cell]\n\nOn Parameters.\n\n## Parameters\n\nMore.\n')
  expect(status).toBe(0)
  expect(cards['/cell'].kids).toEqual(['/cell#cell', '/cell#parameters'])
})

test('test_deck_anchor_matching_section_fails', () => {
  /** Two sections with one anchor fail the build, naming the page and the anchor. */
  const { status, error } = deck('# Page\n\n## Equations [#cell]\n\nText.\n\n## Cell\n\nText.\n')
  expect(status).toBe(1)
  expect(error).toContain('cell.md: two headings take the anchor #cell')
})
