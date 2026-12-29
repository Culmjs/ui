// shadcn.combobox in a real browser, on a `culm init` site built and checked by the CLI: the keys and the pointer, the `form` look's posted value, and each without script.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { openPage, retryUntil, type Page } from '@culmjs/ui-base'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'
import { serveSite } from './serve-site.ts'
import { withBlocks } from './popup-behaviour.ts'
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
      text: list.contains(q('.field')) ? q('.trigger').textContent.trim() : input.value,
      empty: drawn(q('.empty')),
    }
  })()`)

test('shadcn.combobox filters and chooses; without script the list opens', { timeout: 240_000 }, async () => {
  const site = await blocksSite([])
  const file = join(site, 'pages/home.json')
  const doc = JSON.parse(await readFile(file, 'utf8'))
  doc.root.children[0].children = [{ id: 'pair', kind: 'row', name: 'Pair', slot: {}, style: { base: { gap: 16 }, phone: { direction: 'column' } }, children: [block('combobox', 'default', 'x1'), block('combobox', 'popup', 'x2'), block('combobox', 'disabled', 'x3'), block('combobox', 'clear', 'x4'), block('combobox', 'auto-highlight', 'x5'), block('combobox', 'invalid', 'x6')] }]
  await writeFile(file, JSON.stringify(doc))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  execFileSync('node', [CULM, 'check'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const url = `http://127.0.0.1:${server.port}/`
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
    const load = () => page.send('Page.navigate', { url }).then(() => until(`!!document.querySelector('[id$="x1.box"] input')`))
    await page.send('Page.navigate', { url })
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    await until(`!!document.querySelector('[id$="x1.box"] input') && !!document.querySelector('[id$="x2.field"] input')`)
    const all = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro']
    const at = (s: string) => page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('[id$="${s}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)

    // the input look
    await page.eval(`document.querySelector('[id$="x1.box"] input').focus()`)
    assert.equal((await read(page, 'x1')).open, false)
    await press(page, 'ArrowDown')
    await until(`document.querySelector('[id$="x1.list"]').matches(':popover-open')`)
    assert.deepEqual((await read(page, 'x1')).shown, all)
    // the list hangs from the control, not from the chevron that opens it
    await until(`(() => { const r = (n) => document.querySelector('[id$="x1.' + n + '"]').getBoundingClientRect(); return document.querySelector('[id$="x1.list"]').getAnimations().length === 0 && Math.abs(r('list').left - r('box').left) <= 1 && Math.abs(r('list').top - r('box').bottom - 6) <= 1 })()`)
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

    assert.ok(await page.eval(`(() => { const b = document.querySelector('[id$="x1.box"]').getBoundingClientRect(); return document.querySelector('[id$="x1.trigger"]').getBoundingClientRect().left > b.left + b.width / 2 })()`), 'the chevron is at the end of the typed control')

    assert.deepEqual(await page.eval(`[document.querySelector('[id$="x3.box"] input').disabled, document.querySelector('[id$="x3.trigger"]').disabled]`), [true, true])

    // a press on the chevron puts the focus in the input, and typing goes on from there
    await page.eval(`(document.activeElement.blur(), true)`)
    await load()
    const c = await at('x1.trigger')
    await page.click(c.x, c.y)
    await until(`document.activeElement === document.querySelector('[id$="x1.box"] input') && document.querySelector('[id$="x1.list"]').matches(':popover-open')`)
    await page.send('Input.insertText', { text: 're' })
    await press(page, 'ArrowDown')
    assert.equal(await page.eval(`document.getElementById(document.querySelector('[id$="x1.box"] input').getAttribute('aria-activedescendant')).textContent`), 'Remix')
    await press(page, 'Enter')
    // the chosen row is the selected one, and ticked; emptying the field drops the choice
    await press(page, 'ArrowDown')
    await until(`document.querySelector('[id$="x1.list"]').matches(':popover-open')`)
    await press(page, 'ArrowDown')
    assert.deepEqual(await page.eval(`[...document.querySelectorAll('[id$="x1.options"] [role=option]')].filter((e) => e.getAttribute('aria-selected') === 'true').map((e) => e.textContent + ' ' + getComputedStyle(e.lastElementChild).opacity)`), ['Remix 1'])
    await page.eval(`(() => { const i = document.querySelector('[id$="x1.box"] input'); i.value = ''; i.dispatchEvent(new Event('input')) })()`)
    assert.equal(await page.eval(`document.querySelectorAll('[id$="x1.options"] [aria-selected=true]').length`), 0)
    await press(page, 'Escape')

    // the focus is seen: the group's ring
    const ring = () => page.eval<string>(`getComputedStyle(document.querySelector('[id$="x1.box"]')).boxShadow`)
    await page.eval(`(document.activeElement.blur(), true)`)
    await page.hover(1270, 890)
    await new Promise((r) => setTimeout(r, 400))
    const rest = await ring()
    await page.eval(`document.querySelector('[id$="x1.box"] input').focus()`)
    await new Promise((r) => setTimeout(r, 400))
    assert.notEqual(await ring(), rest, 'the focused control has a ring')
    // clear starts chosen, with the X in the chevron's place; the X empties it and the chevron comes back
    const shownOf = `['clear', 'trigger'].map((n) => document.querySelector('[id$="x4.' + n + '"]').getClientRects().length)`
    assert.deepEqual(await page.eval(`[document.querySelector('[id$="x4.box"] input').value, ${shownOf}]`), ['Next.js', [1, 0]])
    const x = await at('x4.clear')
    await page.click(x.x, x.y)
    assert.deepEqual(await page.eval(`[document.querySelector('[id$="x4.box"] input').value, ${shownOf}]`), ['', [0, 1]])
    // auto-highlight marks the first match of what is typed
    await page.eval(`document.querySelector('[id$="x5.box"] input').focus()`)
    await page.send('Input.insertText', { text: 'nu' })
    await until(`!!document.querySelector('[id$="x5.options"] [data-s-cbx=on]')`)
    await press(page, 'Escape')
    // invalid is red in both schemes, and said
    for (const scheme of ['light', 'dark']) {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
      await new Promise((r) => setTimeout(r, 400))
      assert.deepEqual(await page.eval(`(() => { const c = (n) => getComputedStyle(document.querySelector('[id$="' + n + '.box"]')).borderTopColor; return [c('x6') !== c('x1'), document.querySelector('[id$="x6.box"] input').getAttribute('aria-invalid')] })()`), [true, 'true'], scheme)
    }
    await page.send('Emulation.setEmulatedMedia', { features: [] })

    // the popup look: a press opens it, the search has the focus, a press on a row chooses
    const t = await at('x2.trigger')
    await page.click(t.x, t.y)
    await until(`document.activeElement === document.querySelector('[id$="x2.field"] input')`)
    const row = await page.eval<{ x: number; y: number }>(`(() => { const r = [...document.querySelectorAll('[id$="x2.list"] [role=option]')][3].getBoundingClientRect(); return { x: r.x + 20, y: r.y + r.height / 2 } })()`)
    await page.click(row.x, row.y)
    const picked = await read(page, 'x2')
    assert.deepEqual([picked.open, picked.text], [false, 'Brazil'])
    // its button says what it is; ArrowDown opens it; New York's is a Command: a row is marked at open, letters in order match
    assert.deepEqual(await page.eval(`(() => { const b = document.querySelector('[id$="x2.trigger"]'); return [b.getAttribute('role'), b.getAttribute('aria-label'), document.activeElement === b] })()`), ['combobox', 'Select country', true])
    await press(page, 'ArrowDown')
    await until(`document.querySelector('[id$="x2.list"]').matches(':popover-open') && !!document.querySelector('[id$="x2.options"] [data-s-cbx=on]')`)
    await page.send('Input.insertText', { text: 'utd' })
    assert.deepEqual((await read(page, 'x2')).shown, ['United Kingdom', 'United States'])
    await press(page, 'Enter')
    assert.equal((await read(page, 'x2')).text, 'United Kingdom')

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

test('shadcn.combobox multiple: a chip per choice, the list stays, Backspace and the chip’s button take it back', { timeout: 240_000 }, async () => {
  const site = await blocksSite([{ block: 'shadcn.combobox', id: 'm1', look: 'multiple' }, { block: 'shadcn.combobox', id: 'r1', look: 'rtl' }])
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true)` })
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    await until(`!!document.querySelector('[id$="m1.box"] input')`)
    const state = () => page.eval<{ chips: string[]; selected: string[]; open: boolean }>(`({
      chips: [...document.querySelectorAll('[id*="m1.chip"]')].filter((e) => /chip\\d+$/.test(e.id) && e.getClientRects().length).map((e) => e.querySelector("p").textContent),
      selected: [...document.querySelectorAll('[id$="m1.options"] [aria-selected=true]')].map((e) => e.textContent),
      open: document.querySelector('[id$="m1.list"]').matches(':popover-open'),
    })`)
    const click = async (s: string) => {
      const at = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('${s}').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
      await page.click(at.x, at.y)
    }
    assert.deepEqual(await state(), { chips: ['Next.js'], selected: ['Next.js'], open: false })
    const tall = `document.querySelector('[id$="m1.box"]').getBoundingClientRect().height`
    assert.ok((await page.eval<number>(tall)) <= 37, 'the chip and the input share the line')
    await click('[id$="m1.box"] input')
    await until(`document.querySelector('[id$="m1.list"]').matches(':popover-open') && document.querySelector('[id$="m1.list"]').getAnimations().length === 0`)
    // the list is as wide as the control
    assert.ok(await page.eval(`Math.abs(document.querySelector('[id$="m1.list"]').getBoundingClientRect().width - document.querySelector('[id$="m1.box"]').getBoundingClientRect().width) <= 1`))
    await click('[id$="m1.item4"]')
    await click('[id$="m1.item2"]')
    assert.deepEqual(await state(), { chips: ['Next.js', 'Remix', 'SvelteKit'], selected: ['Next.js', 'SvelteKit', 'Remix'], open: true })
    await press(page, 'Backspace')
    assert.deepEqual((await state()).chips, ['Next.js', 'Remix'])
    await click('[id$="m1.chip1x"]')
    assert.deepEqual(await state(), { chips: ['Remix'], selected: ['Remix'], open: false })
    assert.ok(await page.eval(`document.activeElement === document.querySelector('[id$="m1.box"] input')`))

    // the right-to-left look on a left-to-right page: the line reads from the right, in the order of choosing
    const left = (n: string) => page.eval<number>(`document.querySelector('[id$="r1.${n}"]').getBoundingClientRect().left`)
    assert.ok((await left('chip1')) > (await left('field')), 'the chip is right of the input')
    await click('[id$="r1.box"] input')
    await until(`document.querySelector('[id$="r1.list"]').matches(':popover-open') && document.querySelector('[id$="r1.list"]').getAnimations().length === 0`)
    await click('[id$="r1.item3"]')
    assert.ok((await left('chip1')) > (await left('chip3')) && (await left('chip3')) > (await left('field')), 'the next choice stands left of the first')
    assert.equal(await page.eval(`document.querySelector('[id$="r1.box"] input').getAttribute('aria-label')`), 'الفئات')
    assert.deepEqual(await page.eval('window.__bad'), [])
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})

test('shadcn.combobox popover and responsive: the button takes the choice; on a narrow screen the list is a sheet at the bottom', { timeout: 240_000 }, async () => {
  const site = await blocksSite([{ block: 'shadcn.combobox', id: 'p1', look: 'popover' }, { block: 'shadcn.combobox', id: 's1', look: 'responsive' }])
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    const load = async () => {
      await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
      await until(`!!document.querySelector('[id$="p1.field"] input') && !!document.querySelector('[id$="s1.field"] input')`)
    }
    const rect = (s: string) => page.eval<{ left: number; right: number; top: number; bottom: number; width: number }>(`document.querySelector('[id$="${s}"]').getBoundingClientRect().toJSON()`)
    const openList = async (id: string) => {
      await page.eval(`document.querySelector('[id$="${id}.trigger"]').click()`)
      await until(`document.querySelector('[id$="${id}.list"]').matches(':popover-open') && document.querySelector('[id$="${id}.list"]').getAnimations().length === 0`)
    }
    await load()
    await openList('p1')
    assert.ok((await rect('p1.list')).left >= (await rect('p1.trigger')).right, 'beside the button')
    await page.send('Input.insertText', { text: 'prog' })
    await press(page, 'Enter')
    assert.equal(await page.eval(`document.querySelector('[id$="p1.trigger"]').textContent.trim()`), 'In Progress')

    await openList('s1')
    assert.ok((await rect('s1.list')).top >= (await rect('s1.trigger')).bottom, 'wide: under the button')
    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 700, deviceScaleFactor: 1, mobile: false })
    await load()
    await openList('s1')
    const sheet = await rect('s1.list')
    assert.deepEqual([Math.round(sheet.left), Math.round(sheet.width), Math.round(sheet.bottom)], [0, 390, 700], 'narrow: a sheet at the bottom edge')
    await press(page, 'Escape')
    await until(`!document.querySelector('[id$="s1.list"]').matches(':popover-open')`)
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})

test('shadcn.combobox dropdown-menu: the menu’s submenu is the list; the choice goes to the card’s label and closes both', { timeout: 240_000 }, async () => {
  const site = await blocksSite([{ block: 'shadcn.combobox', id: 'd1', look: 'dropdown-menu' }])
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true)` })
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    await until(`!!document.querySelector('[id$="d1.field"] input')`)
    const open = (n: string) => `document.querySelector('[id$="d1.${n}"]').matches(':popover-open')`
    const click = async (n: string) => {
      const at = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('[id$="d1.${n}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
      await page.click(at.x, at.y)
    }
    const settled = (n: string) => until(`${open(n)} && document.querySelector('[id$="d1.${n}"]').getAnimations().length === 0`)
    await click('more')
    await settled('panel')
    await click('trigger')
    await settled('list')
    assert.ok(await page.eval(open('panel')), 'the menu stays open under its submenu')
    await until(`document.activeElement === document.querySelector('[id$="d1.field"] input')`)
    // as live: 220 wide, against the menu's row, which stays lit; no fill on the button to hide its chevron; Delete is red-600
    await settled('list')
    assert.deepEqual(await page.eval(`(() => { const q = (s) => document.querySelector('[id$="d1.' + s + '"]'); const row = q('trigger').parentElement; const l = q('list').getBoundingClientRect(), r = row.getBoundingClientRect(); const clear = (e) => getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)'; return [Math.round(l.width), Math.round(r.left - l.right), Math.round(l.top - r.top), clear(row), clear(q('trigger')), !!row.querySelector('svg'), getComputedStyle(q('tdelete')).color] })()`), [220, 0, 0, false, true, true, 'rgb(220, 38, 38)'])
    await press(page, 'ArrowDown')
    await press(page, 'ArrowDown')
    assert.equal(await page.eval(`document.getElementById(document.querySelector('[id$="d1.field"] input').getAttribute('aria-activedescendant')).textContent`), 'enhancement')
    await press(page, 'Enter')
    assert.deepEqual(await page.eval(`[document.querySelector('[id$="d1.badge"]').textContent, ${open('list')}, ${open('panel')}, document.querySelector('[id$="d1.trigger"]').textContent.trim()]`), ['enhancement', false, false, 'Apply label'])
    assert.deepEqual(await page.eval('window.__bad'), [])
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})

// a right-to-left site is BUILT so: core mirrors the rows at build, and a `dir` written by hand into a built page shows none of that
test('shadcn.combobox and command on a right-to-left site: chevron, chips, clear, check, icons and lists stand right', { timeout: 240_000 }, async () => {
  const looks = ['default', 'clear', 'multiple', 'popup', 'input-group', 'rtl']
  const site = await blocksSite([...looks.map((look, i) => ({ block: 'shadcn.combobox', id: `x${i + 1}`, look })), { block: 'shadcn.command', id: 'k1', look: 'default' }, { block: 'shadcn.command', id: 'k2', look: 'rtl' }])
  const file = join(site, 'site.json')
  const meta = JSON.parse((await readFile(file, 'utf8')).replace(/^\s*\/\/.*$/gm, ''))
  await writeFile(file, JSON.stringify({ ...meta, languages: [{ code: 'ar', dir: 'rtl' }] }))
  await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn'], out: 'dist', limits: { css: 40000, appScripts: 20000 } }))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    await until(`document.documentElement.dir === 'rtl' && !!document.querySelector('[id$="x1.box"] input') && !!document.querySelector('[id$="k1.field"] input')`)
    const rect = (s: string) => page.eval<{ left: number; right: number; width: number }>(`document.querySelector('[id$="${s}"]').getBoundingClientRect().toJSON()`)
    const input = (id: string) => page.eval<{ left: number; right: number }>(`document.querySelector('[id$="${id}.box"] input').getBoundingClientRect().toJSON()`)
    assert.ok((await rect('x1.trigger')).right <= (await input('x1')).left + 1, 'the chevron stands left of the words')
    assert.ok((await rect('x2.clear')).right <= (await input('x2')).left + 1, 'the clear button stands left of the words')
    assert.ok((await rect('x3.chip1')).left >= (await input('x3')).right - 1, 'the chip stands right of the input')
    assert.equal(await page.eval(`getComputedStyle(document.querySelector('[id$="x3.box"] input')).paddingRight`), '0px', 'the words start beside the chip')
    assert.ok((await rect('x3.chip1x')).right <= (await rect('x3.chip1t')).left + 1, 'its cross is at its left end')
    assert.ok((await rect('x5.icon')).left >= (await input('x5')).right - 1, 'the addon icon stands at the right')
    // the right-to-left looks turn their own rows on a left-to-right page: here they must not turn a second time
    const turned = async (when: string) => {
      // a module mounts when its block comes into view
      await page.eval(`document.querySelector('[id$="x6.box"]').scrollIntoView()`)
      await until(`!!document.querySelector('[id$="x6.box"] input')`)
      await page.eval(`document.querySelector('[id$="k2.field"]').scrollIntoView()`)
      await until(`!!document.querySelector('[id$="k2.field"] input')`)
      assert.ok((await rect('x6.chip1x')).right <= (await rect('x6.chip1t')).left + 1, `${when}: the cross is left of the word`)
      assert.equal((await rect('x6.chip1')).right - (await rect('x6.chip1t')).right, 6, `${when}: the chip's inset is right of the word`)
      assert.ok((await rect('k2.glass')).left >= (await rect('k2.ph')).right - 1, `${when}: command's magnifier is at the right`)
      assert.ok((await rect('k2.g1i1c')).left >= (await rect('k2.g1i1t')).right - 1, `${when}: its row icon is at the right`)
    }
    await turned('built rtl')
    for (const id of ['x1', 'x4']) {
      await page.eval(`document.querySelector('[id$="${id}.trigger"]').click()`)
      await until(`document.querySelector('[id$="${id}.list"]').matches(':popover-open') && document.querySelector('[id$="${id}.list"]').getAnimations().length === 0`)
      const list = await rect(`${id}.list`)
      assert.ok(Math.abs(list.right - (await rect(`${id}.box`)).right) <= 1, `${id}: the list hangs from the control's right edge`)
      const row = await rect(`${id}.item2`)
      const check = await rect(`${id}.item2c`)
      const words = await rect(`${id}.item2t`)
      assert.ok(check.right <= words.right && check.left - row.left < 16, `${id}: the check is at the row's left end`)
      await press(page, 'Escape')
    }
    assert.ok((await rect('k1.glass')).left >= (await page.eval<number>(`document.querySelector('[id$="k1.field"] input').getBoundingClientRect().right`)) - 1, 'the magnifier is at the right')
    assert.ok((await rect('k1.g1i1c')).left >= (await rect('k1.g1i1t')).right - 1, 'a row’s icon is at the right')
    assert.ok((await rect('k1.g2i1k')).right <= (await rect('k1.g2i1t')).left + 1, 'its shortcut at the left')
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})

// base-nova's open lists, measured on ui.shadcn.com 2026-12-29: width, height, the first row's place and height, the step, the heading and the rule.
// Each control also stands at its block's left edge on a site that centres max widths.
test('shadcn-nova.combobox: every open list measures as live’s', { timeout: 240_000 }, async () => {
  const control = { r: '10px', head: null, rule: null, step: 28, dy: 6, dx: 0 }
  const want: Record<string, object> = {
    default: { ...control, w: 216, h: 148, row1: [4, 4, 208, 28] },
    popup: { ...control, w: 284, h: 288, row1: [4, 40, 276, 28] },
    groups: { ...control, w: 216, h: 252, row1: [4, 32, 208, 28], head: 28, rule: [0, 204, 216, 1] },
    'custom-items': { ...control, w: 216, h: 252, row1: [4, 4, 208, 47.3], step: 47.3 },
    multiple: { ...control, w: 320, h: 148, row1: [4, 4, 312, 28] },
    // `w-60`, 3 px left of the control, no rule between its groups
    'input-group': { ...control, dx: -3, w: 240, h: 252, row1: [4, 32, 232, 28], head: 28 },
    responsive: { ...control, w: 200, h: 184, row1: [4, 40, 192, 28] },
  }
  const looks = Object.keys(want)
  const site = await blocksSite(looks.map((look, i) => ({ block: 'shadcn.combobox', id: `x${i + 1}`, look })))
  const file = join(site, 'site.json')
  const meta = JSON.parse((await readFile(file, 'utf8')).replace(/^\s*\/\/.*$/gm, ''))
  await writeFile(file, JSON.stringify({ ...meta, centreMaxWidth: true }))
  await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn/nova'], out: 'dist', limits: { css: false, appScripts: 30000 } }))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  // tall enough that no list turns upwards
  const page = await openPage('about:blank', 1280, 2400)
  try {
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    await until(`!!document.querySelector('[id$="x1.box"] input')`)
    for (const [i, look] of looks.entries()) {
      const id = `x${i + 1}`
      await page.eval(`(() => { const t = document.querySelector('[id$="${id}.trigger"]'); (t.getClientRects().length ? t : document.querySelector('[id$="${id}.box"] input')).click() })()`)
      await until(`document.querySelector('[id$="${id}.list"]').matches(':popover-open') && document.querySelector('[id$="${id}.list"]').getAnimations().length === 0`)
      const got = await page.eval(`(() => {
        const q = (s) => document.querySelector('[id$="${id}.' + s + '"]')
        const R = (e) => e.getBoundingClientRect()
        const n = (x) => Math.round(x * 10) / 10
        const list = q('list'), l = R(list), b = R(q('box')), root = R(q('combo') ? q('combo').parentElement : q('box').parentElement)
        const rows = [...list.querySelectorAll('[id]')].filter((e) => /\\.item\\d+$/.test(e.id) && e.getClientRects().length)
        const rel = (e) => [n(R(e).left - l.left), n(R(e).top - l.top), n(R(e).width), n(R(e).height)]
        const head = q('group1l'), rule = q('sep1')
        return { centred: n(b.left - root.left), dx: n(l.left - b.left), dy: n(l.top - b.bottom), w: n(l.width), h: n(l.height), r: getComputedStyle(list).borderRadius, row1: rel(rows[0]), step: n(R(rows[1]).top - R(rows[0]).top), head: head && n(R(head).height), rule: rule && rel(rule) }
      })()`)
      assert.deepEqual(got, { centred: 0, ...want[look] }, look)
      await press(page, 'Escape')
      await until(`!document.querySelector('[id$="${id}.list"]').matches(':popover-open')`)
    }
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})

// a row with a min height shrinks in the list's column unless it is left out: rhea's two-line rows lay over each other
test('shadcn.combobox: no two-line row is squeezed, in any style', { timeout: 240_000 }, async () => {
  for (const style of ['new-york', 'nova', 'rhea'] as const) {
    await withBlocks(style, [{ block: 'shadcn.combobox', id: 'x1', look: 'custom-items' }], {}, async (page) => {
      await page.eval(`document.querySelector('[id$="x1.list"]').showPopover()`)
      assert.deepEqual(await page.eval(`[...document.querySelectorAll('[id$="x1.list"] [id]')].filter((e) => /\\.item\\d+$/.test(e.id) && e.scrollHeight > e.clientHeight).map((e) => e.id)`), [], style)
      assert.equal(await page.eval(`document.querySelector('[id$="x1.item1"]').offsetHeight >= 45`), true, style)
    })
  }
})

test('shadcn.combobox and command: the right-to-left looks on a left-to-right page', { timeout: 240_000 }, async () => {
  await withBlocks('nova', [{ block: 'shadcn.combobox', id: 'x1', look: 'rtl' }], {}, async (page) => {
    const rect = (s: string) => page.eval<{ left: number; right: number }>(`document.querySelector('[id$="${s}"]').getBoundingClientRect().toJSON()`)
    assert.ok((await rect('x1.chip1x')).right <= (await rect('x1.chip1t')).left + 1, 'the cross is left of the word')
    assert.equal((await rect('x1.chip1')).right - (await rect('x1.chip1t')).right, 6, 'the inset is right of the word')
  })
})

test('shadcn.combobox and command: in forced colours the marked row has a line round it', { timeout: 240_000 }, async () => {
  for (const style of ['', '/nova', '/rhea']) {
    const site = await blocksSite([{ block: 'shadcn.command', id: 'k1' }, { block: 'shadcn.combobox', id: 'x1' }])
    await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn' + style], out: 'dist', limits: { css: false, appScripts: 20000 } }))
    execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
    const server = await serveSite(join(site, 'dist'))
    const page = await openPage('about:blank', 1280, 900)
    try {
      await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
      // every option of the block that draws a line one can see
      const lined = (id: string) => page.eval<string[]>(`[...document.querySelectorAll('[id*="${id}."][role=option]')].filter((r) => r.getClientRects().length && getComputedStyle(r).outlineStyle === 'solid' && !getComputedStyle(r).outlineColor.endsWith(', 0)')).map((r) => r.textContent)`)
      for (const [id, field] of [['k1', 'k1.field'], ['x1', 'x1.box']]) {
        const input = `[id$="${field}"] input`
        // an island starts when it comes into view
        await retryUntil(async () => assert.ok(await page.eval(`!!(document.querySelector('[id$="${field}"]')?.scrollIntoView({ block: 'center' }), document.querySelector('${input}'))`), `${style} ${id}`), Date.now() + 15_000)
        await page.eval(`document.querySelector('${input}').focus()`)
        // ArrowDown opens the combobox's list
        await press(page, 'ArrowDown')
        await press(page, 'ArrowDown')
        await retryUntil(async () => assert.ok(await page.eval(`!!document.querySelector('${input}').getAttribute('aria-activedescendant')`), `${style} ${id}: nothing marked`), Date.now() + 5_000)
        const marked = await page.eval<string>(`document.getElementById(document.querySelector('${input}').getAttribute('aria-activedescendant')).textContent`)
        await retryUntil(async () => assert.deepEqual(await lined(id), [marked], `${style} ${id}`), Date.now() + 10_000)
      }
    } finally {
      await page.close()
      await server.close()
      await removeSite(site)
    }
  }
})
