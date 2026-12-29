// shadcn.calendar on a site made as `culm init` makes one and built with `culm build`: `culm check` takes it, the script runs under the policy core writes,
// and a form posts what was chosen. CALENDAR_KEEP=1 keeps the site and prints it.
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

function calendar(id: string, look: string, settings: Record<string, unknown>): Node {
  const registry = createRegistry()
  registry.use(ui)
  const inserted = insertBlock(registry, 'shadcn.calendar', look, id)
  assert.ok(inserted.ok)
  let root = inserted.root
  for (const [key, value] of Object.entries(settings)) {
    const set = applySetting(registry, root, key, value as string)
    assert.ok(set.ok, `${key}: ${set.ok ? '' : JSON.stringify(set.problems)}`)
    root = set.root
  }
  return root
}

// the calendar follows the visitor's date: once on a fixed one (a clock set in the page), once on today's
for (const fixed of [true, false])
test(`a built site, ${fixed ? 'January 2026' : 'this month'}: culm check takes the calendar, and its form posts the chosen day and the times`, { timeout: 180_000 }, async () => {
  const now = new Date()
  const day = fixed ? '2026-01-21' : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const site = await kitSite()
  const home = JSON.parse(await readFile(join(site, 'pages/home.json'), 'utf8'))
  home.root.children = [{ id: 'fm1', kind: 'form', name: 'Form', props: { formId: 'booking' }, children: [calendar('cal1', 'time', { posts: 'yes', name: 'day' }), { id: 'send', kind: 'button', name: 'Send', props: { label: 'Send', type: 'submit' } }] }]
  await writeFile(join(site, 'pages/home.json'), JSON.stringify(home))
  const culm = (command: string) => spawnSync('node', [CULM, command], { cwd: site, encoding: 'utf8' })
  const built = culm('build')
  assert.equal(built.status, 0, built.stdout + built.stderr)
  const check = culm('check')
  assert.equal(check.status, 0, `culm check\n${check.stdout}\n${check.stderr.split("\n").filter((l) => !l.includes("(allowed by")).join("\n")}`)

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
  const chrome = await openPage('about:blank', 800, 900)
  try {
    await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
    if (fixed) await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `{ const R = Date; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super('2026-01-12T12:00:00') } static now() { return new R('2026-01-12T12:00:00').getTime() } } }` })
    await chrome.send('Page.navigate', { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/` })
    const until = (expression: string) => retryUntil(async () => assert.ok(await chrome.eval(expression), expression), Date.now() + 10_000, 50)
    await until(`!!document.querySelector('input[type=time]')`)
    const press = async (selector: string) => {
      const r = await chrome.eval<{ x: number; y: number }>(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
      await chrome.click(r.x, r.y)
    }
    await press(`[data-day="${day}"] button`)
    assert.deepEqual(await chrome.eval('window.__bad'), [], 'no error and nothing the policy refused')
    await press('button[type=submit]')
    await retryUntil(async () => assert.equal(posted.length, 1), Date.now() + 10_000, 50)
    const data = new URLSearchParams(posted[0])
    assert.deepEqual([data.get('day'), data.get('day-start'), data.get('day-end')], [day, '10:30:00', '12:30:00'], posted[0])
  } finally {
    await chrome.close()
    server.closeAllConnections()
    server.close()
    if (process.env.CALENDAR_KEEP) console.log('kept', site)
    else await rm(dirname(site), { recursive: true, force: true })
  }
})
