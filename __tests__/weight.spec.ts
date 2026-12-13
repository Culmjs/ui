// Task 0.6, unknown 5: CSS bytes per page, by the method of card.spec.ts (compilePage css length on a
// blank site; the CSS is ASCII, so length = bytes). The numbers are diagnostics; the assertion is the
// default per-page ceiling of 16,000 B.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Look, Node } from '@culmjs/core'
import ui from '../src/index.ts'

const LOOK: Look = {
  id: 'plain', name: 'Plain', family: 'Minimal', brand: '#2255aa', ink: '#111111', bg: '#ffffff',
  headingFont: 'sys:serif', bodyFont: 'sys:sans', corners: 4, dark: 'auto',
}
const CEILING = 16_000

const registry = createRegistry()
registry.use(ui)

const block = (id: string, look: string, root: string, settings: Record<string, string> = {}): Node => {
  const r = insertBlock(registry, id, look, root)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let node = r.root
  for (const [k, v] of Object.entries(settings)) {
    const s = applySetting(registry, node, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    node = s.root
  }
  return node
}

// a form holding one field of each look
const fieldsForm = (): Node => {
  const f = block('ui.form', 'signup', 'f1')
  f.children = ['text', 'email', 'message', 'number', 'date'].map((l, i) => block('ui.field', l, `fl${i}`))
  return f
}

// a select, a checkbox and a radio group, each under its own posted name
const choicesForm = (): Node => {
  const f = block('ui.form', 'signup', 'f1')
  f.children = [block('ui.select', 'default', 'ch0'), block('ui.checkbox', 'default', 'ch1', { posts: 'name' }), block('ui.radio-group', 'default', 'ch2', { posts: 'email' })]
  return f
}

const cssBytes = (...nodes: Node[]): number => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = nodes
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return page.css.length
}

test('css bytes per page: each block alone, a few mixed pages, and every button variant', (t) => {
  const empty = cssBytes()
  const pages: [string, Node[]][] = [
    ['ui.button (default, md)', [block('ui.button', 'default', 'b1')]],
    ['ui.card plain', [block('ui.card', 'plain', 'c1')]],
    ['ui.card with-footer', [block('ui.card', 'with-footer', 'c1')]],
    ['ui.card with-action', [block('ui.card', 'with-action', 'c1')]],
    ['ui.button-group', [block('ui.button-group', 'default', 'bg1')]],
    ['ui.dialog', [block('ui.dialog', 'default', 'd1')]],
    ['ui.badge, one per variant', ['soft', 'outline', 'danger'].map((v, i) => block('ui.badge', 'default', `bg${i}`, { variant: v }))],
    ['ui.alert, one per variant', ['info', 'danger'].map((v, i) => block('ui.alert', 'default', `al${i}`, { variant: v }))],
    ['ui.accordion faq', [block('ui.accordion', 'faq', 'ac1')]],
    ['ui.table simple', [block('ui.table', 'simple', 'tb1')]],
    ['ui.progress, both looks', [block('ui.progress', 'static', 'pg1'), block('ui.progress', 'reading', 'pg2')]],
    ['ui.stat single', [block('ui.stat', 'single', 'st1')]],
    ['ui.stat grid', [block('ui.stat', 'grid', 'st1')]],
    ['ui.form contact', [block('ui.form', 'contact', 'f1')]],
    ['ui.form signup', [block('ui.form', 'signup', 'f1')]],
    ['ui.field (in a form) x5', [fieldsForm()]],
    ['ui.select, ui.checkbox, ui.radio-group (in a form)', [choicesForm()]],
    ['button + card with-footer + dialog + form', [block('ui.button', 'default', 'b1'), block('ui.card', 'with-footer', 'c1'), block('ui.dialog', 'default', 'd1'), block('ui.form', 'contact', 'f1')]],
    ['5 identical buttons (default, md)', [0, 1, 2, 3, 4].map((i) => block('ui.button', 'default', `b${i}`))],
    ['5 buttons, one per variant (md)', ['default', 'secondary', 'outline', 'ghost', 'destructive'].map((v, i) => block('ui.button', 'default', `b${i}`, { variant: v }))],
    ['15 buttons, 5 variants x 3 sizes', ['default', 'secondary', 'outline', 'ghost', 'destructive'].flatMap((v, i) =>
      ['sm', 'md', 'lg'].map((s, j) => block('ui.button', 'default', `b${i}${j}`, { variant: v, size: s })))],
    ['all four + the 15 buttons', [block('ui.card', 'with-footer', 'c1'), block('ui.dialog', 'default', 'd1'), block('ui.form', 'contact', 'f1'), ...['default', 'secondary', 'outline', 'ghost', 'destructive'].flatMap((v, i) =>
      ['sm', 'md', 'lg'].map((s, j) => block('ui.button', 'default', `b${i}${j}`, { variant: v, size: s })))]],
  ]
  t.diagnostic(`empty page ${empty} B`)
  for (const [label, nodes] of pages) {
    const bytes = cssBytes(...nodes)
    t.diagnostic(`${label}: ${bytes} B (+${bytes - empty} over empty; ${(100 * bytes / CEILING).toFixed(1)}% of ${CEILING})`)
    assert.ok(bytes < CEILING, `${label} is ${bytes} B`)
  }
})

// Posted names that no other control in the table shares (a tick box may not share one), so any pair of controls validates.
const CONTROLS: Record<string, () => Node> = {
  'ui.field': () => block('ui.field', 'message', 'fl'),
  'ui.select': () => block('ui.select', 'default', 'sl'),
  'ui.checkbox': () => block('ui.checkbox', 'default', 'cb', { posts: 'name' }),
  'ui.radio-group': () => block('ui.radio-group', 'default', 'rg', { posts: 'email' }),
}
const PLAIN: Record<string, () => Node> = {
  'ui.button': () => block('ui.button', 'default', 'b1'),
  'ui.card': () => block('ui.card', 'with-footer', 'c1'),
  'ui.dialog': () => block('ui.dialog', 'default', 'd1'),
  'ui.badge': () => block('ui.badge', 'default', 'bg1'),
  'ui.alert': () => block('ui.alert', 'default', 'al1'),
  'ui.stat': () => block('ui.stat', 'grid', 'st1'),
  'ui.button-group': () => block('ui.button-group', 'default', 'bgr1'),
  'ui.accordion': () => block('ui.accordion', 'faq', 'ac1'),
  'ui.table': () => block('ui.table', 'simple', 'tb1'),
  'ui.progress': () => block('ui.progress', 'static', 'pg1'),
}
const IDS = ['ui.button', 'ui.card', 'ui.dialog', 'ui.badge', 'ui.alert', 'ui.stat', 'ui.button-group', 'ui.accordion', 'ui.table', 'ui.progress', 'ui.form', ...Object.keys(CONTROLS)]

// The page for a set of blocks: a control sits in a form (core refuses it elsewhere), so the form's own children give way to the controls.
const pageOf = (ids: string[]): Node[] => {
  const controls = ids.filter((i) => i in CONTROLS).map((i) => CONTROLS[i]())
  const nodes = ids.filter((i) => i in PLAIN).map((i) => PLAIN[i]())
  if (!controls.length && !ids.includes('ui.form')) return nodes
  const f = block('ui.form', 'signup', 'f1')
  if (controls.length) f.children = controls
  return [...nodes, f]
}

test('css bytes per page: every pair of the fifteen blocks stays under the ceiling', (t) => {
  const empty = cssBytes()
  let worst: [string, number] = ['', 0]
  for (let i = 0; i < IDS.length; i++)
    for (let j = i + 1; j < IDS.length; j++) {
      const label = `${IDS[i]} + ${IDS[j]}`
      const bytes = cssBytes(...pageOf([IDS[i], IDS[j]]))
      if (bytes > worst[1]) worst = [label, bytes]
      assert.ok(bytes < CEILING, `${label} is ${bytes} B`)
    }
  t.diagnostic(`105 pairs; the heaviest is ${worst[0]} at ${worst[1]} B (+${worst[1] - empty} over empty; ${(100 * worst[1] / CEILING).toFixed(1)}% of ${CEILING})`)
})

test('css bytes per page: one page holding all fifteen blocks stays under the ceiling', (t) => {
  // two forms: a form has only four posted names, and a tick box or radio group needs one no other control uses
  const f1 = block('ui.form', 'contact', 'f1')
  f1.children!.splice(3, 0, block('ui.checkbox', 'default', 'cb'))
  const f2 = block('ui.form', 'signup', 'f2')
  f2.children!.splice(0, 0, block('ui.field', 'message', 'fl'), block('ui.select', 'default', 'sl'), block('ui.radio-group', 'default', 'rg', { posts: 'name' }))
  const bytes = cssBytes(block('ui.button', 'default', 'b1'), block('ui.card', 'with-action', 'c1'), block('ui.dialog', 'default', 'd1'), block('ui.badge', 'default', 'bg1'), block('ui.alert', 'default', 'al1'), block('ui.stat', 'grid', 'st1'), block('ui.button-group', 'default', 'bgr1'), block('ui.accordion', 'faq', 'ac1'), block('ui.table', 'simple', 'tb1'), block('ui.progress', 'static', 'pg1'), f1, f2)
  t.diagnostic(`all fifteen blocks on one page: ${bytes} B (+${bytes - cssBytes()} over empty; ${(100 * bytes / CEILING).toFixed(1)}% of ${CEILING})`)
  assert.ok(bytes < CEILING, `all fifteen blocks are ${bytes} B`)
})
