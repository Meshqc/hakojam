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
  pics: { ratio: 1.6, page: true, phone: true, embed: i % 2 === 0, at: '2026-01-01', ...(i < 30 && { src: 'https://pictures.example/readme.png' }) }, // a README picture makes the first 30 good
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

/** Opens the site; `api` answers GitHub's API, `broken` takes the collection away, `asks` can be a function that answers for the requests. */
async function open(t, { width = 1280, hash = '', api, broken, social, asks = issues, goals, before } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 } })
  t.after(() => ctx.close())
  const lookups = [], errors = []
  await ctx.route('**/*', (r) => {
    const u = new URL(r.request().url())
    if (u.host === 'api.github.com') { lookups.push(u.href); return api ? r.fulfill(api) : r.abort() }
    if (u.host !== 'localhost:4199') return r.request().resourceType() === 'image' ? r.fulfill({ contentType: 'image/png', body: PICTURE }) : r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' })
    if (!u.pathname.startsWith('/catalog/')) return r.continue()
    if (broken) return r.fulfill({ status: 404, body: '' })
    if (u.pathname.endsWith('catalog.json')) return r.fulfill({ json: { projects: goals ? projects.map((p, i) => ({ ...p, topics: [['game'], ['crm'], ['note-taking'], ['music-player']][i % 4] })).map((p, i) => (i < 30 ? p : { ...p, topics: [] })) : projects } })
    if (u.pathname.endsWith('issues.json')) return typeof asks === 'function' ? asks(r) : r.fulfill({ json: asks })
    return r.fulfill({ contentType: 'image/png', body: PICTURE })
  })
  if (social) await ctx.addInitScript((s) => localStorage.setItem('rf:social:v1', s), JSON.stringify(social))
  await before?.(ctx)
  const page = await ctx.newPage()
  page.setDefaultTimeout(15_000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(home + hash)
  return { page, lookups, errors }
}

/** Opens the museum. Once it has really been drawn, drawing stops and only the walking goes on:
 * without a graphics card, as on GitHub's machines, each picture of the garden takes a second. */
async function openMuseum(t, options) {
  const opened = await open(t, { ...options, before: (ctx) => ctx.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const draw = gl[k]
      gl[k] = function (...a) { if (!window.drawn) draw.apply(this, a) }
    }
  }), hash: '#/museum' })
  await opened.page.getByText('0 of 24 seen').waitFor({ timeout: 45_000 })
  await opened.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => { window.drawn = true; r() }))))
  return opened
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
    await page.getByRole('button', { name: 'Hidden gems' }).click()
    await page.getByText('That’s all 30').waitFor()
    assert.deepEqual(lookups, [])
    assert.deepEqual(errors, [])
  })

test('categories, ideas, order and Surprise me change the wall, and home puts it back', async (t) => {
  const { page, lookups, errors } = await open(t, { goals: true })
  const names = () => page.locator('.card-name').allTextContents()
  await page.locator('.card').first().waitFor()
  await page.getByRole('button', { name: 'Games', exact: true }).click()
  await page.getByText('That’s all 8').waitFor()
  await page.getByRole('button', { name: 'All topics' }).click()
  await page.getByRole('main').getByRole('button', { name: 'Notes & journals 7' }).click()
  await page.getByText('That’s all 7').waitFor()
  assert.equal(await page.getByRole('group', { name: 'Topics in Notes & planning' }).getByRole('button', { pressed: true }).textContent(), 'Notes & journals7')
  await page.getByRole('button', { name: 'Everything' }).click()
  await page.getByRole('button', { name: 'Most starred' }).click()
  assert.deepEqual((await names()).slice(0, 3), ['thing0', 'thing1', 'thing2'])
  await page.getByRole('button', { name: 'Surprise me' }).click()
  await page.getByText('12 projects from all over').waitFor()
  const first = await names()
  assert.equal(first.length, 12)
  await page.getByRole('button', { name: 'Another 12' }).click()
  await page.waitForFunction((was) => document.querySelector('.card-name')?.textContent !== was, first[0])
  assert.deepEqual((await names()).filter((n) => first.includes(n)), [], 'nothing comes back straight away')
  await page.getByRole('button', { name: 'HakoJam home' }).click()
  await page.waitForFunction(() => document.querySelectorAll('.card').length > 12)
  await page.getByRole('button', { name: 'Ideas', exact: true }).click()
  await page.getByRole('button', { name: /^Fill the room with music/ }).click()
  await page.getByText('That’s all 7').waitFor()
  await page.getByLabel('What do you have in mind?').fill('keep a journal')
  await page.keyboard.press('Enter')
  await page.getByText('7 projects that might help').waitFor()
  await page.getByLabel('What do you have in mind?').fill('beekeeping')
  await page.keyboard.press('Enter')
  await page.getByText('Nothing close to that yet').waitFor()
  await page.getByRole('button', { name: 'All ideas' }).click()
  await page.getByText('Get sorted').waitFor()
  assert.deepEqual([...lookups, ...errors], [])
})

test('the theme sticks, and a card opens from the keyboard and gives focus back', async (t) => {
  const { page, errors } = await open(t)
  await page.locator('.card').first().waitFor()
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await page.reload()
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark')
  const link = page.locator('.card-link').first()
  await link.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('dialog').waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  assert.equal(await link.evaluate((el) => el === document.activeElement), true)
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

test('Make your own turns an idea into a message to paste, and says so when it could not copy it', async (t) => {
  const { page, lookups, errors } = await open(t, { hash: '#/p/maker0/thing0' })
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: 'Make your own' }).first().click()
  const box = page.getByLabel('What would you make?'), copy = page.locator('.make-copy'), pasted = () => page.evaluate(() => navigator.clipboard.readText())
  assert.equal(await box.evaluate((el) => el === document.activeElement), true, 'ready to type')
  await page.getByRole('button', { name: 'Something like this for my family' }).click()
  assert.equal(await box.inputValue(), 'Something like this for my family')
  await box.fill('A kite diary')
  const picture = await page.locator('.thumb.on').getAttribute('aria-label')
  await box.press('ArrowRight')
  assert.equal(await page.locator('.thumb.on').getAttribute('aria-label'), picture, 'arrows move the cursor, not the pictures')
  await copy.click()
  await page.getByText('Now open an AI tool').waitFor()
  assert.match(await pasted(), /My idea: A kite diary[\s\S]*github\.com\/maker0\/thing0/)
  await box.fill('A kite diary for two')
  assert.equal(await page.getByText('Now open an AI tool').count(), 0, 'a changed idea has not been copied yet')
  await page.getByRole('button', { name: 'About', exact: true }).click()
  await page.locator('.info-tabs button').nth(1).click()
  assert.equal(await box.inputValue(), 'A kite diary for two', 'the idea is still there')
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')) })
  await copy.click()
  await page.getByText('wouldn’t let us copy it').waitFor()
  assert.match(await page.evaluate(() => String(getSelection())), /A kite diary for two/)
  assert.deepEqual([...lookups, ...errors], [])
})

test('on a phone, Make your own brings its form into view, even from a project with nothing to read', async (t) => {
  const { page, errors } = await open(t, { width: 375, hash: '#/p/maker0/thing0' })
  await page.getByText('No README found').waitFor()
  await page.locator('.cta-row').getByRole('button', { name: 'Make your own' }).click()
  await page.getByLabel('What would you make?').waitFor()
  await page.waitForTimeout(200)
  const at = await page.getByRole('button', { name: 'Copy the message' }).boundingBox()
  assert.ok(at.y + at.height <= 800, `the whole form shows, down to its button (${Math.round(at.y)}px)`)
  // the ring around a tab has to fit inside the row, which cuts off what sticks out
  const tab = page.locator('.info-tabs button').first()
  await page.keyboard.press('Tab')
  await tab.focus()
  assert.ok(await tab.evaluate((el) => parseFloat(getComputedStyle(el).outlineOffset) + parseFloat(getComputedStyle(el).outlineWidth) <= 0), 'the focus ring is not cut off')
  assert.deepEqual(errors, [])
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
  // the favourites have no pictures to score by, but there is still something to be surprised by and to start from
  await page.getByRole('button', { name: 'Surprise me' }).click()
  await page.getByText('12 projects from all over').waitFor()
  assert.equal(await page.locator('.card').count(), 12)
  await page.getByRole('button', { name: 'Ideas', exact: true }).click()
  await page.locator('.idea').first().waitFor()
  assert.equal(await page.locator('.idea').count(), await page.locator('.idea:has(img)').count(), 'every idea shows a picture')
  assert.deepEqual(errors, [])
})

test('the museum opens, and Lend a hand is a workshop of open requests', async (t) => {
  const { page, lookups, errors } = await openMuseum(t)
  await page.getByRole('navigation', { name: 'Exhibitions' }).getByRole('button', { name: 'Lend a hand' }).click()
  await page.getByText('0 of 2 seen').waitFor()
  // the two places are joined: back out of the door into the garden, then into the cottage again
  const here = page.locator('.mz-tabs .on')
  for (const place of ['Explore', 'Lend a hand']) {
    await page.locator('.mz-canvas').focus()
    await page.keyboard.down('KeyS')
    await here.filter({ hasText: place }).waitFor()
    await page.keyboard.up('KeyS')
    await page.getByText(place === 'Explore' ? / of 24 seen/ : '0 of 2 seen').waitFor()
  }
  // walk in from the door until something is within reach, then look at it
  await page.locator('.mz-canvas').focus()
  await page.keyboard.down('KeyW')
  await page.locator('.mz-near').waitFor()
  await page.keyboard.up('KeyW')
  await page.locator('.mz-near').click()
  const card = page.locator('.mz-job')
  await card.getByRole('heading', { name: 'Tie a better knot' }).waitFor()
  assert.equal(await card.getByRole('link', { name: 'Read the request' }).getAttribute('href'), 'https://github.com/maker0/thing0/issues/1')
  await card.getByRole('button', { name: 'Next' }).click()
  await card.getByText('Regular job, no. 2 of 2').waitFor()
  await page.getByRole('button', { name: 'Step back' }).click()
  // and back out to the same garden
  await page.getByRole('navigation', { name: 'Exhibitions' }).getByRole('button', { name: 'Explore' }).click()
  await page.getByText(/ of 24 seen/).waitFor()
  assert.deepEqual(lookups, [])
  assert.deepEqual(errors, [])
})

test('holding "back" through the workshop door goes through it once', async (t) => {
  const { page, errors } = await openMuseum(t)
  await page.getByRole('navigation', { name: 'Exhibitions' }).getByRole('button', { name: 'Lend a hand' }).click()
  await page.getByText('0 of 2 seen').waitFor()
  await page.locator('.mz-canvas').focus()
  await page.evaluate(() => {
    window.rooms = []
    new MutationObserver(() => { const on = document.querySelector('.mz-tabs .on').textContent; if (on !== window.rooms.at(-1)) window.rooms.push(on) })
      .observe(document.querySelector('.mz-tabs'), { subtree: true, attributes: true })
  })
  // a held key repeats, as it does on a real keyboard
  const hold = async (ms) => { for (const end = Date.now() + ms; Date.now() < end; ) { await page.keyboard.down('KeyS'); await page.waitForTimeout(30) } }
  for (let i = 0; i < 30 && !(await page.evaluate(() => window.rooms.length)); i++) await hold(500)
  await hold(6000)
  assert.deepEqual(await page.evaluate(() => window.rooms), ['Explore'])
  // let go and press again, and the door works as before
  await page.keyboard.up('KeyS')
  await page.waitForTimeout(300)
  await page.keyboard.down('KeyS')
  await page.locator('.mz-tabs .on', { hasText: 'Lend a hand' }).waitFor()
  await page.keyboard.up('KeyS')
  assert.deepEqual(errors, [])
})

test('the garden stays open until the workshop is ready, and nothing picked there follows you in', async (t) => {
  let answer = (r) => r.fulfill({ status: 500, body: '' })
  const { page, errors } = await openMuseum(t, { asks: (r) => answer(r) })
  const lend = page.getByRole('navigation', { name: 'Exhibitions' }).getByRole('button', { name: 'Lend a hand' })
  const label = page.locator('.mz-card')
  /** Clicks the two paintings that face the entrance until one answers. */
  const pick = async () => {
    for (let i = 0; i < 60 && !(await label.count()); i++) { await page.mouse.click([530, 750][i % 2], 245); await page.waitForTimeout(250) }
    await label.waitFor()
  }
  await lend.click()
  await page.getByText('The workshop couldn’t be opened').waitFor()
  await pick()
  await label.getByText(/^Explore, no\. \d+ of 24$/).waitFor()
  await page.getByRole('button', { name: 'Step back' }).click()
  // now it answers, but slowly
  let ready
  const wait = new Promise((r) => { ready = r })
  answer = async (r) => { await wait; await r.fulfill({ json: issues }) }
  await page.getByRole('button', { name: 'Try again' }).click()
  await page.getByText('Opening the workshop…').waitFor()
  await pick()
  ready()
  await page.getByText(/ of 2 seen/).waitFor() // the painting picked above may be one of the two
  assert.equal(await label.count(), 0, 'no request opens by itself')
  assert.deepEqual(errors, [])
})
