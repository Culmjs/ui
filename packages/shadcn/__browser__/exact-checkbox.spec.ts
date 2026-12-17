import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, type State } from '@culmjs/ui-base'
import { ALL, line, pinned, withCss } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// checkbox.html: children 1 unchecked, 2 checked, 3 disabled, 4 aria-invalid, 5 checked and aria-invalid, 6 checked and disabled. The element is Radix's <button>; on the Culm side it is the native <input>.
const nth = (n: number) => `main > div > button:nth-child(${n}), main form > label:nth-child(${n + 2}) > input`
const STATES: State[] = ['rest', 'hover', 'focus-visible']

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('checkbox.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function checkbox(id: string, settings: [string, string | boolean][]): Node {
  const r = insertBlock(registry, 'shadcn.checkbox', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  // test setup: the box alone, with no words (a bare field has a placeholder for its name and no label), and its own posted name (a form posts a tick box under a name no other field has)
  root.props = { ...root.props, label: '', placeholder: 'Agree', post: id }
  return root
}

// The six boxes of checkbox.html in a form, with `centreMaxWidth` on as on every `culm init` site. Core's field has no checked prop (gap checked-attribute), so a checked box is the same markup with the `checked` attribute added to the compiled page: a test-only change, made on the Culm page and nowhere else.
const CHECKED = [2, 5, 6]
function culmPage(): string {
  const site = emptySite('Ada', look)
  site.centreMaxWidth = true
  const root = site.pages[0].root
  root.style = { base: { padding: 24 } }
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.style = { base: { gap: 16 } }
  f.root.children = [
    checkbox('a1', []),
    checkbox('a2', []),
    checkbox('a3', [['disabled', true]]),
    checkbox('a4', [['invalid', true]]),
    checkbox('a5', [['invalid', true]]),
    checkbox('a6', [['disabled', true]]),
  ]
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  let html = compiled.html
  for (const n of CHECKED) html = html.replace(`name="a${n}"`, `name="a${n}" checked`)
  assert.equal(html.match(/ checked /g)?.length, CHECKED.length)
  return html
}

const run = (n: number, states: State[]) => gate({ reference: withCss(reference), culm: withCss(culmPage()), selector: nth(n), states })

// Every cell is over the gate: the browser paints the box, its edge, its corners and the check mark itself (gap native-appearance), so no cell of any composition can pass. Each test pins the numbers of its composition and fails if one cell comes inside the gate, so the todo below cannot go stale.
const COMPOSITIONS: [string, number, State[]][] = [
  ['unchecked', 1, STATES],
  ['checked', 2, STATES],
  ['disabled', 3, ['rest']],
  ['aria-invalid', 4, STATES],
  ['checked and aria-invalid', 5, STATES],
  ['checked and disabled', 6, ['rest']],
]
for (const [name, n, states] of COMPOSITIONS)
  test(`shadcn.checkbox ${name} as rendered: every cell is over the gate (native-appearance)`, { timeout: 180_000 }, async (t) => {
    const cells = await run(n, states)
    assert.equal(cells.length, 6 * states.length) // 3 widths x 2 schemes x states
    t.diagnostic(line(cells))
    pinned(cells, ALL)
  })

test('shadcn.checkbox is 16 px square at the 12.8 px row font that makes it so', { timeout: 60_000 }, async () => {
  const { openPage } = await import('@culmjs/ui-base')
  const page = await openPage(`data:text/html;base64,${Buffer.from(culmPage()).toString('base64')}`, 1280, 900)
  try {
    const sizes = await page.eval<number[][]>("[...document.querySelectorAll('form input[type=checkbox]')].map((i) => { const r = i.getBoundingClientRect(); return [r.width, r.height] })")
    assert.deepEqual(sizes, Array(6).fill([16, 16]))
  } finally {
    await page.close()
  }
})

test.todo('gap native-appearance: core has no appearance decl and a tick box takes only the input decl (accent-color), so the browser paints the box, its edge, its corners (not rounded-[4px]), its check mark, and no shadow-xs or ring reaches it: every cell of every composition is over the gate (it also leaves no ring to fade: shadcn\'s checkbox says transition-shadow) (see SOURCE.md)')
test.todo('gap checked-attribute: core\'s field has no checked or default-checked prop, so a block cannot make a box that starts checked; the checked compositions add the attribute to the compiled page (see SOURCE.md)')
test.todo('gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the box stays clickable and focusable')
test.todo('gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)')
