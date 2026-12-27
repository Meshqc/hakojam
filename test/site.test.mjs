// The site's own rules: what counts as a product, a screenshot, a match.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let vite, github, catalog
before(async () => {
  vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
  github = await vite.ssrLoadModule('/src/github.ts')
  catalog = await vite.ssrLoadModule('/src/catalog.ts')
})
after(() => vite.close())

const project = (id, more = {}) => ({ id, owner: id.split('/')[0], name: id.split('/')[1], description: '', topics: [], ...more })
const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString()

test('search needs every word, and puts name matches first', () => {
  const all = [
    project('a/player', { description: 'plays music' }),
    project('b/music-player', { stars: 5 }),
    project('c/notes', { description: 'music only', stars: 99999 }),
  ]
  assert.deepEqual(catalog.searchCatalog(all, 'Music  player').map((p) => p.id), ['b/music-player', 'a/player'])
  assert.deepEqual(catalog.searchCatalog(all, 'spreadsheet'), [])
})

test('Trending and Fresh go by age, most stars first', () => {
  const all = [
    project('a/old', { createdAt: daysAgo(400), stars: 90000 }),
    project('b/month', { createdAt: daysAgo(30), stars: 500 }),
    project('c/new', { createdAt: daysAgo(3), stars: 900 }),
    project('d/quiet', { createdAt: daysAgo(3), stars: 30 }),
    project('e/undated', { stars: 90000 }),
  ]
  assert.deepEqual(catalog.trending(all).map((p) => p.id), ['c/new', 'b/month'])
  assert.deepEqual(catalog.fresh(all).map((p) => p.id), ['c/new', 'd/quiet'])
})

test('open tasks: newest first, old ones left out, no project hogs the top', () => {
  const issue = (number, days, more = {}) => ({ number, title: `t${number}`, url: '', labels: [], comments: 0, createdAt: daysAgo(days), ...more })
  const all = [project('a/busy'), project('b/calm'), project('c/none')]
  const tasks = catalog.openTasks(all, { 'a/busy': [issue(1, 1), issue(2, 2), issue(3, 3)], 'b/calm': [issue(4, 10), issue(5, 500)], 'x/unknown': [issue(6, 1)] })
  assert.deepEqual(tasks.map((t) => t.issue.number), [1, 4, 2, 3])
  assert.equal(catalog.isFree(issue(1, 1)), true)
  assert.equal(catalog.isFree(issue(1, 1, { prs: 2 })), false)
  assert.equal(catalog.isFree(issue(1, 1, { taken: true })), false)
  assert.equal(catalog.isForBeginners(issue(1, 1, { labels: ['Good First Issue'] })), true)
  assert.equal(catalog.isForBeginners(issue(1, 1, { labels: ['help wanted'] })), false)
})

test('README pictures: screenshots stay, badges and logos go', () => {
  const md = '![b](https://img.shields.io/x.png) ![logo](logo.png) ![s](./docs/screenshot.png) <img src="https://github.com/a/b/blob/main/demo.gif">'
  const imgs = github.readmeImages(md, 'a/b')
  assert.ok(!imgs.some((u) => u.includes('shields.io')))
  assert.ok(imgs.includes('https://raw.githubusercontent.com/a/b/main/demo.gif'))
  assert.equal(github.pickCover(imgs), 'https://raw.githubusercontent.com/a/b/HEAD/docs/screenshot.png')
})

test('homepages and repo links are cleaned up', () => {
  assert.equal(github.normalizeHomepage(' example.com '), 'https://example.com')
  assert.equal(github.normalizeHomepage('https://github.com/a/b'), undefined)
  assert.equal(github.normalizeHomepage(''), undefined)
  assert.equal(github.parseRepoRef('https://github.com/a/b.git'), 'a/b')
  assert.equal(github.parseRepoRef('nonsense'), null)
})

test('lists, courses and unsafe projects stay off the wall', () => {
  const site = { homepage: 'https://example.com' }
  assert.equal(github.looksLikeProduct(project('a/editor', { ...site, description: 'A fast editor' })), true)
  assert.equal(github.looksLikeProduct(project('a/awesome-go', site)), false)
  assert.equal(github.looksLikeProduct(project('a/tool', { ...site, description: 'NSFW generator' })), false)
  assert.equal(github.looksLikeProduct(project('a/editor')), false)
})
