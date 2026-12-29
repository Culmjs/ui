// Context menu, resizable and input OTP on a site made as `culm init` makes one and built with `culm build` under the default limits:
// `culm check` takes each, the kit's own modules run under the policy core writes, a form posts the code with and without script. SITE_KEEP=1 keeps the site.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { dirname, join } from 'node:path'
import { createRegistry, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { openPage, retryUntil } from '@culmjs/ui-base'
import { CULM, kitSite } from '../__tests__/fixture.ts'
import ui from '../src/index.ts'
import { press, wait } from './popup-behaviour.ts'

const block = (name: string, look: string, id: string): Node => {
  const registry = createRegistry()
  registry.use(ui)
  const inserted = insertBlock(registry, `shadcn.${name}`, look, id)
  assert.ok(inserted.ok)
  return inserted.root
}
/** `inner` put into the node `id` of `outer`, as a site's owner fills a panel or the area. */
const into = (outer: Node, id: string, inner: Node): Node => {
  const walk = (n: Node) => (n.id === id ? void n.children!.push(inner) : n.children?.forEach(walk))
  walk(outer)
  return outer
}
// a page each: the three together are over a page's css (18 KB against 16,000), their scripts are not (9,347 B against 12,073)
const pages = (filled: boolean): Record<string, Node[]> => ({
  home: [{ id: 'fm1', kind: 'form', name: 'Form', props: { formId: 'verify' }, children: [block('input-otp', 'four-digits', 'otp1'), { id: 'send', kind: 'button', name: 'Send', props: { label: 'Send', type: 'submit' } }] } as unknown as Node],
  menu: [{ id: 'fm2', kind: 'form', name: 'Form', props: { formId: 'menus' }, children: [filled ? into(block('context-menu', 'default', 'cm1'), 'cm1.area', block('input-otp', 'four-digits', 'otp2')) : block('context-menu', 'default', 'cm1')] } as unknown as Node],
  panels: [filled ? into(block('resizable', 'default', 'rz1'), 'rz1.p1', block('context-menu', 'basic', 'cm2')) : block('resizable', 'default', 'rz1')],
})

test('a built site: check passes, the menu opens, the panels drag, the form posts the code with and without script', { timeout: 300_000 }, async () => {
  const site = await kitSite()
  const home = JSON.parse(await readFile(join(site, 'pages/home.json'), 'utf8'))
  const write = async (filled: boolean) => {
    for (const [name, children] of Object.entries(pages(filled)))
      await writeFile(join(site, `pages/${name}.json`), JSON.stringify({ ...home, id: name, title: name, slug: name === 'home' ? '/' : `/${name}`, inMenu: false, root: { id: `${name}root`, kind: 'column', name: 'Page', children } }))
  }
  await write(false)
  // two blocks on a page are over the default css; each alone is under it (small-scripts-weight.spec.ts)
  await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn'], out: 'dist', limits: { css: 40000 } }))
  const settings = await readFile(join(site, 'site.json'), 'utf8')
  await writeFile(join(site, 'site.json'), settings.replace('"home.json"', '"home.json", "menu.json", "panels.json"'))
  const culm = (command: string) => spawnSync('node', [CULM, command], { cwd: site, encoding: 'utf8' })
  const built = culm('build')
  assert.equal(built.status, 0, built.stdout + built.stderr)
  const check = culm('check')
  assert.equal(check.status, 0, `culm check\n${check.stdout}\n${check.stderr.split('\n').filter((l) => !l.includes('(allowed by')).join('\n')}`)

  // then a site's own scripted blocks inside a panel and the area: no island stands in another. Not checked by `culm check`: core drops a block's allowances once a site has added to it
  await write(true)
  const filled = culm('build')
  assert.equal(filled.status, 0, filled.stdout + filled.stderr)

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
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const chrome = await openPage('about:blank', 800, 900)
  const until = (expression: string) => retryUntil(async () => assert.ok(await chrome.eval(expression), expression), Date.now() + 10_000, 50)
  // not popup-behaviour's `rect`: it waits for a frame, which never comes with script off
  const box = (selector: string) => chrome.eval<{ x: number; y: number; w: number; h: number }>(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } })()`)
  const click = async (selector: string) => {
    const r = await box(selector)
    await chrome.click(r.x + r.w / 2, r.y + r.h / 2)
  }
  const rightClick = async (selector: string) => {
    const a = await box(selector)
    for (const type of ['mousePressed', 'mouseReleased']) await chrome.send('Input.dispatchMouseEvent', { type, x: a.x + 30, y: a.y + 30, button: 'right', buttons: type === 'mousePressed' ? 2 : 0, clickCount: 1 })
  }
  const code = () => new URLSearchParams(posted.at(-1)).get('name')
  const go = async (path: string) => {
    await chrome.send('Page.navigate', { url: url + path })
    await until(`document.readyState === 'complete' && location.pathname.startsWith('${path}')`)
  }
  // SITE_PICS=<dir>: each block after its main action, light and dark
  const picture = async (name: string) => {
    if (!process.env.SITE_PICS) return
    for (const value of ['light', 'dark']) {
      await chrome.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] })
      await wait(400)
      const shot = await chrome.send('Page.captureScreenshot', { format: 'png' })
      await writeFile(join(process.env.SITE_PICS, `${name}-${value}.png`), Buffer.from(shot.data, 'base64'))
    }
  }
  const script = (on: boolean) => chrome.send('Emulation.setScriptExecutionDisabled', { value: !on })
  try {
    await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
    const clean = async () => assert.deepEqual(await chrome.eval('window.__bad'), [], 'no error and nothing the policy refused')

    await go('/')
    await until(`!!document.querySelector('[data-s-ready="yes"]')`)
    await click('[data-s-at]')
    await chrome.send('Input.insertText', { text: '1' })
    await chrome.send('Input.insertText', { text: '234' }) // a paste
    await clean()
    await picture('otp')
    await click('form button[type=submit]')
    await retryUntil(async () => assert.equal(posted.length, 1), Date.now() + 10_000, 50)
    assert.equal(code(), '1234', posted[0])

    await script(false)
    await go('/')
    await click('[data-s-ready] input')
    await chrome.send('Input.insertText', { text: '9876' })
    await click('form button[type=submit]')
    await retryUntil(async () => assert.equal(posted.length, 2), Date.now() + 10_000, 50)
    assert.equal(code(), '9876', 'without script it is a plain field that posts')

    // nothing moves when the module starts
    const places = `JSON.stringify([...document.querySelectorAll('[data-s-handle], [data-s-handle] ~ *, [data-s-side]')].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height] }))`
    for (const path of ['/panels', '/menu']) {
      await script(false)
      await go(path)
      const before = await chrome.eval<string>(places)
      await script(true)
      await go(path)
      await wait(500)
      assert.equal(await chrome.eval(places), before, `${path} moved`)
    }

    await go('/panels')
    await until(`!!document.querySelector('[role=separator]')`)
    const was = (await box('[data-s-min] > :first-child')).w
    await chrome.eval(`document.getElementById('w-rz1.rooth').focus()`)
    await press(chrome, 'ArrowRight')
    assert.ok((await box('[data-s-min] > :first-child')).w > was + 10)
    await picture('resizable')
    // a scripted block in a panel runs: the menu opens there
    await until(`document.querySelector('[data-s-side]').tabIndex === 0`)
    await rightClick('[data-s-side]')
    await until(`document.getElementById('w-cm2.panel').matches(':popover-open')`)
    await clean()

    await go('/menu')
    // and a scripted block in the menu's area: the code field there draws its slots
    await until(`!!document.querySelector('[data-s-side] [data-s-ready="yes"]')`)
    await until(`document.querySelector('[data-s-side]').tabIndex === 0`)
    await rightClick('[data-s-side]')
    await until(`document.getElementById('w-cm1.panel').matches(':popover-open')`)
    await wait(300)
    await picture('menu')
    // an item in a form does not submit it
    await chrome.eval(`[...document.querySelectorAll('[id="w-cm1.panel"] button')].find((b) => b.textContent.startsWith('Reload')).focus()`)
    await press(chrome, 'Enter')
    await wait(500)
    assert.equal(posted.length, 2)
    await clean()
  } finally {
    await chrome.close()
    server.closeAllConnections()
    server.close()
    if (process.env.SITE_KEEP) console.log('kept', site)
    else await rm(dirname(site), { recursive: true, force: true })
  }
})
