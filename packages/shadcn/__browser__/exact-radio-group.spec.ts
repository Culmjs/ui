import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, openPage, type State } from '@culmjs/ui-base'
import { ALL, line, pinned, withCss } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// radio-group.html: children 1 two items, none checked; 2 the first checked; 3 disabled; 4 aria-invalid; 5 the first checked and aria-invalid. The element is the first item: Radix's <button role="radio"> on the reference, core's native radio on the Culm side.
const nth = (n: number) => `main > div > div:nth-child(${n}) > button:nth-child(1), main form > fieldset:nth-child(${n + 2}) > label:nth-child(1) > input`
const group = (n: number) => `main > div > div:nth-child(${n}), main form > fieldset:nth-child(${n + 2})`
const STATES: State[] = ['rest', 'hover', 'focus-visible']

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('radio-group.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function radios(id: string, settings: [string, string | boolean][]): Node {
  const r = insertBlock(registry, 'shadcn.radio-group', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  // test setup: two options with no words and no legend (a bare group: the placeholder is its name for a screen reader), under a posted name of its own
  root.props = { ...root.props, label: '', placeholder: 'Choose', post: id, options: [{ value: 'a', label: ' ' }, { value: 'b', label: ' ' }] as never }
  return root
}

// Core's field has no checked prop (gap checked-attribute): a checked radio is the compiled page with the `checked` attribute added, a test-only change on the Culm page.
const CHECKED_GROUPS = [2, 5]
function culmPage(): string {
  const site = emptySite('Ada', look)
  site.centreMaxWidth = true
  const root = site.pages[0].root
  root.style = { base: { padding: 24 } }
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.style = { base: { gap: 16 } }
  f.root.children = [radios('a1', []), radios('a2', []), radios('a3', [['disabled', true]]), radios('a4', [['invalid', true]]), radios('a5', [['invalid', true]])]
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  let html = compiled.html
  for (const n of CHECKED_GROUPS) html = html.replace(new RegExp(`(<input name="a${n}"[^>]*type="radio" value="a")`), '$1 checked')
  assert.equal(html.match(/value="a" checked/g)?.length, CHECKED_GROUPS.length)
  return html
}

const pages = () => ({ reference: withCss(reference), culm: withCss(culmPage()) })
const run = (selector: string, states: State[]) => {
  const p = pages()
  return gate({ reference: p.reference, culm: p.culm, selector, states })
}

const COMPOSITIONS: [string, number, State[]][] = [
  ['unchecked', 1, STATES],
  ['checked', 2, STATES],
  ['disabled', 3, ['rest']],
  ['aria-invalid', 4, STATES],
  ['checked and aria-invalid', 5, STATES],
]
for (const [name, n, states] of COMPOSITIONS)
  test(`shadcn.radio-group ${name}: the first radio as rendered is over the gate in every cell (native-appearance)`, { timeout: 180_000 }, async (t) => {
    const cells = await run(nth(n), states)
    assert.equal(cells.length, 6 * states.length)
    t.diagnostic(line(cells))
    pinned(cells, ALL)
  })

// shadcn's group is `grid gap-3` of two 16 px items, 44 px tall; core's radio group (a fieldset) fixes the gap between its options at 6 px: the group is 38 px tall (native-appearance).
test('shadcn.radio-group: the radios are 16 px and the group is 38 px tall, where shadcn\'s is 44 (gap 6 against gap-3)', { timeout: 60_000 }, async () => {
  const measure = async (html: string, sel: string) => {
    const page = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, 1280, 900)
    try {
      return await page.eval<number[]>(`[document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().height, ...[...document.querySelectorAll(${JSON.stringify(sel + ' input, ' + sel + ' button')})].slice(0, 2).map((i) => i.getBoundingClientRect().width)]`)
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(await measure(reference, group(1).split(', ')[0]), [44, 16, 16])
  assert.deepEqual(await measure(culmPage(), group(1).split(', ')[1]), [38, 16, 16])
})

test.todo('gap native-appearance: core has no appearance decl and a radio takes only the input decl (accent-color), so the browser paints the circle, its edge (not input) and its dot (not size-2), no shadow-xs or ring reaches it, and the group fixes its gap at 6 px (shadcn: gap-3) and each option\'s gap at .6em: every cell of every composition is over the gate (it also leaves no border or ring to fade: shadcn\'s radio says transition-[color,box-shadow]) (see SOURCE.md)')
test.todo('gap checked-attribute: core\'s field has no checked prop or radio value, so a block cannot start a radio group with an option chosen; the checked compositions add the attribute to the compiled page (see SOURCE.md)')
test.todo('gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the radios stay clickable and focusable')
test.todo('gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)')
