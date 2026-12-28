// shadcn.combobox in a real browser, on a `culm init` site built and checked by the CLI: the keys and the pointer, the `form` look's posted value, and each without script.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { openPage, retryUntil, type Page } from '@culmjs/ui-base'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'
import { serveSite } from './serve-site.ts'
import { readFile, writeFile } from 'node:fs/promises'
import { createRegistry, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const block = (name: string, look: string, id: string) => {
  const r = insertBlock(registry, `shadcn.${name}`, look, id)
  assert.ok(r.ok)
  return r.root
}

const KEYS: Record<string, number> = { ArrowDown: 40, ArrowUp: 38, Enter: 13, Escape: 27 }
const press = (page: Page, key: string) => page.key(key, key, KEYS[key])

const read = (page: Page, id: string) =>
  page.eval<{ open: boolean; shown: string[]; text: string; empty: boolean }>(`(() => {
    const q = (s) => document.querySelector('[id$="${id}' + s + '"]')
    const list = q('.list'), input = document.querySelector('[id$="${id}.field"] input, [id$="${id}.box"] input')
    const drawn = (e) => e.getClientRects().length > 0
    return {
      open: list.matches(':popover-open'),
      shown: [...list.querySelectorAll('[role=option]')].filter(drawn).map((e) => e.textContent),
      text: q('.field') ? q('.trigger').textContent.trim() : input.value,
      empty: drawn(q('.empty')),
    }
  })()`)

test('shadcn.combobox filters and chooses; without script the list opens', { timeout: 240_000 }, async () => {
  const site = await blocksSite([])
  const file = join(site, 'pages/home.json')
  const doc = JSON.parse(await readFile(file, 'utf8'))
  doc.root.children[0].children = [{ id: 'pair', kind: 'row', name: 'Pair', slot: {}, style: { base: { gap: 16 }, phone: { direction: 'column' } }, children: [block('combobox', 'default', 'x1'), block('combobox', 'popup', 'x2'), block('combobox', 'disabled', 'x3')] }]
  await writeFile(file, JSON.stringify(doc))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  execFileSync('node', [CULM, 'check'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const url = `http://127.0.0.1:${server.port}/`
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
    await page.send('Page.navigate', { url })
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    await until(`!!document.querySelector('[id$="x1.box"] input') && !!document.querySelector('[id$="x2.field"] input')`)
    const all = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro']

    // the input look
    await page.eval(`document.querySelector('[id$="x1.box"] input').focus()`)
    assert.equal((await read(page, 'x1')).open, false)
    await press(page, 'ArrowDown')
    await until(`document.querySelector('[id$="x1.list"]').matches(':popover-open')`)
    assert.deepEqual((await read(page, 'x1')).shown, all)
    await page.send('Input.insertText', { text: 'x' })
    assert.deepEqual((await read(page, 'x1')).shown, ['Next.js', 'Nuxt.js', 'Remix'])
    await page.send('Input.insertText', { text: 'zz' })
    assert.equal((await read(page, 'x1')).empty, true)
    await page.eval(`(() => { const i = document.querySelector('[id$="x1.box"] input'); i.value = 'ast'; i.dispatchEvent(new Event('input')) })()`)
    assert.deepEqual((await read(page, 'x1')).shown, ['Astro'])
    await press(page, 'ArrowDown')
    await press(page, 'Enter')
    const chosen = await read(page, 'x1')
    assert.deepEqual([chosen.open, chosen.text], [false, 'Astro'])

    assert.ok(await page.eval(`(() => { const b = document.querySelector('[id$="x1.trigger"]'); return b.querySelector('svg').getBoundingClientRect().left > b.getBoundingClientRect().left + b.offsetWidth / 2 })()`), 'the chevron is at the end of the typed control')

    assert.deepEqual(await page.eval(`[document.querySelector('[id$="x3.box"] input').disabled, document.querySelector('[id$="x3.trigger"]').disabled]`), [true, true])

    // the popup look: a press opens it, the search has the focus, a press on a row chooses
    const at = (s: string) => page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('[id$="${s}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
    const t = await at('x2.trigger')
    await page.click(t.x, t.y)
    await until(`document.activeElement === document.querySelector('[id$="x2.field"] input')`)
    const row = await page.eval<{ x: number; y: number }>(`(() => { const r = [...document.querySelectorAll('[id$="x2.list"] [role=option]')][3].getBoundingClientRect(); return { x: r.x + 20, y: r.y + r.height / 2 } })()`)
    await page.click(row.x, row.y)
    const picked = await read(page, 'x2')
    assert.deepEqual([picked.open, picked.text], [false, 'Remix'])

    assert.deepEqual(await page.eval('window.__bad'), [])

    await page.send('Emulation.setScriptExecutionDisabled', { value: true })
    await page.send('Page.navigate', { url })
    await until(`document.readyState === 'complete' && !!document.querySelector('[id$="x1.trigger"]')`)
    assert.equal(await page.eval(`document.querySelectorAll('input[role=combobox]').length`), 0)
    const b = await at('x1.trigger')
    await page.click(b.x, b.y)
    assert.equal(await page.eval(`document.querySelector('[id$="x1.list"]').matches(':popover-open') && document.querySelectorAll('[id$="x1.options"] [id*=".item"]').length > 4`), true)
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})

/** where the named parts are drawn */
const places = (page: Page, names: string[]) => page.eval<number[][]>(`${JSON.stringify(names)}.map((n) => { const r = document.querySelector(n).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) })`)

test('shadcn.combobox form look posts, is required and resets; nothing moves when the module starts; a site\'s own rows work', { timeout: 240_000 }, async () => {
  const site = await blocksSite([])
  const file = join(site, 'pages/home.json')
  const doc = JSON.parse(await readFile(file, 'utf8'))
  const combo = block('combobox', 'form', 'f1') as never as { children: { children: { children: { props: Record<string, unknown> }[] }[] }[] }
  combo.children[0].children[0].children[0].props.required = true
  const form = block('form', 'signup', 'fm')
  form.children = [combo as never, { id: 'send', kind: 'button', name: 'Send', slot: {}, props: { label: 'Send', type: 'submit' } } as never]
  // another site's rows: its own words, and more of them than the list is high
  const own = block('combobox', 'default', 'o1') as never as { children: { children: { id: string; children: unknown[] }[] }[] }
  const list = own.children[0].children.find((n) => n.id.endsWith('.list'))!.children[0] as { children: { id: string; children: { id: string; props: unknown }[] }[] }
  const [empty, row] = list.children
  list.children = [empty, ...Array.from({ length: 12 }, (_, n) => {
    const copy = structuredClone(row)
    copy.id = `o1.own${n}`
    copy.children.forEach((c, i) => (c.id = `o1.own${n}c${i}`))
    copy.children[0].props = { level: 'p', runs: [{ text: n === 11 ? 'Zürich' : `City ${n}` }] }
    return copy
  })]
  doc.root.children[0].children = [{ id: 'pair', kind: 'column', name: 'Pair', slot: {}, children: [form, own] }]
  await writeFile(file, JSON.stringify(doc))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const url = `http://127.0.0.1:${server.port}/`
  const page = await openPage('about:blank', 1280, 900)
  try {
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    const centre = (s: string) => page.eval<{ x: number; y: number }>(`(() => { const e = document.querySelector('${s}'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
    const press_ = async (s: string) => { const p = await centre(s); await page.click(p.x, p.y) }
    const INPUT = '[id$="f1.box"] input'
    const still = ['[id$="f1.value"] label, label[id$="f1.value"], form label:has(select)', 'form button[type=submit]', '[id$="o1.trigger"]']
    const fresh = async (script: boolean) => {
      await page.send('Emulation.setScriptExecutionDisabled', { value: !script })
      await page.send('Page.navigate', { url })
      await until(script ? `!!document.querySelector('[id$="f1.box"] input') && !!document.querySelector('[id$="o1.box"] input')` : `document.readyState === 'complete' && !!document.querySelector('select')`)
    }

    // without script: the select is the control, and it posts
    await fresh(false)
    assert.equal(await page.eval(`document.querySelector('[id$="f1.box"]').getClientRects().length`), 0)
    const before = await places(page, ['select', ...still])
    await page.eval(`document.querySelector('select').value = 'remix'`)
    await press_('form button[type=submit]')
    await retryUntil(async () => assert.equal(server.posts.length, 1), Date.now() + 10_000, 50)
    assert.equal(new URLSearchParams(server.posts[0]).get('subject'), 'remix')

    await fresh(true)
    // the control lies where the select was, and nothing around it moved
    assert.deepEqual(await places(page, ['[id$="f1.box"]', ...still]), before)

    // required and empty: nothing is sent, and the browser's message is on the select, which lies under the control
    await press_('form button[type=submit]')
    assert.deepEqual(await page.eval(`(() => { const s = document.querySelector('select'); return [document.activeElement === s, s.validity.valueMissing, s.validationMessage.length > 0] })()`), [true, true, true])
    assert.deepEqual(await places(page, ['select']), await places(page, ['[id$="f1.box"]']))
    assert.equal(server.posts.length, 1)

    assert.equal(await page.eval(`(() => { const i = document.querySelector('${INPUT}'); return getComputedStyle(i).color === getComputedStyle(document.querySelector('[id$="f1.options"] [role=option]')).color && getComputedStyle(i).fontWeight })()`), '400', 'typed words are in the text colour, not the chevron\'s')

    // by the pointer
    await press_(INPUT)
    await until(`document.querySelector('[id$="f1.list"]').matches(':popover-open')`)
    await press_('[id$="f1.options"] [role=option]:nth-of-type(3)')
    assert.deepEqual(await page.eval(`[document.querySelector('select').value, document.querySelector('${INPUT}').value]`), ['nuxt.js', 'Nuxt.js'])
    await page.eval(`document.querySelector('form').reset()`)
    await until(`document.querySelector('${INPUT}').value === '' && document.querySelector('select').value === ''`)
    // the module reads the select a task after the reset, which a loaded machine may run late
    await new Promise((r) => setTimeout(r, 500))

    // by the keys, then sent
    await page.eval(`document.querySelector('${INPUT}').focus()`)
    await page.send('Input.insertText', { text: 'ast' })
    await until(`document.querySelector('[id$="f1.list"]').matches(':popover-open')`)
    await press(page, 'ArrowDown')
    await press(page, 'Enter')
    assert.equal(await page.eval(`document.querySelector('select').value`), 'astro')
    await press_('form button[type=submit]')
    await retryUntil(async () => assert.equal(server.posts.length, 2), Date.now() + 10_000, 50)
    assert.equal(new URLSearchParams(server.posts[1]).get('subject'), 'astro')

    // the site's own rows: found by their words, walked to the last, the list scrolling to it
    await fresh(true)
    await page.eval(`document.querySelector('[id$="o1.box"] input').focus()`)
    await press(page, 'ArrowDown')
    await until(`document.querySelector('[id$="o1.list"]').matches(':popover-open')`)
    for (let n = 0; n < 12; n++) await press(page, 'ArrowDown')
    const active = `document.getElementById(document.querySelector('[id$="o1.box"] input').getAttribute('aria-activedescendant'))`
    assert.equal(await page.eval(`${active}.textContent`), 'Zürich')
    assert.ok(await page.eval(`(() => { const r = ${active}.getBoundingClientRect(), l = document.querySelector('[id$="o1.options"]').getBoundingClientRect(); return r.bottom <= l.bottom + 1 && r.top >= l.top })()`), 'the active row is in view')
    // forced colours drop the accent fill: the outline stays
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
    assert.deepEqual(await page.eval(`(() => { const s = getComputedStyle(${active}); return [s.outlineStyle, /, 0[)]$/.test(s.outlineColor)] })()`), ['solid', false])
    await page.send('Emulation.setEmulatedMedia', { features: [] })
    await page.send('Input.insertText', { text: 'zür' })
    assert.equal(await page.eval(`[...document.querySelectorAll('[id$="o1.options"] [role=option]')].filter((e) => e.getClientRects().length).map((e) => e.textContent).join()`), 'Zürich')
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})
