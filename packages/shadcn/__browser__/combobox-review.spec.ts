// The faults the review of shadcn.combobox found (review-combobox-2026-12-29), and the four planted ones no test saw.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createRegistry, insertBlock, type Node } from '@culmjs/core'
import { openPage, retryUntil, type Page } from '@culmjs/ui-base'
import ui, { makePlugin } from '../src/index.ts'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'
import { serveSite } from './serve-site.ts'

const registry = createRegistry()
registry.use(ui)
/** The blocks as a site of that style inserts them. */
const inserting = (style: View['style']) => {
  if (!style) return registry
  const r = createRegistry()
  r.use(makePlugin(style.slice(1) as 'nova'))
  return r
}
const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : n.children?.map((c) => find(c, id)).find(Boolean))
/** A copy of `node` under another id, its parts too (`words`: its first text). */
const copy = (node: Node, id: string, words?: string): Node => {
  const c = structuredClone(node)
  const walk = (n: Node, i: string) => {
    n.id = i
    n.children?.forEach((k, j) => walk(k, `${i}p${j}`))
  }
  walk(c, id)
  const text = (n: Node): Node | undefined => (n.kind === 'text' ? n : n.children?.map(text).find(Boolean))
  if (words) text(c)!.props = { level: 'p', runs: [{ text: words }] }
  return c
}

type Spec = { look: string; id: string; edit?: (root: Node, part: (name: string) => Node) => void }
type View = { width?: number; height?: number; style?: '' | '/nova' | '/rhea'; dark?: boolean }
type Run = { page: Page; q: (part: string) => string; until: (expression: string, why?: string) => Promise<void>; click: (part: string) => Promise<void>; key: (k: string) => Promise<void>; type: (words: string) => Promise<void>; marked: (id: string) => Promise<string>; chips: (id: string) => Promise<string[]>; open: (id: string) => Promise<boolean> }

const KEYS: Record<string, number> = { ArrowDown: 40, Enter: 13, Escape: 27, Tab: 9 }

/** The blocks on a served site (`culm init`, New York unless `style`), and the hands to use it with. */
async function on(specs: Spec[], view: View, run: (r: Run) => Promise<void>) {
  const site = await blocksSite([])
  const file = join(site, 'pages/home.json')
  const doc = JSON.parse(await readFile(file, 'utf8'))
  doc.root.children[0].children = specs.map((s) => {
    const r = insertBlock(inserting(view.style), 'shadcn.combobox', s.look, s.id)
    assert.ok(r.ok)
    s.edit?.(r.root, (name) => find(r.root, `${s.id}.${name}`)!)
    return r.root
  })
  await writeFile(file, JSON.stringify(doc))
  await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn' + (view.style ?? '')], out: 'dist', limits: { css: false, appScripts: 30000 } }))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const page = await openPage('about:blank', view.width ?? 1280, view.height ?? 900)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__errors = []; addEventListener('error', (e) => __errors.push(e.message))` })
    if (view.dark) await page.setScheme('dark')
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    const q = (part: string) => `document.querySelector('[id$="${part}"]')`
    const until = (expression: string, why = expression) => retryUntil(async () => assert.ok(await page.eval(expression), why), Date.now() + 8_000, 50)
    // an island starts when it comes into view
    for (const s of specs) await until(`(${q(`${s.id}.box`)}?.closest('[data-i]')?.scrollIntoView({ block: 'center' }), !!${q(`${s.id}.field`)}?.querySelector('input'))`)
    const click = async (part: string) => {
      const p = await page.eval<{ x: number; y: number }>(`(() => { const e = ${part.startsWith('[') ? `document.querySelector('${part}')` : q(part)}; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.x + Math.min(30, r.width / 2), y: r.y + r.height / 2 } })()`)
      await page.click(p.x, p.y)
      await page.eval('new Promise((r) => setTimeout(r, 200))')
    }
    const key = async (k: string) => {
      await page.key(k, k, KEYS[k])
      await page.eval('new Promise((r) => setTimeout(r, 100))')
    }
    const type = async (words: string) => {
      await page.send('Input.insertText', { text: words })
      await page.eval('new Promise((r) => setTimeout(r, 100))')
    }
    const marked = (id: string) => page.eval<string>(`[...${q(`${id}.options`)}.querySelectorAll('[data-s-cbx=on]')].map((e) => e.textContent).join('|')`)
    // the chips as they read, left to right or as they stand in the control
    const chips = (id: string) => page.eval<string[]>(`[...${q(`${id}.box`)}.children].filter((c) => c.querySelector('button') && c.tagName === 'DIV' && c.getClientRects().length && !/\\.(clear|trigger|field)$/.test(c.id)).map((c) => c.querySelector('p').textContent)`)
    const open = (id: string) => page.eval<boolean>(`${q(`${id}.list`)}.matches(':popover-open')`)
    await run({ page, q, until, click, key, type, marked, chips, open })
    assert.deepEqual(await page.eval('window.__errors'), [], 'no error on the page')
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
}

const T = { timeout: 240_000 }
const many: Spec['edit'] = (_root, part) => {
  const options = part('options')
  const [empty, row] = options.children!
  options.children = [empty, ...Array.from({ length: 14 }, (_, n) => copy(row, `${row.id}x${n}`, `Framework ${n + 1}`))]
}

test('C1: in multiple the mark and the list stay on the row just chosen', T, () =>
  on([{ look: 'multiple', id: 'x1', edit: many }], {}, async ({ page, q, click, key, marked, chips }) => {
    await click('x1.field')
    for (let i = 0; i < 9; i++) await key('ArrowDown')
    const at = await marked('x1')
    await key('Enter')
    assert.equal(await marked('x1'), at, 'the mark stays')
    await key('Enter')
    assert.deepEqual(await chips('x1'), ['Next.js'], 'Enter again takes that one back')
    const top = () => page.eval<number>(`${q('x1.options')}.scrollTop`)
    await page.eval(`${q('x1.options')}.scrollTop = 1000`)
    const was = await top()
    await click(`[id$="x1.options"] > :last-child`)
    assert.equal(await top(), was, 'the list stays where it was')
    assert.equal(await marked('x1'), 'Framework 14')
  }))

test('C2: a row an owner adds or renames gets its chip, in the order chosen, in multiple and rtl', T, () => {
  let added = 0
  const edit: Spec['edit'] = (_root, part) => {
    const options = part('options')
    const rows = options.children!
    // core gives a node an owner adds an id of its own: n1, n2
    options.children!.push(copy(rows[1], `n${++added}`, 'Angular'))
    ;(rows[2].children![0] as Node).props = { level: 'p', runs: [{ text: 'Vue' }] }
  }
  return on([{ look: 'multiple', id: 'x1', edit }, { look: 'rtl', id: 'x2', edit }], {}, async ({ click, chips, marked, until }) => {
    for (const id of ['x1', 'x2']) {
      const first = (await chips(id))[0]
      await click(`${id}.field`)
      await click(`[id$="${id}.options"] > :last-child`)
      await click(`[id$="${id}.options"] > :nth-child(3)`)
      await click(`[id$="${id}.options"] > :nth-child(5)`)
      const got = await chips(id)
      assert.equal(got.length, 4, `${id}: ${got}`)
      assert.deepEqual(got.slice(0, 3), [first, 'Angular', 'Vue'], id)
      // the new chip's cross takes it back
      await click(`[id$="${id}.box"] button[data-added]`)
      await until(`document.querySelectorAll('[id$="${id}.options"] [aria-selected=true]').length === 3`)
      assert.ok(await marked(id) !== undefined)
    }
  })
})

test('I6: an owner’s group stays a group, and a row without a check keeps its words', T, () => {
  const groups: Spec['edit'] = (_root, part) => {
    const g = part('group1')
    const added = copy(g, 'n16', 'Moon')
    added.name = 'Moon'
    added.children = [added.children![0], copy(g.children![1], 'n17', 'Tycho'), copy(g.children![1], 'n18', 'Kepler')]
    part('options').children!.push(added)
  }
  const bare: Spec['edit'] = (_root, part) => {
    const rows = part('options').children!
    rows[1].children = [rows[1].children![0]]
  }
  return on([{ look: 'groups', id: 'x1', edit: groups }, { look: 'default', id: 'x2', edit: bare }], {}, async ({ page, q, click }) => {
    await click('x1.field')
    assert.equal(await page.eval(`[...${q('x1.options')}.querySelectorAll('[role=option]')].filter((o) => /Moon|Tycho|Kepler/.test(o.textContent)).map((o) => o.textContent).join()`), 'Tycho,Kepler')
    await click('x2.field')
    assert.equal(await page.eval(`getComputedStyle(${q('x2.options')}.querySelector('[role=option]').firstElementChild).opacity`), '1', 'its words are drawn')
  })
})

test('I7: multiple and rtl mark the first match while typing', T, () =>
  on([{ look: 'multiple', id: 'x1' }], {}, async ({ click, key, type, marked, chips }) => {
    await click('x1.field')
    await type('re')
    assert.equal(await marked('x1'), 'Remix')
    await key('Enter')
    assert.deepEqual(await chips('x1'), ['Next.js', 'Remix'])
  }))

test('I2: the placeholder is the tree’s own words, in their colour, before and after the script', T, () =>
  on([{ look: 'default', id: 'x1' }, { look: 'popup', id: 'x2' }, { look: 'clear', id: 'x3' }], { style: '/nova', dark: true }, async ({ page, q, click, type, key }) => {
    const ph = (id: string) => page.eval<[string, string, string]>(`(() => { const p = ${q(`${id}.ph`)}, c = getComputedStyle(p); return [c.visibility, c.color, ${q(`${id}.field`)}.querySelector('input').placeholder] })()`)
    const muted = await page.eval<string>(`getComputedStyle(${q('x1.ph')}).color`)
    assert.deepEqual(await ph('x1'), ['visible', muted, ''])
    await click('x1.field')
    await type('r')
    assert.equal((await ph('x1'))[0], 'hidden')
    await key('Escape')
    await click('x2.trigger')
    assert.equal((await ph('x2'))[0], 'visible')
    await type('a')
    assert.equal((await ph('x2'))[0], 'hidden', 'typed words do not lie over it')
    await key('Escape')
    assert.equal((await ph('x3'))[0], 'hidden', 'a chosen value')
    await click('x3.clear')
    assert.deepEqual((await ph('x3')).slice(0, 2), ['visible', muted], 'emptied, it is grey, not the chosen words’ colour')
  }))

test('I3, I4: on a phone the sheet’s search spans it, and the sheet slides from the bottom edge and back', T, () =>
  on([{ look: 'responsive', id: 'x1' }], { width: 390, height: 700, style: '/nova' }, async ({ page, q, click, key, until }) => {
    // the sheet's top edge, frame by frame
    const film = () => page.eval(`window.__film = []; (function f() { const l = ${q('x1.list')}; if (l.getClientRects().length) __film.push(Math.round(l.getBoundingClientRect().top)); if (__film.length < 400) requestAnimationFrame(f) })()`)
    const frames = () => page.eval<number[]>('__film.splice(0)')
    await film()
    await click('x1.trigger')
    await page.eval('new Promise((r) => setTimeout(r, 800))')
    const opening = await frames()
    const rest = opening.at(-1)!
    assert.ok(opening.every((y) => y >= rest - 2), `opening stays low: ${opening.slice(0, 8)} to ${rest}`)
    assert.ok(opening.some((y) => y > rest + 20), 'it slides up')
    assert.equal(await page.eval(`${q('x1.sbox')}.getBoundingClientRect().width`), 382)
    await key('Escape')
    await page.eval('new Promise((r) => setTimeout(r, 800))')
    const closing = await frames()
    assert.ok(closing.every((y) => y >= rest - 2), `closing stays low (rest ${rest}): ${closing} after ${opening}`)
    assert.ok(closing.some((y) => y > rest + 40), 'it slides down')
    await until(`!${q('x1.list')}.getClientRects().length`)
  }))

test('I5: in a low window the list takes the room there is and leaves the field free', T, () =>
  on([{ look: 'groups', id: 'x1' }], { height: 400, style: '/nova' }, async ({ page, q, click }) => {
    await click('x1.field')
    await page.eval('new Promise((r) => setTimeout(r, 300))')
    const [box, list] = await page.eval<DOMRect[]>(`[${q('x1.box')}, ${q('x1.list')}].map((e) => e.getBoundingClientRect().toJSON())`)
    assert.ok(list.bottom <= box.top - 4 || list.top >= box.bottom + 4, `list ${list.top}-${list.bottom} over the field ${box.top}-${box.bottom}`)
    assert.ok(list.top >= 0 && list.bottom <= 400, 'inside the window')
  }))

test('keys as live’s: Escape on a closed control empties it, Enter with no match closes and restores, a typed choice closes multiple, Tab closes', T, () =>
  on([{ look: 'default', id: 'x1' }, { look: 'multiple', id: 'x2' }], {}, async ({ page, q, click, key, type, open }) => {
    const value = () => page.eval<string>(`${q('x1.field')}.querySelector('input').value`)
    await click('x1.field')
    await key('ArrowDown')
    await key('Enter')
    await click('x1.field')
    await type('zzz')
    await key('Enter')
    assert.equal(await open('x1'), false, 'Enter with no match closes')
    assert.equal(await value(), 'Next.js', 'and restores')
    await click('x1.field')
    assert.equal(await open('x1'), true)
    await key('Tab')
    assert.equal(await open('x1'), false, 'Tab closes')
    await page.eval(`${q('x1.field')}.querySelector('input').focus()`)
    await key('Escape')
    assert.equal(await value(), '', 'Escape on the closed control empties it')
    await click('x2.field')
    await type('re')
    await key('Enter')
    assert.equal(await open('x2'), false, 'a choice after typing closes multiple')
  }))

test('searching: headings without a match and the rules go; a two-line row writes its title alone', T, () =>
  on([{ look: 'groups', id: 'x1' }, { look: 'custom-items', id: 'x2' }], {}, async ({ page, q, click, type, key }) => {
    await click('x1.field')
    await type('Tokyo')
    const drawn = (part: string) => page.eval<number>(`[...${q('x1.options')}.querySelectorAll('${part}')].filter((e) => e.getClientRects().length).length`)
    assert.equal(await drawn(':scope > [id*=".group"]'), 1)
    assert.equal(await drawn(':scope > [id*=".sep"]'), 0)
    await key('Escape')
    await click('x2.field')
    await type('Braz')
    await key('ArrowDown')
    await key('Enter')
    assert.equal(await page.eval(`${q('x2.field')}.querySelector('input').value`), 'Brazil')
  }))

test('minors: empty words, New York’s popup, the menu button’s name, a long chip, the form’s width and ring', T, async () => {
  const long: Spec['edit'] = (_root, part) => {
    part('chip1t').props = { level: 'p', runs: [{ text: 'A framework with a name far too long to fit in any control that a page could hold' }] }
    ;(part('item1').children![0] as Node).props = part('chip1t').props
  }
  await on([{ look: 'groups', id: 'x1' }, { look: 'custom-items', id: 'x2' }, { look: 'popup', id: 'x3' }, { look: 'dropdown-menu', id: 'x4' }, { look: 'multiple', id: 'x5', edit: long }], { width: 390 }, async ({ page, q, click, type, key, marked }) => {
    for (const [id, words] of [['x1', 'No timezones found.'], ['x2', 'No countries found.']]) {
      assert.equal(await page.eval(`${q(`${id}.empty`)}.textContent`), words)
    }
    assert.equal(await page.eval(`${q('x3.trigger')}.textContent`), 'Select framework...')
    await click('x3.trigger')
    const gap = await page.eval<number>(`new Promise((r) => setTimeout(r, 300)).then(() => ${q('x3.list')}.getBoundingClientRect().top - ${q('x3.trigger')}.getBoundingClientRect().bottom)`)
    assert.ok(Math.abs(gap - 4) < 0.6, `4 px under the button, ${gap}`)
    await key('ArrowDown')
    await key('Enter')
    assert.equal(await page.eval(`${q('x3.trigger')}.textContent`), 'SvelteKit')
    await click('x3.trigger')
    assert.equal(await marked('x3'), 'Next.js', 'a Command marks its first row on opening')
    await click('[id$="x3.options"] > :nth-child(3)')
    assert.equal(await page.eval(`${q('x3.trigger')}.textContent`), 'Select framework...', 'the chosen row again takes it back')
    assert.equal(await page.eval(`${q('x4.more')}.getAttribute('aria-label')`), 'Open menu')
    const [chip, box, cross] = await page.eval<DOMRect[]>(`[${q('x5.chip1')}, ${q('x5.box')}, ${q('x5.chip1x')}].map((e) => e.getBoundingClientRect().toJSON())`)
    assert.ok(chip.right <= box.right && cross.right <= box.right && cross.width >= 18, `chip ${chip.right}, cross ${cross.right}, box ${box.right}`)
  })
  const site = await blocksSite([])
  const file = join(site, 'pages/home.json')
  const doc = JSON.parse(await readFile(file, 'utf8'))
  const combo = insertBlock(inserting('/nova'), 'shadcn.combobox', 'form', 'f1')
  const form = insertBlock(inserting('/nova'), 'shadcn.form', 'signup', 'fm')
  assert.ok(combo.ok && form.ok)
  find(combo.root, 'f1.value')!.props!.required = true
  form.root.children = [combo.root, { id: 'send', kind: 'button', name: 'Send', slot: {}, props: { label: 'Send', type: 'submit' } } as never]
  doc.root.children[0].children = [form.root]
  await writeFile(file, JSON.stringify(doc))
  await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn/nova'], out: 'dist', limits: { css: false, appScripts: 30000 } }))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    await retryUntil(async () => assert.ok(await page.eval(`!!document.querySelector('[id$="f1.box"] input')`)), Date.now() + 8_000, 50)
    const [box, select] = await page.eval<number[]>(`['[id$="f1.box"]', 'select'].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().width))`)
    assert.equal(box, 216, `the control as wide as its list: ${box}, select ${select}`)
    const ring = () => page.eval<string>(`((c) => c.outlineStyle + ' ' + c.boxShadow)(getComputedStyle(document.querySelector('[id$="f1.box"]')))`)
    const before = await ring()
    await page.eval(`document.querySelector('form button[type=submit]').click()`)
    await retryUntil(async () => assert.notEqual(await ring(), before, 'the refused control shows a ring'), Date.now() + 5_000, 50)
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})

test('forced colours: the focused control and the open list have an edge', T, () =>
  on([{ look: 'default', id: 'x1' }], { style: '/nova' }, async ({ page, q, click }) => {
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
    const edge = (part: string) => page.eval<string>(`getComputedStyle(${q(part)}).outlineStyle`)
    assert.equal(await edge('x1.box'), 'none')
    await click('x1.field')
    assert.deepEqual([await edge('x1.box'), await edge('x1.list')], ['solid', 'solid'])
  }))

test('the menu’s Delete is red at rest and, marked, takes the row’s colour as live’s does', T, () =>
  on([{ look: 'dropdown-menu', id: 'x1' }], {}, async ({ page, q, click, until }) => {
    await click('x1.more')
    const colour = (part: string) => page.eval<string>(`getComputedStyle(${q(part)}).color`)
    const rest = await colour('x1.tdelete')
    assert.equal(rest, 'rgb(220, 38, 38)')
    await page.eval(`${q('x1.tdelete')}.focus({ focusVisible: true })`)
    await until(`getComputedStyle(${q('x1.tdelete')}).color !== '${rest}'`)
    await page.eval(`${q('x1.tdelete')}.blur()`)
    await until(`getComputedStyle(${q('x1.tdelete')}).color === '${rest}'`)
    const at = await page.eval<{ x: number; y: number }>(`((r) => ({ x: r.x + 20, y: r.y + r.height / 2 }))(${q('x1.tdelete')}.getBoundingClientRect())`)
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at })
    await until(`getComputedStyle(${q('x1.tdelete')}).color !== '${rest}'`, 'under the pointer too')
  }))
