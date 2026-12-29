// shadcn.command in a real browser, on a `culm init` site built and checked by the CLI (so under core's policy): cmdk's keyboard model with real
// keys and pointer, what an item runs, the dialog and its ⌘J, and the list without script.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { walk, applySetting, createRegistry, insertBlock, type Node } from '@culmjs/core'
import { openPage, retryUntil, type Page } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'
import { serveSite } from './serve-site.ts'

const registry = createRegistry()
registry.use(ui)
const block = (look: string, id: string): Node => {
  const r = insertBlock(registry, 'shadcn.command', look, id)
  assert.ok(r.ok)
  return r.root
}
const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : n.children?.map((c) => find(c, id)).find(Boolean))

/** A site with the inline command and the dialog look as inserted, which `culm check` passes; then the same with a link and a state on two items. */
async function commandSite() {
  const site = await blocksSite([])
  const file = join(site, 'pages/home.json')
  const page = JSON.parse(await readFile(file, 'utf8'))
  const write = async (inline: Node, ...more: Node[]) => {
    page.root.children[0].children = [inline, block('dialog', 'x2'), ...more]
    await writeFile(file, JSON.stringify(page))
    execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  }
  await write(block('default', 'x1'))
  execFileSync('node', [CULM, 'check'], { cwd: site, stdio: 'pipe' })
  const inline = block('default', 'x1')
  find(inline, 'x1.g1i1')!.props = { link: { url: 'https://example.com/calendar' } }
  find(inline, 'x1.g1i2')!.children![1] = { id: 'x1.g1i2t', kind: 'button', name: 'Label', slot: {}, props: { label: 'Search Emoji' }, on: [{ on: 'click', do: { set: 'picked', to: 'on' } }], style: { base: { width: 'fill', justify: 'start', minHeight: { n: 24, unit: 'px' } } } } as never
  inline.state!.push({ name: 'picked', values: ['off', 'on'], initial: 'off' } as never)
  find(inline, 'x1.g2h')!.style!.when = [{ state: 'picked', is: 'on', decl: { color: '#ff0000' } }] as never
    // a long list, with a site's own words: one holds the letters of "red" only in order, one holds the word
    const long = block('scrollable', 'x3')
    find(long, 'x3.g1i1t')!.props = { level: 'p', runs: [{ text: 'A very long command name' }] } as never
    find(long, 'x3.g1i2t')!.props = { level: 'p', runs: [{ text: 'Red' }] } as never
  await write(inline, long)
  return site
}

const KEYS: Record<string, number> = { ArrowDown: 40, ArrowUp: 38, Home: 36, End: 35, Enter: 13, Escape: 27 }
const press = (page: Page, key: string) => page.key(key, key, KEYS[key])
const type = (page: Page, text: string) => page.send('Input.insertText', { text })

/** The words of the drawn options of the command `id`, and of the active one. */
const read = (page: Page, id: string) =>
  page.eval<{ shown: string[]; active: string; empty: boolean; seps: number; headings: string[] }>(`(() => {
    const root = document.querySelector('[id$="${id}.list"]')
    const drawn = (e) => e.getClientRects().length > 0
    const input = document.querySelector('[id$="${id}.field"] input')
    const at = input.getAttribute('aria-activedescendant')
    return {
      shown: [...root.querySelectorAll('[role=option]')].filter(drawn).map((e) => e.querySelector('[id$="t"]').textContent),
      active: at ? document.getElementById(at).querySelector('[id$="t"]').textContent : '',
      empty: drawn(root.querySelector('[id$=".empty"]')),
      seps: [...root.querySelectorAll('[aria-hidden=true][id*=".sep"]')].filter(drawn).length,
      headings: [...root.querySelectorAll('[role=group] > :first-child')].filter(drawn).map((e) => e.textContent),
    }
  })()`)

test('shadcn.command filters, moves and runs as cmdk does; culm check is clean', { timeout: 240_000 }, async () => {
  const site = await commandSite()
  const server = await serveSite(join(site, 'dist'))
  const url = `http://127.0.0.1:${server.port}/`
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('unhandledrejection',e=>__bad.push(String(e.reason)));addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
    await page.send('Page.navigate', { url })
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    await until(`!!document.querySelector('[id$="x1.field"] input') && !!document.querySelector('[id$="x2.field"] input')`)

    const all = ['Calendar', 'Search Emoji', 'Calculator', 'Profile', 'Billing', 'Settings']
    assert.deepEqual(await read(page, 'x1'), { shown: all, active: 'Calendar', empty: false, seps: 1, headings: ['Suggestions', 'Settings'] })
    const fill = (id: string) => page.eval<string>(`getComputedStyle(document.querySelector('[id$="${id}"]')).backgroundColor`)
    assert.notEqual(await fill('x1.g1i1'), await fill('x1.g1i2'), 'the active item is filled')
    assert.deepEqual(await page.eval(`(() => { const i = document.querySelector('[id$="x1.field"] input'); return [i.getAttribute('role'), i.getAttribute('aria-controls') === document.querySelector('[id$="x1.list"]').id, i.getAttribute('aria-label')] })()`), ['combobox', true, 'Type a command or search...'])

    await page.eval(`document.querySelector('[id$="x1.field"] input').focus()`)
    const seen = async (key: string) => (await press(page, key), (await read(page, 'x1')).active)
    assert.equal(await seen('ArrowDown'), 'Search Emoji')
    assert.equal(await fill('x1.g1i1'), 'rgba(0, 0, 0, 0)', 'the row the tree draws as active is plain once another is')
    assert.equal(await seen('ArrowDown'), 'Profile', 'a disabled item is passed over')
    assert.equal(await seen('End'), 'Settings')
    assert.equal(await seen('ArrowDown'), 'Settings', 'no loop')
    assert.equal(await seen('Home'), 'Calendar')
    assert.equal(await seen('ArrowUp'), 'Calendar')
    assert.ok(await page.eval(`document.activeElement === document.querySelector('[id$="x1.field"] input')`), 'the focus stays in the input')

    await type(page, 'se')
    assert.deepEqual(await read(page, 'x1'), { shown: ['Search Emoji', 'Settings'], active: 'Search Emoji', empty: false, seps: 0, headings: ['Suggestions', 'Settings'] })
    assert.equal(await page.eval(`getComputedStyle(document.querySelector('[id$="x1.ph"]')).visibility`), 'hidden')
    await type(page, 'tt')
    assert.deepEqual(await read(page, 'x1'), { shown: ['Settings'], active: 'Settings', empty: false, seps: 0, headings: ['Settings'] })
    await type(page, 'zz')
    assert.deepEqual(await read(page, 'x1'), { shown: [], active: '', empty: true, seps: 0, headings: [] })
    await page.eval(`(() => { const i = document.querySelector('[id$="x1.field"] input'); i.value = ''; i.dispatchEvent(new Event('input')) })()`)
    assert.deepEqual((await read(page, 'x1')).shown, all)

    // Enter runs the trigger of the active item
    const red = () => page.eval(`getComputedStyle(document.querySelector('[id$="x1.g2h"]')).color === 'rgb(255, 0, 0)'`)
    assert.equal(await red(), false)
    await press(page, 'ArrowDown')
    await press(page, 'Enter')
    assert.equal(await red(), true)

    // the pointer makes an item active
    const at = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('[id$="x1.g2i2"]').getBoundingClientRect(); return { x: r.x + 20, y: r.y + r.height / 2 } })()`)
    await page.hover(at.x, at.y)
    assert.equal((await read(page, 'x1')).active, 'Billing')
    await page.click(at.x, at.y)
    assert.ok(await page.eval(`document.activeElement === document.querySelector('[id$="x1.field"] input')`), 'a press on the list keeps the focus')

    // the dialog: ⌘J and Ctrl+J toggle it, the input is focused, and it opens fresh
    const open = () => page.eval<boolean>(`document.querySelector('[id$="x2.panel"]').open`)
    const hotkey = (modifiers: number) => page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'j', code: 'KeyJ', windowsVirtualKeyCode: 74, modifiers })
    await hotkey(4)
    assert.equal(await open(), true)
    await until(`document.activeElement === document.querySelector('[id$="x2.field"] input')`)
    await type(page, 'bil')
    assert.deepEqual((await read(page, 'x2')).shown, ['Billing'])
    await press(page, 'Escape')
    await until(`!document.querySelector('[id$="x2.panel"]').open`)
    await hotkey(2)
    assert.equal(await open(), true)
    // the dialog's `close` event is queued: a loaded machine delivers it late
    await retryUntil(async () => assert.equal((await read(page, 'x2')).shown.length, 6, 'the search was cleared on closing'), Date.now() + 5_000, 50)
    await hotkey(2)
    assert.equal(await open(), false)

    // a link item: Enter follows it
    await page.eval(`(addEventListener('click', (e) => { window.__went = e.target.closest('a')?.href; e.preventDefault() }, true), document.querySelector('[id$="x1.field"] input').focus())`)
    await press(page, 'Home')
    await press(page, 'Enter')
    assert.equal(await page.eval('window.__went'), 'https://example.com/calendar')
    assert.deepEqual(await page.eval('window.__bad'), [], 'no error and nothing the policy refused')

    // nothing moves or changes its look when the module starts: the tree draws the first state
    await page.send('Emulation.setScriptExecutionDisabled', { value: false })
    const drawn = () => page.eval(`[...document.querySelectorAll('[id*="x1."]')].filter((e) => !e.matches('input, [id$=".ph"]')).map((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return [e.id, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), s.backgroundColor, s.color].join(' ') })`)
    const load = async (script: boolean) => {
      await page.send('Emulation.setScriptExecutionDisabled', { value: !script })
      await page.send('Page.navigate', { url })
      await until(script ? `!!document.querySelector('[id$="x1.field"] input')` : `document.readyState === 'complete' && !!document.querySelector('[id$="x1.list"]')`)
      await page.hover(1270, 890)
    }
    await load(false)
    const bare = await drawn()
    await load(true)
    assert.deepEqual(await drawn(), bare)

    // a long list: the groups' lines keep their pixel, the list follows the marked row, a whole word wins over letters in order
    await page.send('Page.navigate', { url })
    await until(`!!document.querySelector('[id$="x3.field"] input')`)
    await page.eval(`document.querySelector('[id$="x3.trigger"]').click()`)
    await until(`document.querySelector('[id$="x3.panel"]').open && document.querySelector('[id$="x3.panel"]').getAnimations().length === 0`)
    assert.deepEqual(await page.eval(`[...document.querySelectorAll('[id*="x3.sep"]')].map((e) => e.getBoundingClientRect().height)`), Array(await page.eval<number>(`document.querySelectorAll('[id*="x3.sep"]').length`)).fill(1))
    assert.equal(await page.eval(`getComputedStyle(document.querySelector('[id$="x3.field"] input')).fontSize === getComputedStyle(document.querySelector('[id$="x3.ph"]')).fontSize`), true, 'typed words are the size of the words around them')
    assert.equal(await page.eval(`document.querySelector('[id$="x3.list"]').getAttribute('aria-label')`), await page.eval(`document.querySelector('[id$="x3.ph"]').textContent`))
    assert.equal(await page.eval(`document.querySelector('[id$="x1.g1i3"]').getAttribute('aria-disabled')`), 'true')
    await page.eval(`document.querySelector('[id$="x3.field"] input').focus()`)
    await press(page, 'End')
    await until(`(() => { const i = document.querySelector('[id$="x3.field"] input'), a = document.getElementById(i.getAttribute('aria-activedescendant')).getBoundingClientRect(), l = document.querySelector('[id$="x3.list"]').getBoundingClientRect(); return a.top >= l.top - 1 && a.bottom <= l.bottom + 1 })()`)
    await type(page, 'red')
    assert.equal((await read(page, 'x3')).active, 'Red')

    // without script: the list whole, the link a link, the dialog opened by its button
    await page.send('Emulation.setScriptExecutionDisabled', { value: true })
    await page.send('Page.navigate', { url })
    await until(`document.readyState === 'complete' && !!document.querySelector('[id$="x1.list"]')`)
    assert.equal(await page.eval(`document.querySelectorAll('input[role=combobox]').length`), 0)
    assert.equal(await page.eval(`document.querySelector('[id$="x1.empty"]').getClientRects().length`), 0)
    assert.equal(await page.eval(`document.querySelector('a[id$="x1.g1i1"]').href`), 'https://example.com/calendar')
    const button = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('[id$="x2.trigger"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
    await page.click(button.x, button.y)
    assert.equal(await open(), true)
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})

test('shadcn.command in Nova: the dialog’s field stands still, a low window keeps it whole, rtl reads from the right', { timeout: 240_000 }, async () => {
  const site = await blocksSite([{ block: 'shadcn.command', id: 'x1', look: 'scrollable' }, { block: 'shadcn.command', id: 'x2', look: 'rtl' }])
  await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn/nova'], out: 'dist', limits: { css: 24000 } }))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const url = `http://127.0.0.1:${server.port}/`
  const page = await openPage('about:blank', 1280, 900)
  try {
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    const load = async () => {
      await page.send('Page.navigate', { url })
      await until(`!!document.querySelector('[id$="x1.field"] input') && !!document.querySelector('[id$="x2.field"] input')`)
    }
    const openDialog = async () => {
      await page.eval(`document.querySelector('[id$="x1.trigger"]').click()`)
      await until(`document.querySelector('[id$="x1.panel"]').open && document.querySelector('[id$="x1.panel"]').getAnimations().length === 0`)
    }
    const rect = (s: string) => page.eval<{ top: number; bottom: number; left: number; right: number }>(`document.querySelector('${s}').getBoundingClientRect().toJSON()`)
    await load()
    await openDialog()
    const panel = '[id$="x1.panel"]'
    assert.equal(Math.round((await rect(panel)).top), 300, 'a third down')
    assert.equal(await page.eval(`getComputedStyle(document.querySelector('[id$="x1.list"]')).scrollbarWidth`), 'none')
    const field = (await rect('[id$="x1.field"] input')).top
    for (const letter of 'set') {
      await type(page, letter)
      assert.equal((await rect('[id$="x1.field"] input')).top, field, `the field stands still after "${letter}"`)
    }
    assert.equal((await read(page, 'x1')).active, 'Settings', 'a word that starts so, before letters in order')

    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 400, deviceScaleFactor: 1, mobile: false })
    await load()
    await openDialog()
    const low = await rect(panel)
    assert.ok(low.top >= 15 && low.bottom <= 400, `whole in a low window: ${low.top} to ${low.bottom}`)
    await press(page, 'End')
    await until(`(() => { const i = document.querySelector('[id$="x1.field"] input'), a = document.getElementById(i.getAttribute('aria-activedescendant')).getBoundingClientRect(); return a.bottom <= ${low.bottom} + 1 })()`)
    await page.send('Emulation.clearDeviceMetricsOverride')

    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'forced-colors', value: 'active' }] })
    await load()
    await page.eval(`document.querySelector('[id$="x1.trigger"]').click()`)
    assert.equal(await page.eval(`document.querySelector('[id$="x1.panel"]').getAnimations({ subtree: true }).length`), 0, 'no movement under reduced motion')
    assert.equal(await page.eval(`getComputedStyle(document.querySelector('[id$="x1.g1i1"]')).outlineStyle`), 'solid', 'the marked row is seen under forced colours')
    await page.send('Emulation.setEmulatedMedia', { features: [] })

    // the rtl look on a left-to-right page: the magnifier and the icons at the right, the words said to be right-to-left
    await load()
    const input = '[id$="x2.field"] input'
    assert.ok((await rect('[id$="x2.glass"]')).left >= (await rect(input)).right - 1)
    assert.ok((await rect('[id$="x2.g2i1c"]')).left >= (await rect('[id$="x2.g2i1t"]')).right - 1)
    assert.ok((await rect('[id$="x2.g2i1k"]')).right <= (await rect('[id$="x2.g2i1t"]')).left + 1)
    assert.equal(await page.eval(`document.querySelector('${input}').dir`), 'rtl')
    await page.eval(`document.querySelector('${input}').focus()`)
    await type(page, 'الفو')
    assert.deepEqual((await read(page, 'x2')).shown, ['الفوترة'])
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})

test('shadcn.command: the marked row is seen, the page scrolls, one of two keys answers, and leaving the page drops the key', { timeout: 240_000 }, async () => {
  const site = await blocksSite([])
  const set = (node: Node, key: string, value: string): Node => {
    const r = applySetting(registry, node, key, value)
    assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
    return r.root
  }
  const file = join(site, 'pages/home.json')
  const home = JSON.parse(await readFile(file, 'utf8'))
  const many = ['# Many', ...Array.from({ length: 40 }, (_, i) => `Row ${i + 1}`), 'Last one'].join('\n')
  const inline = block('default', 'x4')
  // the first row disabled by hand: the tree still draws it as the marked one
  const byHand = block('default', 'x6')
  walk(byHand, (n) => {
    if (n.id === 'x6.g1i1') n.props = { disabled: true }
  })
  home.root.children[0].children = [set(block('scrollable', 'x1'), 'items', many), block('scrollable', 'x5'), block('dialog', 'x2'), block('dialog', 'x3'), inline, byHand, { id: 'tall', kind: 'box', name: 'Tall', slot: {}, style: { base: { height: { n: 2000, unit: 'px' } } }, children: [] }]
  await writeFile(file, JSON.stringify(home))
  const meta = JSON.parse((await readFile(join(site, 'site.json'), 'utf8')).split('\n').filter((l) => !l.trim().startsWith('//')).join('\n'))
  await writeFile(join(site, 'pages/about.json'), JSON.stringify({ ...home, id: 'about', title: 'About', slug: '/about', inMenu: true, root: { id: 'ra', kind: 'column', name: 'Page', slot: {}, children: [] } }))
  await writeFile(join(site, 'site.json'), JSON.stringify({ ...meta, navigation: 'swap', pages: [...meta.pages, 'about.json'] }))
  await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn'], out: 'dist', limits: { css: 24000 } }))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true)` })
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    await until(`['x1', 'x2', 'x3', 'x4', 'x5', 'x6'].every((x) => document.querySelector('[id$="' + x + '.field"] input'))`)
    const j = (modifiers: number) => page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'j', code: 'KeyJ', windowsVirtualKeyCode: 74, modifiers })
    const opened = () => page.eval<string[]>(`[...document.querySelectorAll('dialog')].filter((d) => d.open).map((d) => d.id.split('-').pop())`)

    // the key needs ⌘ or Ctrl, and Shift makes it another key
    await j(0)
    await j(2 + 8)
    assert.deepEqual(await opened(), [])
    // of two commands with one key the first answers, and it closes again
    await j(4)
    assert.deepEqual(await opened(), ['x2.panel'])
    await j(4)
    assert.deepEqual(await opened(), [])

    const lit = await page.eval<string[]>(`[...document.querySelectorAll('[id*="x6.g"]')].filter((e) => /g\\d+i\\d+$/.test(e.id) && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)').map((e) => e.id.split('.').pop())`)
    assert.deepEqual(lit, ['g1i2'], 'one row is lit, not the disabled one too')

    // a disabled row is not marked by the pointer
    const at = (s: string) => page.eval<{ x: number; y: number }>(`(() => { const e = document.querySelector('[id$="${s}"]'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + 20, y: r.y + r.height / 2 } })()`)
    const off = await at('x4.g1i3')
    await page.hover(off.x, off.y)
    assert.equal((await read(page, 'x4')).active, 'Calendar')

    // the wheel over the inline list moves the page
    const list = await at('x4.g1i1')
    const before = await page.eval<number>('scrollY')
    await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: list.x, y: list.y, deltaX: 0, deltaY: 120 })
    await until(`scrollY > ${before}`)

    // the marked row is scrolled into view, wherever it is
    const seen = `(() => { const i = document.querySelector('[id$="X.field"] input'), a = document.getElementById(i.getAttribute('aria-activedescendant')).getBoundingClientRect(), l = document.querySelector('[id$="X.list"]').getBoundingClientRect(); return a.top >= l.top - 1 && a.bottom <= l.bottom + 1 })()`
    for (const [x, queries] of [['x5', ['s', 'o', 'e']], ['x1', ['last']]] as const) {
      await page.eval(`document.querySelector('[id$="${x}.trigger"]').click()`)
      await until(`document.querySelector('[id$="${x}.panel"]').open && document.querySelector('[id$="${x}.panel"]').getAnimations().length === 0`)
      for (const q of queries) {
        await page.eval(`(() => { const i = document.querySelector('[id$="${x}.field"] input'); i.value = '${q}'; i.dispatchEvent(new Event('input')) })()`)
        assert.ok(await page.eval(seen.replaceAll('X', x)), `the marked row is seen after "${q}"`)
      }
      await press(page, 'Escape')
    }

    // a low window keeps New York's dialog whole
    await page.send('Emulation.setDeviceMetricsOverride', { width: 640, height: 300, deviceScaleFactor: 1, mobile: false })
    await page.eval(`document.querySelector('[id$="x5.trigger"]').click()`)
    await until(`document.querySelector('[id$="x5.panel"]').open && document.querySelector('[id$="x5.panel"]').getAnimations().length === 0`)
    assert.ok(await page.eval(`(() => { const r = document.querySelector('[id$="x5.panel"]').getBoundingClientRect(); return r.top >= 0 && r.bottom <= 300 })()`), 'whole')
    await press(page, 'Escape')
    await page.send('Emulation.clearDeviceMetricsOverride')

    // a change of page in place: the keys of the page left are gone
    await page.eval(`(window.__same = true, [...document.querySelectorAll('a')].find((a) => a.textContent === 'About').click())`)
    await until(`location.pathname.startsWith('/about') && !document.querySelector('dialog')`)
    assert.equal(await page.eval('window.__same'), true, 'the page changed in place')
    await j(4)
    assert.deepEqual(await page.eval('window.__bad'), [])
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})
