// The robot, without the internet: GitHub and the browser are stand-ins.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'
import { collect } from '../robot/collect.mjs'
import { isPublic, photograph } from '../robot/photograph.mjs'

const realFetch = globalThis.fetch
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hakojam-'))
after(() => { globalThis.fetch = realFetch; fs.rmSync(tmp, { recursive: true, force: true }) })

test('private addresses are never opened', async () => {
  for (const u of ['http://127.0.0.1', 'http://localhost', 'http://10.1.2.3', 'http://192.168.1.1', 'http://172.20.0.1', 'http://169.254.169.254', 'http://168.63.129.16', 'http://[::1]', 'http://[::ffff:10.0.0.1]', 'https://1.1.1.1:8080', 'file:///etc/hosts', 'nonsense'])
    assert.equal(await isPublic(u), false, u)
  assert.equal(await isPublic('https://1.1.1.1'), true)
})

test('a project GitHub could not look up stays; one that is gone or archived leaves', async () => {
  const node = (owner, name, more) => ({
    nameWithOwner: `${owner}/${name}`, name, owner: { login: owner, avatarUrl: 'https://avatars.githubusercontent.com/u/42?v=4' }, description: 'A tool', homepageUrl: 'https://example.com',
    isArchived: false, stargazerCount: 7, forkCount: 1, createdAt: '2026-01-01T00:00:00Z', pushedAt: '2026-01-02T00:00:00Z', repositoryTopics: { nodes: [] },
    issues: { nodes: [{ number: 1, title: 'Easy one', url: 'https://github.com/x/y/issues/1', createdAt: '2026-01-01T00:00:00Z', comments: { totalCount: 0 }, labels: { nodes: [{ name: 'good first issue' }] }, assignees: { totalCount: 1 }, closedByPullRequestsReferences: { totalCount: 3 } }] }, ...more,
  })
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('/search/')) return Response.json({ items: [] })
    const data = {}, errors = []
    for (const [, k, owner, name] of JSON.parse(init.body).query.matchAll(/(r\d+): repository\(owner:"([^"]+)", name:"([^"]+)"\)/g)) {
      data[k] = name === 'hiccup' || name === 'gone' ? null : node(owner, name, { isArchived: name === 'retired' })
      if (name === 'hiccup') errors.push({ type: 'RESOURCE_LIMITS_EXCEEDED', path: [k] })
      if (name === 'gone') errors.push({ type: 'NOT_FOUND', path: [k] })
    }
    return Response.json({ data, errors })
  }
  const hung = ['fine', 'hiccup', 'gone', 'retired'].map((name) => ({ id: `hung/${name}`, owner: 'hung', name, description: '', topics: [], seenAt: '2026-01-01' }))
  const { projects, issues } = await collect(200, hung)
  assert.deepEqual(projects.filter((p) => p.owner === 'hung').map((p) => p.name), ['fine', 'hiccup'])
  const fine = projects.find((p) => p.name === 'fine')
  assert.equal(fine.face, 42)
  assert.equal(fine.seenAt, '2026-01-01', 'not in today’s searches, so its clock keeps running')
  const [easy] = issues['hung/fine']
  assert.deepEqual([easy.title, easy.taken, easy.prs], ['Easy one', true, 3])
  assert.ok(projects.filter((p) => p.pick).length > 20, 'favourites are always included')
})

test('small projects that still ask for help keep their place near the front', async () => {
  const labels = ['bug', 'ui', 'docs', 'help wanted'].map((name) => ({ name }))
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('/search/')) return Response.json({ items: [] })
    const data = {}
    for (const [, k, owner, name] of JSON.parse(init.body).query.matchAll(/(r\d+): repository\(owner:"([^"]+)", name:"([^"]+)"\)/g))
      data[k] = {
        nameWithOwner: `${owner}/${name}`, name, owner: { login: owner, avatarUrl: '' }, description: 'A tool', homepageUrl: 'https://example.com', isArchived: false, stargazerCount: 200, repositoryTopics: { nodes: [] },
        issues: { nodes: [{ number: 1, title: 'T', url: '', createdAt: '2026-01-01T00:00:00Z', comments: { totalCount: 0 }, labels: { nodes: labels }, assignees: { totalCount: 0 }, closedByPullRequestsReferences: { totalCount: 0 } }] },
      }
    return Response.json({ data })
  }
  const today = new Date().toISOString()
  const hung = ['big', 'quiet', 'asks'].map((name) => ({ id: `hung/${name}`, owner: 'hung', name, description: '', homepage: 'https://example.com', topics: [], stars: name === 'big' ? 9000 : 200, pushedAt: today, seenAt: '2026-01-01' }))
  const { projects, issues } = await collect(200, hung, new Set(['hung/asks', 'hung/big']))
  assert.deepEqual(projects.filter((p) => p.owner === 'hung').map((p) => p.name), ['asks', 'big', 'quiet'])
  assert.notEqual(projects.find((p) => p.name === 'asks').seenAt, '2026-01-01')
  const [t] = issues['hung/asks']
  assert.deepEqual([t.labels[0], t.labels.length, t.taken, t.prs], ['help wanted', 3, false, 0])
})

test('a site that is down keeps the pictures we already have', async () => {
  globalThis.fetch = async () => new Response('![s](https://example.com/screenshot.png)')
  const page = {
    setContent: async () => {}, evaluate: async () => [1000, 600], close: async () => {},
    context: () => ({ newCDPSession: async () => ({ send: async () => ({ data: Buffer.alloc(9000, 1).toString('base64') }), detach: async () => {} }) }),
  }
  const browser = { newContext: async () => ({ route: async () => {}, on: () => {}, newPage: async () => page, close: async () => {} }) }
  const down = { id: 'a/b', homepage: 'http://127.0.0.1' } // refused, like any site that doesn't answer
  assert.equal(await photograph(browser, down, tmp, { page: true }), null)
  assert.deepEqual(fs.readdirSync(tmp), [], 'nothing was overwritten')
  const first = await photograph(browser, down, tmp)
  assert.equal(first.page, false)
  assert.deepEqual(fs.readdirSync(tmp), ['a__b-card.webp'], 'a new project can still hang with its README picture')
})

test('a cut-off upload is ignored, and only our own files are unpacked', () => {
  const dir = path.join(tmp, 'fetch'), src = path.join(dir, 'src'), bin = path.join(dir, 'bin')
  fs.mkdirSync(path.join(src, 'i'), { recursive: true }); fs.mkdirSync(bin)
  fs.writeFileSync(path.join(src, 'catalog.json'), '{}'); fs.writeFileSync(path.join(src, 'evil.html'), 'x'); fs.writeFileSync(path.join(src, 'i', 'a.webp'), 'x')
  fs.symlinkSync('/etc/hosts', path.join(src, 'i', 'link.webp'))
  execFileSync('tar', ['-cf', path.join(dir, 'good.tar'), '-C', src, '.'])
  fs.writeFileSync(path.join(dir, 'assets.json'), JSON.stringify({ assets: [
    { name: 'older.tar', state: 'uploaded', createdAt: '2026-01-01T00:00:00Z' }, { name: 'good.tar', state: 'uploaded', createdAt: '2026-01-02T00:00:00Z' }, { name: 'cut-off.tar', state: 'starter', createdAt: '2026-01-03T00:00:00Z' },
  ] }))
  // a stand-in for GitHub's command line tool
  fs.writeFileSync(path.join(bin, 'gh'), `#!/usr/bin/env bash
if [ "$2" = view ]; then jq -r "\${@: -1}" "${dir}/assets.json"; exit; fi
while [ $# -gt 0 ]; do case "$1" in -p) name="$2";; -D) to="$2";; esac; shift; done
cp "${dir}/$name" "$to/"
`, { mode: 0o755 })
  const out = execFileSync('bash', [path.resolve('robot/fetch-catalog.sh')], { cwd: dir, env: { ...process.env, PATH: `${bin}:${process.env.PATH}` }, encoding: 'utf8' })
  assert.match(out, /Got good\.tar/)
  assert.deepEqual(fs.readdirSync(path.join(dir, 'public/catalog'), { recursive: true }).sort(), ['catalog.json', 'i', path.join('i', 'a.webp')])
})

test('the robot searches every topic at every level of fame, and only keeps what belongs there', async () => {
  const asked = []
  const item = (full_name, description, topics) => ({ full_name, name: full_name.split('/')[1], owner: { login: full_name.split('/')[0], avatar_url: '' }, description, topics, homepage: 'https://example.com', stargazers_count: 300, created_at: '2020-01-01T00:00:00Z' })
  globalThis.fetch = async (url) => {
    if (!String(url).includes('/search/')) return Response.json({}, { status: 200 })
    const q = new URL(url).searchParams.get('q')
    asked.push(q)
    return Response.json({ items: q.startsWith('topic:personal-finance stars:200..999') ? [item('kind/budget', 'Plan a budget together', ['budgeting']), item('odd/part', 'A framework for budgeting apps', ['budgeting'])] : [] })
  }
  const realTimeout = globalThis.setTimeout
  globalThis.setTimeout = (f, ms, ...a) => realTimeout(f, Math.min(ms, 1), ...a) // the lookups that follow fail on purpose; don't wait for them
  try {
    const { projects } = await collect(200)
    assert.ok(projects.some((p) => p.id === 'kind/budget'))
    assert.ok(!projects.some((p) => p.id === 'odd/part'))
  } finally { globalThis.setTimeout = realTimeout }
  for (const level of ['>5000', '1000..5000', '200..999']) assert.ok(asked.some((q) => q.startsWith(`topic:personal-finance stars:${level}`)), level)
})
