// shadcn.select on a site made as `culm init` makes one and built with `culm build`, under the policy core writes. In a form with a `name` the trigger is a real select:
// without script it works and looks the same to the pixel, with script the drawn list chooses into it, and the form posts, resets and requires it. SELECT_KEEP=1 keeps the site and prints it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { dirname, join } from 'node:path'
import { applySetting, createRegistry, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { openPage, retryUntil } from '@culmjs/ui-base'
import { CULM, kitSite } from '../__tests__/fixture.ts'
import ui from '../src/index.ts'

function select(id: string, settings: Record<string, unknown>): Node {
  const registry = createRegistry()
  registry.use(ui)
  const inserted = insertBlock(registry, 'shadcn.select', 'default', id)
  assert.ok(inserted.ok)
  let root = inserted.root
  for (const [key, value] of Object.entries(settings)) {
    const set = applySetting(registry, root, key, value as string)
    assert.ok(set.ok, `${key}: ${set.ok ? '' : JSON.stringify(set.problems)}`)
    root = set.root
  }
  return root
}

test('a built site: a select in a form is a real select, posts what the drawn list chose, resets and requires it; nothing moves when the module starts', { timeout: 180_000 }, async () => {
  const site = await kitSite()
  const home = JSON.parse(await readFile(join(site, 'pages/home.json'), 'utf8'))
  const blocks = [select('s1', { name: 'fruit', label: 'Fruit', required: true }), select('s2', { name: 'other', value: 'grapes' }), select('s3', { name: 'off', value: 'apple', disabled: true })]
  home.root.children = [{ id: 'fm1', kind: 'form', name: 'Form', props: { formId: 'order' }, children: [{ id: 'wrap', kind: 'column', name: 'Wrap', style: { base: { gap: 16 } }, children: blocks }, { id: 'send', kind: 'button', name: 'Send', props: { label: 'Send', type: 'submit' } }] }]
  await writeFile(join(site, 'pages/home.json'), JSON.stringify(home))
  const culm = (command: string) => spawnSync('node', [CULM, command], { cwd: site, encoding: 'utf8' })
  const built = culm('build')
  assert.equal(built.status, 0, built.stdout + built.stderr)
  const check = culm('check')
  assert.equal(check.status, 0, `culm check\n${check.stdout}\n${check.stderr.split('\n').filter((l) => !l.includes('(allowed by')).join('\n')}`)

  const posted: string[] = []
  const server = createServer(async (req, res) => {
    if (req.method === 'POST') {
      let body = ''
      for await (const part of req) body += part
      posted.push(body)
      return res.writeHead(200, { 'content-type': 'text/html' }).end('sent')
    }
    const path = new URL(req.url!, 'http://x').pathname
    const js = path.endsWith('.js')
    try {
      const body = await readFile(join(site, 'dist', js ? path : join(path, 'index.html')))
      res.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html; charset=utf-8' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`
  const chrome = await openPage('about:blank', 800, 900)
  try {
    await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
    const until = (expression: string) => retryUntil(async () => assert.ok(await chrome.eval(expression), expression), Date.now() + 10_000, 50)
    const load = async (script: boolean) => {
      await chrome.send('Emulation.setScriptExecutionDisabled', { value: !script })
      await chrome.send('Page.navigate', { url: `${url}?${Math.random()}` })
      await until(script ? `!!document.querySelector('select[aria-expanded]')` : `document.readyState === 'complete' && !!document.querySelector('select')`)
      await chrome.eval('document.fonts.ready.then(() => true)')
      // the colours are in transition for 150 ms once the module has run
      await new Promise((r) => setTimeout(r, 600))
      const b = await chrome.eval<{ x: number; y: number; width: number; height: number }>(`(() => { const r = document.querySelector('form').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } })()`)
      return chrome.shot(b)
    }
    const before = await load(false)
    const after = await load(true)
    assert.equal(after, before, 'nothing moves and nothing changes its look when the module starts')

    const at = (selector: string) => chrome.eval<{ x: number; y: number }>(`(() => { const e = ${selector}; const b = e.getBoundingClientRect(); return { x: b.x + Math.min(20, b.width / 2), y: b.y + b.height / 2 } })()`)
    const click = async (selector: string) => { const p = await at(selector); await chrome.click(p.x, p.y) }
    const field = (i: number) => `document.querySelectorAll('select')[${i}]`
    const send = `document.querySelector('button[type=submit]')`
    // required and nothing chosen: the form stays
    await click(send)
    await new Promise((r) => setTimeout(r, 300))
    assert.equal(posted.length, 0)
    // the drawn list chooses into the select
    await click(field(0))
    await until(`document.querySelector('[id$="s1.list"]').matches(':popover-open')`)
    await click(`[...document.querySelectorAll('[id$="s1.panel"] [role=option]')].find((r) => r.textContent === 'Banana')`)
    assert.equal(await chrome.eval(`${field(0)}.value`), 'banana')
    await click(field(1))
    await click(`[...document.querySelectorAll('[id$="s2.panel"] [role=option]')].find((r) => r.textContent === 'Apple')`)
    assert.equal(await chrome.eval(`${field(1)}.value`), 'apple')
    await chrome.eval(`document.querySelector('form').reset()`)
    await until(`[...document.querySelectorAll('select')].map((s) => s.value).join() === ',grapes,apple'`)
    // and the list follows the reset
    await click(field(1))
    assert.equal(await chrome.eval(`document.querySelector('[id$="s2.panel"] [aria-selected=true]').textContent`), 'Grapes')
    await chrome.key('Escape', 'Escape', 27)
    await click(field(0))
    await click(`[...document.querySelectorAll('[id$="s1.panel"] [role=option]')].find((r) => r.textContent === 'Blueberry')`)
    assert.deepEqual(await chrome.eval('window.__bad'), [], 'no error and nothing the policy refused')
    await click(send)
    await retryUntil(async () => assert.equal(posted.length, 1), Date.now() + 10_000, 50)
    const data = new URLSearchParams(posted[0])
    assert.deepEqual([data.get('fruit'), data.get('other'), data.get('off')], ['blueberry', 'grapes', null], posted[0])
    // the block taken off the page while its list is open: the select, a button for that time, is itself again
    await load(true)
    await click(field(0))
    await until(`${field(0)}.getAttribute('role') === 'button'`)
    await chrome.eval(`window.__s = ${field(0)}; document.querySelector('[data-i="shadcn-select"]').remove()`)
    await until(`window.__s.getAttribute('role') === null && document.documentElement.style.overflow === ''`)
  } finally {
    await chrome.close()
    server.closeAllConnections()
    server.close()
    if (process.env.SELECT_KEEP) console.log('kept', site)
    else await rm(dirname(site), { recursive: true, force: true })
  }
})

test('a built site: a page changed in place while a list is open leaves the page free to scroll', { timeout: 180_000 }, async () => {
  const site = await kitSite()
  const home = JSON.parse(await readFile(join(site, 'pages/home.json'), 'utf8'))
  home.root.children = [select('s1', {})]
  await writeFile(join(site, 'pages/home.json'), JSON.stringify(home))
  await writeFile(join(site, 'pages/two.json'), JSON.stringify({ ...home, id: 'two', title: 'Two', slug: '/two', root: { ...home.root, id: 'tworoot', children: [select('s2', {})] } }))
  const file = join(site, 'site.json')
  const doc = JSON.parse((await readFile(file, 'utf8')).replace(/^\s*\/\/.*$/gm, ''))
  await writeFile(file, JSON.stringify({ ...doc, navigation: 'swap', pages: [...doc.pages, 'two.json'] }))
  const build = () => spawnSync('node', [CULM, 'build'], { cwd: site, encoding: 'utf8' })
  // the README's line (select-script-budget): a site that changes pages in place raises the script limit
  const refused = build()
  assert.match(refused.stdout + refused.stderr, /RESOURCE_LIMIT_EXCEEDED appScripts is \d+, the ceiling is 12073/)
  const config = join(site, 'culm.json')
  await writeFile(config, JSON.stringify({ ...JSON.parse((await readFile(config, 'utf8')).replace(/^\s*\/\/.*$/gm, '')), limits: { appScripts: 13500 } }))
  const built = build()
  assert.equal(built.status, 0, built.stdout + built.stderr)
  const server = createServer(async (req, res) => {
    const path = new URL(req.url!, 'http://x').pathname
    const file = /\.\w+$/.test(path) ? path : join(path, 'index.html')
    try {
      const body = await readFile(join(site, 'dist', file))
      res.writeHead(200, { 'content-type': file.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const chrome = await openPage(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`, 800, 600)
  try {
    const until = (expression: string) => retryUntil(async () => assert.ok(await chrome.eval(expression), expression), Date.now() + 10_000, 50)
    const open = async (id: string) => {
      await until(`!!document.querySelector('[id$="${id}.btn"][aria-expanded]')`)
      // a block put anew is mounted a moment later: press until it answers
      await until(`(document.documentElement.style.overflow === 'hidden') || (document.querySelector('[id$="${id}.btn"]').click(), false)`)
    }
    await chrome.eval('window.__same = true')
    await open('s1')
    // the list's own layer takes every press: a script, or the Back button, changes the page under it
    await chrome.eval(`document.querySelector('a[href="/two"]').click()`)
    await until(`!!document.querySelector('[id$="s2.btn"]')`)
    assert.equal(await chrome.eval('window.__same'), true, 'the page changed in place')
    await until(`document.documentElement.style.overflow === ''`)
    // and the next Select locks and frees it
    await open('s2')
    await chrome.key('Escape', 'Escape', 27)
    await until(`document.documentElement.style.overflow === ''`)
    // the block taken out, or put anew in its place, while its list is open
    await open('s2')
    await chrome.eval(`(() => { const e = document.querySelector('[data-i="shadcn-select"]'), copy = e.cloneNode(true); copy.querySelector('[popover]').lastElementChild.remove(); e.replaceWith(copy) })()`)
    await until(`document.documentElement.style.overflow === ''`)
    await open('s2')
    await chrome.eval(`document.querySelector('[data-i="shadcn-select"]').remove()`)
    await until(`document.documentElement.style.overflow === ''`)
  } finally {
    await chrome.close()
    server.closeAllConnections()
    server.close()
    await rm(dirname(site), { recursive: true, force: true })
  }
})
