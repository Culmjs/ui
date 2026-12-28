import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
// core's live script is a file of a build, not an export of its index: read it where core keeps it
import { LIVE_PATH, LIVE_SCRIPT } from '../../../node_modules/@culmjs/core/dist/scripts/scriptsMin.js'
import { makePlugin } from '../src/index.ts'
import { SCREEN_KITS } from '../src/blocks/screens.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'

// What a screen does in a browser. (1) As inserted it sends nothing: Enter in the password field and a click on Login post nothing, even when the build has a form address (form mail).
// (2) The connection the guide documents (backends, a liveSources entry with POST, `live` on the form, submit's type): one POST to the declared service, nothing else posted, the password field emptied.
// (3) The password row never draws the link over its label or over the field: in English, Spanish and Greek, in a long label, from 1280 down to 195 px (a 390 px window at 200%).
type Hit = { method: string; url: string; body: string }
const body = (req: IncomingMessage) => new Promise<string>((done) => { let s = ''; req.on('data', (c) => (s += c)); req.on('end', () => done(s)) })
async function listen(handler: (req: IncomingMessage, hits: Hit[]) => Promise<{ status?: number; type?: string; text: string; headers?: Record<string, string> }>): Promise<{ server: Server; port: number; hits: Hit[] }> {
  const hits: Hit[] = []
  const server = createServer(async (req, res) => {
    if (req.url !== '/favicon.ico') hits.push({ method: req.method ?? '', url: req.url ?? '', body: req.method === 'POST' ? await body(req) : '' })
    const r = await handler(req, hits)
    res.writeHead(r.status ?? 200, { 'content-type': r.type ?? 'text/html; charset=utf-8', ...r.headers }).end(r.text)
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  return { server, port: (server.address() as AddressInfo).port, hits }
}
const close = (s: Server) => new Promise<void>((done) => s.close(() => done()))

function compile(style: StyleName, name: string, o: { set?: [string, unknown][]; links?: { form: () => string }; edit?: (root: Node, site: ReturnType<typeof emptySite>) => void } = {}) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  const r = insertBlock(registry, `shadcn.${name}`, 'default', 'x1')
  assert.ok(r.ok)
  let root: Node = r.root
  for (const [k, v] of o.set ?? []) {
    const s = applySetting(registry, root, k, v as never)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  o.edit?.(root, site)
  site.pages[0].root.children = [root]
  const c = compilePage(site, 'home', { registry, ...(o.links ? { links: { page: (s: string) => s, file: () => undefined, ...o.links } } : {}) })
  assert.ok(c.ok, c.ok ? '' : JSON.stringify(c.problems))
  return c.html
}
const find = (root: Node, id: string) => { let hit: Node | undefined; walk(root, (n) => { if (n.id === id) hit = n }); return hit! }

const type = async (page: Page, selector: string, text: string) => {
  await page.eval(`document.querySelector(${JSON.stringify(selector)}).focus()`)
  await page.send('Input.insertText', { text })
}
const enter = async (page: Page) => {
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' })
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

// (1) A form address on the page's own origin (`/mail`: the page's policy, form-action 'self', lets a post there through), so a post that happens is seen. The control case posts, so the test can fail.
const NAMES = Object.keys(SCREEN_KITS)
const fill = async (page: Page) => {
  const n = await page.eval<number>(`document.querySelectorAll('form input:not([tabindex])').length`)
  for (let i = 0; i < n; i++) {
    const t = await page.eval<string>(`document.querySelectorAll('form input:not([tabindex])')[${i}].type`)
    await page.eval(`document.querySelectorAll('form input:not([tabindex])')[${i}].focus()`)
    await page.send('Input.insertText', { text: t === 'email' ? 'a@b.co' : t === 'password' ? 'hunter2' : 'Ada' })
  }
}
const posts = (hits: Hit[]) => hits.filter((h) => h.method === 'POST')
/** Every control that could send the form: each input (Enter) and each button and link in it (a click), every one on a fresh page. */
async function pressEverything(html: string, withForm: (hits: Hit[]) => void) {
  const site = await listen(async () => ({ text: html }))
  const page = await openPage(`http://127.0.0.1:${site.port}/`, 1280, 900)
  try {
    // the old document is marked, so a page still on its way is not taken for the new one
    const load = async () => {
      await page.eval('window.old = true')
      await page.send('Page.navigate', { url: `http://127.0.0.1:${site.port}/` })
      for (let i = 0; !(await page.eval<boolean>(`!window.old && document.readyState === 'complete'`).catch(() => false)); i++) { assert.ok(i < 400, 'the page loads'); await wait(25) }
      await fill(page)
    }
    await load()
    const inputs = await page.eval<number>(`document.querySelectorAll('form input:not([tabindex])').length`)
    const targets = await page.eval<number>(`document.querySelectorAll('form button, form a').length`)
    for (let i = 0; i < inputs; i++) {
      await load()
      await page.eval(`document.querySelectorAll('form input:not([tabindex])')[${i}].focus()`)
      await enter(page)
      await wait(250)
    }
    for (let i = 0; i < targets; i++) {
      await load()
      const [x, y] = await page.eval<[number, number]>(`(() => { const b = document.querySelectorAll('form button, form a')[${i}].getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] })()`)
      await page.click(x, y)
      await wait(250)
    }
    withForm(site.hits)
  } finally {
    await page.close()
    await close(site.server)
  }
}
const MAIL = { form: () => '/mail', passwords: true } as unknown as { form: () => string }
for (const style of STYLES)
  test(`${style}: every screen as inserted sends nothing (Enter in every field, a click on every button and link), with a form address on the page's own origin; the control that posts is seen`, { timeout: 900_000 }, async () => {
    for (const name of NAMES) {
      await pressEverything(compile(style, name, { links: MAIL }), (hits) => assert.deepEqual(posts(hits), [], `${style} ${name}: a post left the page: ${JSON.stringify(posts(hits))}`))
      // the forgot link's address deleted: it is still no submit button
      if (/login-0[1-4]/.test(name))
        await pressEverything(compile(style, name, { links: MAIL, edit: (root) => { delete (find(root, 'x1.forgot').props as { link?: unknown }).link } }), (hits) => assert.deepEqual(posts(hits), [], `${style} ${name} without the forgot address: ${JSON.stringify(posts(hits))}`))
      // the control: the submit made a submit button posts, so the check above could see a post
      await pressEverything(compile(style, name, { links: MAIL, edit: (root) => { (find(root, 'x1.submit').props as { type?: string }).type = 'submit' } }), (hits) => assert.ok(posts(hits).some((h) => h.url === '/mail' && (/-05$/.test(name) || h.body.includes('hunter2'))), `${style} ${name}: the control did not post`))
    }
  })

for (const style of STYLES)
  test(`${style}: the connection the guide documents posts once to the declared service, nothing else, and empties the password`, { timeout: 120_000 }, async () => {
    const cors: Record<string, string> = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'POST' }
    const api = await listen(async (req) => (req.method === 'OPTIONS' ? { status: 204, text: '', headers: cors } : { type: 'application/json', text: '{"ok":true}', headers: cors }))
    const html = compile(style, 'login-01', {
      links: { form: () => `http://127.0.0.1:${api.port}/mail` },
      edit: (root, site) => {
        const form = find(root, 'x1.form') as Node & { live?: unknown }
        form.live = { source: 'login', load: 'submit', send: { email: { field: 'email' }, password: { field: 'password' } } }
        ;(find(root, 'x1.submit').props as { type?: string }).type = 'submit'
        ;(site as unknown as { backends: unknown[]; liveSources: unknown[] }).backends = [{ name: 'auth', url: `http://localhost:${api.port}` }]
        ;(site as unknown as { liveSources: unknown[] }).liveSources = [{ name: 'login', backend: 'auth', path: '/login', method: 'POST' }]
      },
    })
    // the page's live script is a file of the build (`_culm/live.js`): the test serves core's own text of it
    const site = await listen(async (req) => (req.url === `/${LIVE_PATH}` ? { type: 'text/javascript', text: LIVE_SCRIPT } : { text: html }))
    const page = await openPage(`http://127.0.0.1:${site.port}/`, 1280, 900)
    try {
      await type(page, 'input[type=email]', 'a@b.co')
      await type(page, 'input[type=password]', 'hunter2')
      await enter(page)
      await wait(1500)
      const posts = api.hits.filter((h) => h.method === 'POST')
      assert.equal(posts.length, 1, JSON.stringify(api.hits))
      assert.equal(posts[0].url, '/login')
      assert.deepEqual(JSON.parse(posts[0].body), { email: 'a@b.co', password: 'hunter2' })
      assert.deepEqual(site.hits.map((h) => `${h.method} ${h.url}`), ['GET /', `GET /${LIVE_PATH}`], 'the page and its live script were asked for, nothing was posted to the page')
      assert.ok(!api.hits.some((h) => h.url === '/mail'), 'nothing went to the form address')
      assert.equal(await page.eval('location.href'), `http://127.0.0.1:${site.port}/`, 'the page address did not change')
      assert.equal(await page.eval(`document.querySelector('input[type=password]').value`), '', 'the password field is emptied')
    } finally {
      await page.close()
      await Promise.all([close(site.server), close(api.server)])
    }
  })

// ---------------------------------------------------------------- the label row
const CASES: { name: string; set: [string, unknown][] }[] = [
  { name: 'English', set: [] },
  { name: 'Spanish', set: [['passwordLabel', 'Contraseña'], ['forgotLabel', '¿Olvidaste tu contraseña?']] },
  { name: 'German', set: [['passwordLabel', 'Passwort'], ['forgotLabel', 'Passwort vergessen?']] },
  { name: 'Greek', set: [['passwordLabel', 'Κωδικός πρόσβασης'], ['forgotLabel', 'Ξεχάσατε τον κωδικό πρόσβασής σας;']] },
  { name: 'a long label', set: [['passwordLabel', 'Password for your company account']] },
]
const WIDTHS = [1280, 700, 390, 320, 195]
const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

for (const name of ['login-01', 'login-02', 'login-03', 'login-04'])
  test(`${name}: the forgot link and the password label never overlap each other or the field (New York, Nova, Rhea; five languages and lengths; 1280 to 195 px)`, { timeout: 600_000 }, async () => {
    for (const style of STYLES)
      for (const c of CASES) {
        const html = compile(style, name, { set: c.set })
        const site = await listen(async () => ({ text: html }))
        const page = await openPage(`http://127.0.0.1:${site.port}/`, 1280, 900)
        try {
          for (const width of WIDTHS) {
            await page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
            await wait(150)
            const r = await page.eval<{ word: { x: number; y: number; w: number; h: number }; link: { x: number; y: number; w: number; h: number }; input: { x: number; y: number; w: number; h: number } }>(`(() => {
              const box = (e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height } }
              const input = document.querySelector('input[type=password]')
              const row = input.closest('label').previousElementSibling
              return { word: box(row.children[0]), link: box(row.children[1]), input: box(input) }
            })()`)
            const where = `${style} ${name} ${c.name} at ${width} px`
            assert.equal(overlap(r.word, r.link), 0, `${where}: the link overlaps the word`)
            assert.equal(overlap(r.link, r.input), 0, `${where}: the link overlaps the field`)
            assert.ok(r.word.y + r.word.h <= r.input.y + 0.5 && r.link.y + r.link.h <= r.input.y + 0.5, `${where}: the row is above the field`)
            // the field keeps a true accessible name
            assert.ok((await page.eval<string>(`document.querySelector('input[type=password]').getAttribute('aria-label')`)).length > 0)
          }
        } finally {
          await page.close()
          await close(site.server)
        }
      }
  })

test('every screen draws in a browser at 1280, 700 and 390 px without a horizontal scroll', { timeout: 600_000 }, async () => {
  for (const style of STYLES)
    for (const name of Object.keys(SCREEN_KITS)) {
      const html = compile(style, name)
      const site = await listen(async () => ({ text: html }))
      const page = await openPage(`http://127.0.0.1:${site.port}/`, 1280, 900)
      try {
        for (const width of [1280, 700, 390]) {
          await page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
          await wait(100)
          assert.ok(await page.eval<boolean>(`document.documentElement.scrollWidth <= innerWidth`), `${style} ${name} at ${width} px scrolls sideways`)
        }
      } finally {
        await page.close()
        await close(site.server)
      }
    }
})
