// Opens a project's product in a real browser, takes its pictures, and checks whether it runs inside Meshfeed's frame.
import dns from 'node:dns/promises'
import fs from 'node:fs'
import path from 'node:path'
import net from 'node:net'
import { chromium } from 'playwright-core'
import { NOT_FOR_THE_WALL, pickCover, readmeImages } from '../src/github.ts'

const SITE = 'https://meshqc.github.io'
const FRAME_PAGE = `${SITE}/robot-frame-test`
const NOT_THE_PRODUCT = /just a moment|attention required|access denied|forbidden|captcha|are you (a )?(human|robot)|verify you|security check|domain (is )?for sale|parked|page not found|\b40[34]\b|\b50[023]\b|bad gateway|site not found|account suspended|deployment (not|has)/i
/** Cookie banners and chat bubbles, out of the picture. */
const TIDY = `[id*="cookie" i],[class*="cookie-" i],[class*="cookieb" i],[id*="consent" i],[class*="consent" i],[id*="onetrust" i],[id*="gdpr" i],[class*="gdpr" i],#CybotCookiebotDialog,.cc-window,iframe[title*="chat" i],[id*="intercom" i],[class*="intercom" i],[id*="crisp" i]{display:none!important} *{scroll-behavior:auto!important}`

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export const fileFor = (id, kind) => `${id.replace('/', '__').toLowerCase()}-${kind}.webp`

/** Strangers' links are opened here, so only public web addresses are allowed. */
const isPrivate = (ip) =>
  net.isIPv6(ip)
    ? /^(::1?$|f[cd]|fe[89ab]|::ffff:)/i.test(ip)
    : /^(0|10|127)\.|^169\.254\.|^168\.63\.129\.16$|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^(22[4-9]|2[3-5]\d)\./.test(ip)
export async function isPublic(url) {
  try {
    const u = new URL(url)
    if (!/^https?:$/.test(u.protocol) || (u.port && !['80', '443'].includes(u.port))) return false
    const ips = await dns.lookup(u.hostname.replace(/^\[|\]$/g, ''), { all: true })
    return ips.length > 0 && !ips.some((i) => isPrivate(i.address))
  } catch {
    return false
  }
}
const NO_PRIVATE = ['localhost', '*.localhost', '*.local', '*.internal', '127.*', '10.*', '192.168.*', '169.254.*', '168.63.129.16', '0.0.0.0', '::1', ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*`)]

export const openBrowser = () =>
  chromium.launch({
    channel: 'chrome',
    chromiumSandbox: true,
    env: { PATH: process.env.PATH, HOME: process.env.HOME }, // no keys anywhere near strangers' pages
    args: [`--host-resolver-rules=${NO_PRIVATE.map((h) => `MAP ${h} ~NOTFOUND`).join(',')}`, '--mute-audio', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp'],
  })

async function snap(page, clip, quality) {
  const cdp = await page.context().newCDPSession(page)
  try {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'webp', quality, clip, captureBeyondViewport: true, optimizeForSpeed: false })
    return Buffer.from(data, 'base64')
  } finally {
    await cdp.detach().catch(() => {})
  }
}

/** The best real picture in the README, redrawn small so cards load fast. */
async function readmePicture(ctx, id) {
  let md = null
  for (const f of ['README.md', 'readme.md', 'Readme.md', 'README.rst']) {
    const r = await fetch(`https://raw.githubusercontent.com/${id}/HEAD/${f}`, { signal: AbortSignal.timeout(10_000) }).catch(() => null)
    if (r?.ok) { md = await r.text(); break }
  }
  if (!md) return null
  const imgs = readmeImages(md, id).filter((u) => u.startsWith('https://'))
  const best = pickCover(imgs)
  const tries = [...new Set([best, ...imgs.filter((u) => !/logo|icon|avatar|favicon|banner/i.test(u))].filter(Boolean))].slice(0, 4)
  if (!tries.length) return null
  const page = await ctx.newPage()
  try {
    for (const src of tries) {
      await page.setContent('<body style="margin:0;background:#fff"><img id=i style="display:block">')
      const size = await page.evaluate((src) => new Promise((ok) => {
        const i = document.getElementById('i')
        i.onload = () => ok([i.naturalWidth, i.naturalHeight])
        i.onerror = () => ok(null)
        setTimeout(() => ok(null), 12_000)
        i.src = src
      }), src).catch(() => null)
      if (!size) continue
      const [w, h] = size, ratio = w / h
      if (w < 480 || h < 260 || ratio > 2.6 || ratio < 0.4) continue
      if (/\.gif(\?|$)/i.test(src)) await sleep(1500) // let a demo get past its blank first frame
      const height = Math.min(h, w * 1.3)
      const buf = await snap(page, { x: 0, y: 0, width: w, height, scale: Math.min(1, 720 / w) }, 74)
      if (buf.length > 5000) return { buf, src, ratio: w / height, wide: w >= 800 && ratio >= 1.2 && ratio <= 2.2 }
    }
  } finally {
    await page.close().catch(() => {})
  }
  return null
}

/** Would a browser let us frame this? Read the site's own rule first, then really try it. */
async function runsInFrame(ctx, url, headers) {
  if (!url.startsWith('https:')) return false
  const rule = /frame-ancestors([^;]*)/i.exec(headers['content-security-policy'] ?? '')?.[1]
  if (rule !== undefined ? !/(^|\s)(\*|https:|https:\/\/(\*|meshqc)\.github\.io)(\s|$)/.test(rule) : headers['x-frame-options']) return false
  const page = await ctx.newPage()
  try {
    await page.route(FRAME_PAGE, (r) => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><iframe id=f sandbox="allow-scripts allow-same-origin allow-forms allow-popups" style="border:0;width:1100px;height:720px"></iframe>' }))
    await page.goto(FRAME_PAGE)
    await page.evaluate((u) => new Promise((ok) => { const f = document.getElementById('f'); f.onload = ok; setTimeout(ok, 12_000); f.src = u }), url)
    await sleep(2000)
    const frame = page.frames()[1]
    if (!frame || !frame.url().startsWith('http') || page.url() !== FRAME_PAGE) return false
    return (await snap(page, { x: 0, y: 0, width: 1100, height: 720, scale: 0.5 }, 60)).length > 3500 // a blank page squeezes down to almost nothing
  } catch {
    return false
  } finally {
    await page.close().catch(() => {})
  }
}

async function visit(ctx, p) {
  if (!(await isPublic(p.homepage))) return null
  const page = await ctx.newPage()
  try {
    const res = await page.goto(p.homepage, { waitUntil: 'domcontentloaded', timeout: 25_000 })
    if (!res || res.status() >= 400 || !(await isPublic(page.url()))) return null
    const headers = await res.allHeaders()
    await page.waitForLoadState('load', { timeout: 10_000 }).catch(() => {})
    await page.addStyleTag({ content: TIDY }).catch(() => {})
    // walk down the page once, so pictures that load as you scroll are there
    await page.evaluate(async () => {
      for (let y = 0; y < Math.min(document.documentElement.scrollHeight, 6000); y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)) }
      scrollTo(0, 0)
    }).catch(() => {})
    await sleep(1800)
    await page.evaluate(() => {
      for (const el of document.querySelectorAll('body *')) {
        const at = getComputedStyle(el).position
        if ((at === 'fixed' || at === 'sticky') && /cookie|consent|privacy (policy|settings)/i.test(el.innerText ?? '') && el.innerText.length < 1500 && !el.querySelector('nav')) el.style.setProperty('display', 'none', 'important')
      }
    }).catch(() => {})
    const about = await page.evaluate(() => ({
      title: document.title, h: document.documentElement.scrollHeight,
      text: (document.body?.innerText ?? '').slice(0, 3000), things: document.querySelectorAll('img,svg,canvas,video,iframe').length,
    }))
    if (NOT_THE_PRODUCT.test(about.title) || (about.text.length < 600 && NOT_THE_PRODUCT.test(about.text)) || (about.text.trim().length < 25 && !about.things)) return null
    if (NOT_FOR_THE_WALL.test(about.title + ' ' + about.text.slice(0, 1500))) return 'unfit'
    const card = await snap(page, { x: 0, y: 0, width: 1280, height: 800, scale: 0.5625 }, 74)
    if (card.length < 4000 || !(await isPublic(page.url()))) return null // blank, or it wandered off somewhere private
    const tall = Math.max(800, Math.min(about.h, 6000))
    const full = await snap(page, { x: 0, y: 0, width: 1280, height: tall, scale: 0.75 }, 58)
    await page.setViewportSize({ width: 390, height: 844 })
    await sleep(700)
    const phone = await snap(page, { x: 0, y: 0, width: 390, height: 844, scale: 1.4 }, 66)
    const url = page.url()
    await page.close()
    return { card, full, phone: phone.length > 4000 ? phone : null, url, embed: await runsInFrame(ctx, url, headers) }
  } catch {
    return null
  } finally {
    await page.close().catch(() => {})
  }
}

/** Returns what it photographed (and the https address, if the listed one was http), or null if there is nothing real to show. */
export async function photograph(browser, p, dir, old) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US', reducedMotion: 'reduce', colorScheme: 'light', acceptDownloads: false, serviceWorkers: 'block' })
  const hosts = new Map() // names can point at private addresses too, so every request is looked up once
  await ctx.route('**/*', async (r) => {
    const url = r.request().url()
    if (!/^https?:/.test(url)) return r.continue().catch(() => {})
    const host = new URL(url).host
    if (!hosts.has(host)) hosts.set(host, isPublic(url))
    return ((await hosts.get(host)) ? r.continue() : r.abort()).catch(() => {})
  })
  ctx.on('page', async (pg) => { if (await pg.opener().catch(() => null)) pg.close().catch(() => {}) })
  try {
    const [site, readme] = await Promise.all([p.homepage ? visit(ctx, p) : null, readmePicture(ctx, p.id).catch(() => null)])
    if (site === 'unfit' || (!site && !readme)) return null
    if (!site && p.homepage && old?.page) return null // slow or down today: the pictures we have are better
    const save = (kind, buf) => fs.writeFileSync(path.join(dir, fileFor(p.id, kind)), buf)
    // a clear picture of the product itself beats its landing page
    const useReadme = readme && (readme.wide || !site)
    save('card', useReadme ? readme.buf : site.card)
    if (site) save('page', site.full)
    if (site?.phone) save('phone', site.phone)
    return { ratio: +(useReadme ? readme.ratio : 1.6).toFixed(3), page: !!site, phone: !!site?.phone, embed: !!site?.embed, ...(site?.embed && p.homepage.startsWith('http:') && { https: site.url }), ...(useReadme && { src: readme.src }), at: new Date().toISOString().slice(0, 10) }
  } finally {
    await ctx.close().catch(() => {})
  }
}
