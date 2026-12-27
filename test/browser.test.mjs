// The built site in a real browser, with a small made-up collection. Run `npm run build` first.
// Nothing here reaches the internet, and every GitHub lookup is counted.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const COUNT = 95
const PICTURE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
const projects = Array.from({ length: COUNT }, (_, i) => ({
  id: `maker${i}/thing${i}`, owner: `maker${i}`, name: `thing${i}`, description: i === 7 ? 'A kite simulator' : `Thing number ${i}`, homepage: `https://thing${i}.example`,
  topics: [], tags: ['AI'], stars: 1000 - i, face: i + 1, pick: i < 24, createdAt: new Date(Date.now() - (i < 30 ? 5 : 200) * 864e5).toISOString(),
  pics: { ratio: 1.6, page: true, phone: true, embed: i % 2 === 0, at: '2026-01-01' },
}))
const task = (i, title, more = {}) => ({ number: 1, title, url: `https://github.com/maker${i}/thing${i}/issues/1`, createdAt: new Date(Date.now() - 864e5).toISOString(), comments: 0, labels: ['good first issue'], ...more })
const issues = { 'maker0/thing0': [task(0, 'Tie a better knot')], 'maker2/thing2': [task(2, 'Paint the tail', { labels: ['help wanted'] })], 'maker3/thing3': [task(3, 'Someone has this', { prs: 2 })] }

let server, browser, home
before(async () => {
  server = await preview({ preview: { port: 4199, strictPort: true }, logLevel: 'error' })
  home = 'http://localhost:4199/'
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
})
after(async () => { await browser?.close(); await server?.close() })

/** Opens the site; `api` answers GitHub's API, `broken` takes the collection away. */
async function open(t, { width = 1280, hash = '', api, broken, social, asks = issues } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 } })
  t.after(() => ctx.close())
  const lookups = [], errors = []
  await ctx.route('**/*', (r) => {
    const u = new URL(r.request().url())
    if (u.host === 'api.github.com') { lookups.push(u.href); return api ? r.fulfill(api) : r.abort() }
    if (u.host !== 'localhost:4199') return r.request().resourceType() === 'image' ? r.fulfill({ contentType: 'image/png', body: PICTURE }) : r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' })
    if (!u.pathname.startsWith('/catalog/')) return r.continue()
    if (broken) return r.fulfill({ status: 404, body: '' })
    if (u.pathname.endsWith('catalog.json')) return r.fulfill({ json: { projects } })
    if (u.pathname.endsWith('issues.json')) return r.fulfill({ json: asks })
    return r.fulfill({ contentType: 'image/png', body: PICTURE })
  })
  if (social) await ctx.addInitScript((s) => localStorage.setItem('rf:social:v1', s), JSON.stringify(social))
  const page = await ctx.newPage()
  page.setDefaultTimeout(15_000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(home + hash)
  return { page, lookups, errors }
}

for (const width of [375, 1440])
  test(`the whole feed scrolls by at ${width}px without one GitHub lookup`, async (t) => {
    const { page, lookups, errors } = await open(t, { width })
    await page.locator('.card').first().waitFor()
    const end = page.getByText(`That’s all ${COUNT}`)
    for (let i = 0; i < 150 && !(await end.count()); i++) { await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(100) }
    assert.equal(await page.locator('.card').count(), COUNT)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'nothing sticks out sideways')
    await page.evaluate(() => scrollTo(0, 0))
    await page.getByRole('button', { name: 'Trending' }).click()
    await page.getByText('That’s all 30').waitFor()
    assert.deepEqual(lookups, [])
    assert.deepEqual(errors, [])
  })

test('a project page shows its pictures, issues, and a live frame only where it works', async (t) => {
  const { page, lookups, errors } = await open(t, { hash: '#/p/maker0/thing0' })
  await page.getByRole('button', { name: 'Try it live' }).click()
  assert.equal(await page.locator('.live iframe').getAttribute('src'), 'https://thing0.example')
  await page.getByRole('button', { name: 'Contribute' }).click()
  await page.getByText('Tie a better knot').waitFor()
  const refuses = await open(t, { hash: '#/p/maker1/thing1' })
  await refuses.page.getByText('Open the product').waitFor()
  assert.equal(await refuses.page.getByRole('button', { name: 'Try it live' }).count(), 0)
  assert.deepEqual([...lookups, ...refuses.lookups], [])
  assert.deepEqual([...errors, ...refuses.errors], [])
})

test('search stays here until you ask for all of GitHub, and explains the limit', async (t) => {
  const reset = Math.floor(Date.now() / 1000) + 20 * 60
  const { page, lookups } = await open(t, { api: { status: 403, headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'x-ratelimit-reset', 'x-ratelimit-reset': String(reset) }, body: '{}' } })
  await page.getByPlaceholder(/Search projects/).fill('kite')
  await page.keyboard.press('Enter')
  await page.getByRole('heading', { name: 'thing7', exact: true }).waitFor()
  assert.equal(await page.locator('.card').count(), 1)
  assert.equal(lookups.length, 0)
  await page.getByRole('button', { name: 'Search all of GitHub' }).click()
  await page.getByText(/Try again in (19|20|21) minutes/).waitFor()
  assert.equal(lookups.length, 1)
})

test('Lend a hand lists free tasks first, filters them, and opens the project', async (t) => {
  const { page, lookups, errors } = await open(t, { width: 375, hash: '#/help' })
  await page.getByText('2 tasks from 2 projects').waitFor()
  assert.equal(await page.getByText('Someone has this').count(), 0)
  await page.getByRole('button', { name: 'Nobody on it yet' }).click()
  await page.getByText('2 already trying').waitFor()
  await page.getByRole('button', { name: 'Good for beginners' }).click()
  await page.getByText('Paint the tail').waitFor({ state: 'detached' })
  await page.getByLabel('Topic').selectOption('Media')
  await page.getByText('Nothing matches').waitFor()
  await page.getByLabel('Topic').selectOption('')
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
  await page.getByRole('button', { name: 'About thing0' }).click()
  await page.getByText('Start in one tap').waitFor()
  assert.deepEqual([...lookups, ...errors], [])
})

test('a collection that does not say who is on a task makes no claim about it', async (t) => {
  const { page, errors } = await open(t, { hash: '#/help', asks: { 'maker0/thing0': issues['maker0/thing0'] } })
  await page.getByText('1 task from 1 project,').waitFor()
  assert.equal(await page.getByRole('button', { name: 'Nobody on it yet' }).count(), 0)
  assert.deepEqual(errors, [])
})

test('a post keeps the website its author typed', async (t) => {
  const post = { ...projects[1], homepage: 'https://my-demo.example', cover: 'https://pictures.example/a.png', postedBy: 'you', postedAt: '2026-01-01T00:00:00Z' }
  const { page } = await open(t, { hash: '#/p/maker1/thing1', social: { posts: [post] } })
  assert.equal(await page.getByRole('link', { name: 'Open the product' }).getAttribute('href'), 'https://my-demo.example')
  await page.getByRole('button', { name: 'Try it live' }).waitFor() // the robot only knows the other site refuses frames
})

test('if the collection is missing, the favourites and a message appear', async (t) => {
  const { page, errors } = await open(t, { broken: true })
  await page.getByText('The full collection didn’t load').waitFor()
  assert.ok((await page.locator('.card').count()) > 20)
  assert.deepEqual(errors, [])
})

test('the museum opens and hangs the picks', async (t) => {
  const { page, lookups, errors } = await open(t, { hash: '#/museum' })
  await page.getByText('0 of 24 seen').waitFor({ timeout: 45_000 })
  assert.deepEqual(lookups, [])
  assert.deepEqual(errors, [])
})
