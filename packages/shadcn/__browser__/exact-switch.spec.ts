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
// switch.html: children 1 unchecked, 2 checked, 3 disabled, 4 aria-invalid (no class reacts to it), 5 size sm, 6 size sm checked. The element is Radix's <button role="switch">; on the Culm side it is the native <input type="checkbox">.
const nth = (n: number) => `main > div > button:nth-child(${n}), main form > label:nth-child(${n + 2}) > input`
const STATES: State[] = ['rest', 'hover', 'focus-visible']

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('switch.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function sw(id: string, settings: [string, string | boolean][]): Node {
  const r = insertBlock(registry, 'shadcn.switch', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  // test setup: no words (a bare field: the placeholder names it) and a posted name of its own
  root.props = { ...root.props, label: '', placeholder: 'Airplane mode', post: id }
  return root
}

// Core's field has no checked prop (gap checked-attribute): the checked switches add `checked` to the compiled page, a test-only change. The block has no sm size, so the sm compositions are the same node.
const CHECKED = [2, 6]
function culmPage(): string {
  const site = emptySite('Ada', look)
  site.centreMaxWidth = true
  const root = site.pages[0].root
  root.style = { base: { padding: 24 } }
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.style = { base: { gap: 16 } }
  f.root.children = [sw('a1', []), sw('a2', []), sw('a3', [['disabled', true]]), sw('a4', [['invalid', true]]), sw('a5', []), sw('a6', [])]
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  let html = compiled.html
  for (const n of CHECKED) html = html.replace(`name="a${n}"`, `name="a${n}" checked`)
  assert.equal(html.match(/ checked /g)?.length, CHECKED.length)
  return html
}

const run = (n: number, states: State[]) => gate({ reference: withCss(reference), culm: withCss(culmPage()), selector: nth(n), states })

// A switch is a 32 x 18.4 px track (24 x 14 at sm) and the Culm control a 16 px tick box, so the clips differ in size and every pixel of every cell counts: every cell is over the gate (gap native-appearance).
const COMPOSITIONS: [string, number, State[]][] = [
  ['unchecked', 1, STATES],
  ['checked', 2, STATES],
  ['disabled', 3, ['rest']],
  ['aria-invalid', 4, STATES],
  ['size sm', 5, STATES],
  ['size sm checked', 6, STATES],
]
for (const [name, n, states] of COMPOSITIONS)
  test(`shadcn.switch ${name} as rendered: every cell is over the gate (native-appearance)`, { timeout: 180_000 }, async (t) => {
    const cells = await run(n, states)
    assert.equal(cells.length, 6 * states.length)
    t.diagnostic(line(cells))
    pinned(cells, ALL)
  })

test('shadcn.switch is a 16 px tick box where shadcn\'s is 32 x 18.4 (24 x 14 at sm)', { timeout: 60_000 }, async () => {
  const size = async (html: string, sel: string) => {
    const page = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, 1280, 900)
    try {
      return await page.eval<number[][]>(`[...document.querySelectorAll(${JSON.stringify(sel)})].map((e) => { const r = e.getBoundingClientRect(); return [r.width, +r.height.toFixed(1)] })`)
    } finally {
      await page.close()
    }
  }
  assert.deepEqual(await size(reference, 'main > div > button'), [[32, 18.4], [32, 18.4], [32, 18.4], [32, 18.4], [24, 14], [24, 14]])
  assert.deepEqual(await size(culmPage(), 'form input[type=checkbox]'), Array(6).fill([16, 16]))
})

test.todo('gap native-appearance: core has no switch input type and no appearance decl, so a switch is the browser\'s own tick box, 16 px square, not a 32 x 18.4 px track with a 16 px thumb (24 x 14 and a 12 px thumb at sm): every cell of every composition is over the gate (it also leaves no thumb to slide: shadcn\'s thumb says transition-transform) (see SOURCE.md)')
test.todo('gap checked-attribute: core\'s field has no checked prop, so a block cannot make a switch that starts on; the checked compositions add the attribute to the compiled page (see SOURCE.md)')
test.todo('gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays clickable and focusable')
test.todo('gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)')
