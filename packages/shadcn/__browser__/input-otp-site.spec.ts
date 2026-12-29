// Input OTP on a site made as `culm init` makes one and built with `culm build`, left to right and right to left: `culm check` takes it, nothing
// moves when the module starts, the plain field is the slots' size, the rtl look reads right to left either way, the form look posts.
// SITE_PICS=<dir> saves pictures, light and dark.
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
import { wait } from './popup-behaviour.ts'

const LOOKS = ['default', 'separator', 'four-digits', 'controlled', 'invalid', 'alphanumeric', 'rtl', 'form']
const page = (look: string): Node => {
  const registry = createRegistry()
  registry.use(ui)
  const inserted = insertBlock(registry, 'shadcn.input-otp', look, `o${LOOKS.indexOf(look)}`)
  assert.ok(inserted.ok)
  let node = inserted.root as Node
  if (look === 'separator') {
    // the settings on a built site: more slots, a label
    for (const [key, value] of [['layout', '4+4'], ['label', 'Code']]) {
      const set = applySetting(registry, node, key, value)
      assert.ok(set.ok)
      node = set.root as Node
    }
  }
  return look === 'form' ? node : ({ id: `f${node.id}`, kind: 'form', name: 'Form', props: { formId: `f-${look}` }, children: [node, { id: `send${node.id}`, kind: 'button', name: 'Send', props: { label: 'Send', type: 'submit' } }] } as unknown as Node)
}

for (const dir of ['ltr', 'rtl']) {
  test(`${dir}: a built site checks, nothing moves at start, the rtl look and the form hold`, { timeout: 600_000 }, async () => {
    const site = await kitSite()
    // the form look alone is over a page's 16,000 bytes of css: the line its guide and the README give
    const config = JSON.parse(await readFile(join(site, 'culm.json'), 'utf8'))
    await writeFile(join(site, 'culm.json'), JSON.stringify({ ...config, limits: { css: 24000 } }))
    const home = JSON.parse(await readFile(join(site, 'pages/home.json'), 'utf8'))
    const names = LOOKS.map((l, i) => (i ? l.replace('-', '') : 'home'))
    for (const [i, look] of LOOKS.entries())
      await writeFile(join(site, `pages/${names[i]}.json`), JSON.stringify({ ...home, id: names[i], title: names[i], slug: i ? `/${names[i]}` : '/', inMenu: false, root: { id: `r${i}`, kind: 'column', name: 'Page', style: { base: { padding: [24, 16, 24, 16], align: 'center' } }, children: [page(look)] } }))
    const settings = JSON.parse((await readFile(join(site, 'site.json'), 'utf8')).replace(/^\s*\/\/.*$/gm, ''))
    settings.pages = names.map((n) => `${n}.json`)
    if (dir === 'rtl') settings.languages = [{ code: 'ar', dir: 'rtl' }]
    await writeFile(join(site, 'site.json'), JSON.stringify(settings))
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
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    const chrome = await openPage('about:blank', 1280, 800)
    const until = (expression: string) => retryUntil(async () => assert.ok(await chrome.eval(expression), expression), Date.now() + 15_000, 50)
    const script = (on: boolean) => chrome.send('Emulation.setScriptExecutionDisabled', { value: !on })
    const go = async (path: string) => {
      await chrome.send('Page.navigate', { url: url + path })
      await until(`document.readyState === 'complete' && location.pathname.replace(/\\/$/, '') === '${path.replace(/\/$/, '')}'`)
    }
    const picture = async (name: string) => {
      if (!process.env.SITE_PICS) return
      for (const value of ['light', 'dark']) {
        await chrome.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] })
        await wait(400)
        const clip = await chrome.eval<object>(`(() => { const r = document.querySelector('form').getBoundingClientRect(); return { x: r.x - 12, y: r.y - 12 + scrollY, width: r.width + 24, height: r.height + 24, scale: 1 } })()`)
        const shot = await chrome.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip })
        await writeFile(join(process.env.SITE_PICS, `${dir}-${name}-${value}.png`), Buffer.from(shot.data, 'base64'))
      }
      await chrome.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })
    }
    // everything that keeps its place: every node of the form but the slots, which the script fills, and the box they share with the field
    const places = `JSON.stringify([...document.querySelectorAll('form, form [data-i], form p, form button, form a')].filter((e) => !e.closest('label, [data-s-at]')).map((e) => { const r = e.getBoundingClientRect(); return [e.tagName, r.x, r.y, r.width, r.height] }))`
    const box = (sel: string) => chrome.eval<number[]>(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) })()`)
    try {
      await chrome.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
      for (const [i, look] of LOOKS.entries()) {
        const path = i ? `/${look.replace('-', '')}` : '/'
        await script(false)
        await go(path)
        const before = await chrome.eval<string>(places)
        const field = await box('[data-s-ready] input')
        await picture(`${look}-noscript`)
        await script(true)
        await go(path)
        await until(`!!document.querySelector('[data-s-ready="yes"]')`)
        await wait(300)
        assert.equal(await chrome.eval(places), before, `${look} moved`)
        // the slots and their dashes, from the first's edge to the last's
        const drawn = await chrome.eval<number[]>(`(() => { const r = [...document.querySelectorAll('[data-s-at]')].map((s) => s.getBoundingClientRect()); const left = Math.min(...r.map((b) => b.x)); return [left, r[0].y, Math.max(...r.map((b) => b.right)) - left, r[0].height].map(Math.round) })()`)
        assert.deepEqual(field, drawn, `${look}: the plain field is the slots' size`)
        const xs = await chrome.eval<number[]>(`[...document.querySelectorAll('[data-s-at]')].map((s) => s.getBoundingClientRect().x)`)
        const leftward = dir === 'rtl' || look === 'rtl'
        assert.deepEqual(xs, [...xs].sort((a, b) => (leftward ? b - a : a - b)), `${look}: reading order`)
        // the group's outer corner is rounded at the side it ends on
        const [first, firstRadius] = await chrome.eval<[string, string]>(`(() => { const s = document.querySelector('[data-s-at]'); const c = getComputedStyle(s); const flipped = getComputedStyle(s.parentElement.parentElement).transform !== 'none'; const left = parseFloat(c.borderTopLeftRadius) > 0, right = parseFloat(c.borderTopRightRadius) > 0; return [(left !== flipped) ? 'left' : right || flipped ? 'right' : 'none', c.borderTopLeftRadius] })()`)
        assert.equal(first, leftward ? 'right' : 'left', `${look}: the first slot's round corner (${firstRadius})`)
        const slot = await box('[data-s-at]')
        for (const type of ['mousePressed', 'mouseReleased']) await chrome.send('Input.dispatchMouseEvent', { type, x: slot[0] + 10, y: slot[1] + 10, button: 'left', clickCount: 1 })
        await wait(400)
        await picture(look)
        assert.deepEqual(await chrome.eval('window.__bad'), [], 'no error and nothing the policy refused')
      }
      // a touch: a tap on the first slot puts the caret at the end of the code
      await chrome.send('Emulation.setTouchEmulationEnabled', { enabled: true })
      await go('/form')
      await until(`!!document.querySelector('[data-s-ready="yes"]')`)
      const s = await box('[data-s-at]')
      await chrome.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: s[0] + 10, y: s[1] + 10 }] })
      await chrome.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await until(`document.activeElement === document.querySelector('[data-s-ready] input')`)
      await chrome.send('Input.insertText', { text: '123456' })
      const verify = await box('form button[type=submit]')
      await chrome.click(verify[0] + verify[2] / 2, verify[1] + verify[3] / 2)
      await retryUntil(async () => assert.equal(posted.length, 1), Date.now() + 10_000, 50)
      assert.equal(new URLSearchParams(posted[0]).get('name'), '123456', posted[0])
    } finally {
      await chrome.close()
      server.closeAllConnections()
      server.close()
      if (process.env.SITE_KEEP) console.log('kept', site)
      else await rm(dirname(site), { recursive: true, force: true })
    }
  })
}

// The row starts where its label starts on a site made by `culm init`, whose `centreMaxWidth` centres what has a maximum width: every look, every Slots
// value, a label narrower and wider than the row; and the Slots setting set to the look's own value moves nothing.
const ALL = ['default', 'digits', 'separator', 'pattern', 'disabled', 'controlled', 'invalid', 'four-digits', 'alphanumeric', 'rtl', 'form']
const OWN: Record<string, string> = { default: '6', digits: '6', separator: '2+2+2', pattern: '3+3', disabled: '3+3', controlled: '6', invalid: '2+2+2', 'four-digits': '4', alphanumeric: '3+3', rtl: '6', form: '3+3' }
for (const dir of ['ltr', 'rtl']) {
  test(`${dir}: on a built site the row is in line with its label`, { timeout: 600_000 }, async () => {
    const registry = createRegistry()
    registry.use(ui)
    const block = (look: string, id: string, label: string, layout?: string): Node => {
      const inserted = insertBlock(registry, 'shadcn.input-otp', look, id)
      assert.ok(inserted.ok)
      let node = inserted.root as Node
      for (const [key, value] of [['label', label], ['layout', layout]]) {
        if (value === undefined) continue
        const set = applySetting(registry, node, key!, value)
        assert.ok(set.ok, JSON.stringify(set))
        node = set.root as Node
      }
      return look === 'form' ? node : ({ id: `f${id}`, kind: 'form', name: 'Form', props: { formId: `f-${id}` }, children: [node, { id: `send${id}`, kind: 'button', name: 'Send', props: { label: 'Send', type: 'submit' } }] } as unknown as Node)
    }
    const site = await kitSite()
    try {
      const config = JSON.parse(await readFile(join(site, 'culm.json'), 'utf8'))
      await writeFile(join(site, 'culm.json'), JSON.stringify({ ...config, limits: { css: 60000 } }))
      const home = JSON.parse(await readFile(join(site, 'pages/home.json'), 'utf8'))
      // one page a layout (a page holds 2,000 elements); `own` sets no layout
      const layouts = ['own', '4', '6', '8', '3+3', '2+2+2', '4+4']
      const names = layouts.map((_, i) => (i ? `p${i}` : 'home'))
      for (const [p, layout] of layouts.entries()) {
        const blocks = ALL.flatMap((look, i) => ['Code', 'The six digits we sent to your telephone a minute ago'].map((label, n) => block(look, `b${p}x${i}x${n}`, label, layout === 'own' ? undefined : layout)))
        await writeFile(join(site, `pages/${names[p]}.json`), JSON.stringify({ ...home, id: names[p], title: names[p], slug: p ? `/${names[p]}` : '/', inMenu: false, root: { id: `r${p}`, kind: 'column', name: 'Page', style: { base: { padding: [24, 16, 24, 16] } }, children: blocks } }))
      }
      const settings = JSON.parse((await readFile(join(site, 'site.json'), 'utf8')).replace(/^\s*\/\/.*$/gm, ''))
      settings.pages = names.map((n) => `${n}.json`)
      if (dir === 'rtl') settings.languages = [{ code: 'ar', dir: 'rtl' }]
      await writeFile(join(site, 'site.json'), JSON.stringify(settings))
      const built = spawnSync('node', [CULM, 'build'], { cwd: site, encoding: 'utf8' })
      assert.equal(built.status, 0, built.stdout + built.stderr)
      const chrome = await openPage('about:blank', 1280, 800)
      try {
        const off: string[] = []
        const at: Record<string, number[][]> = {}
        for (const [p, layout] of layouts.entries()) {
          await chrome.send('Page.navigate', { url: `file://${join(site, 'dist', p ? `${names[p]}/index.html` : 'index.html')}` })
          await retryUntil(async () => assert.ok(await chrome.eval(`document.readyState === 'complete' && !!document.querySelector('[data-s-at]')`)), Date.now() + 15_000, 50)
          // no script over file://: the row keeps its place with or without it (the test above)
          const seen = await chrome.eval<{ edge: number; row: number[] }[]>(`[...document.querySelectorAll('[data-s-ready]')].map((s) => { const slots = [...s.querySelectorAll('[data-s-at]')].map((e) => e.getBoundingClientRect()); const label = s.querySelector('p').getBoundingClientRect(); const form = s.closest('form').getBoundingClientRect(); const left = Math.min(...slots.map((r) => r.x)), right = Math.max(...slots.map((r) => r.right)); return { edge: ${dir === 'rtl' ? 'right - label.right' : 'left - label.x'}, row: [left - form.x, right - left, slots.length] } })`)
          assert.equal(seen.length, ALL.length * 2)
          seen.forEach((m, i) => {
            const look = ALL[Math.floor(i / 2)]
            if (Math.abs(m.edge) > 0.5) off.push(`${look} ${layout} ${i % 2 ? 'long' : 'short'} label: ${m.edge}`)
            at[`${look} ${layout} ${i % 2}`] = [m.row.map(Math.round)]
          })
        }
        assert.deepEqual(off, [])
        for (const look of ALL) for (const n of [0, 1]) assert.deepEqual(at[`${look} ${OWN[look]} ${n}`], at[`${look} own ${n}`], `${look}: choosing ${OWN[look]} moves it`)
      } finally {
        await chrome.close()
      }
    } finally {
      await rm(dirname(site), { recursive: true, force: true })
    }
  })
}
