import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER, type Cell, type State } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// native-select.html: children 1 rest, 2 data-size=sm, 3 disabled, 4 aria-invalid, 5 the first option reads "Choose one"
const nth = (n: number) => `main > div > div:nth-child(${n}) > select, main form > label:nth-child(${n + 2}) > select`
const ALL: State[] = ['rest', 'hover', 'focus-visible']

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('native-select.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function select(id: string, settings: [string, string | boolean][]): Node {
  const r = insertBlock(registry, 'shadcn.native-select', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  return root
}

// The five selects of native-select.html in a form. `centreMaxWidth` is on, as on every `culm init` site: only then do the height and padding of a field reach its control. The compositions with no text carry a blank placeholder, so the control draws only its box.
const BLANK: [string, string][] = [['placeholder', ' ']]
function culmPage(): string {
  const site = emptySite('Ada', look)
  site.centreMaxWidth = true
  const root = site.pages[0].root
  root.style = { base: { padding: 24 } }
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.style = { base: { gap: 16 } }
  f.root.children = [
    select('s1', BLANK),
    select('s2', [...BLANK, ['size', 'sm']]),
    select('s3', [...BLANK, ['disabled', true]]),
    select('s4', [...BLANK, ['invalid', true]]),
    select('s5', [['placeholder', 'Choose one']]),
  ]
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The same test setup as exact-input.spec.ts: the browser outline removed from both pages (outline-none) and Culm's fill made transparent in light (transparent-fill; dark's fill is the translucent `input/30` itself). Plus two for the select: the reference's chevron icon is hidden and the Culm select's browser arrow is removed (`appearance: none`; a node has no appearance decl and core draws no icon: gap select-chevron).
const BASE = '*:focus-visible{outline:none!important}'
const NO_CHEVRON_REF = '[data-slot=native-select-icon]{display:none!important}'
const NO_ARROW_CULM = 'select{appearance:none!important}'
const LIGHT_CLEAR = '@media (prefers-color-scheme: light){form select{background-color:transparent!important}}'
const pages = (asRendered = false) => ({
  reference: reference.replace('</head>', `<style>${BASE}${asRendered ? '' : NO_CHEVRON_REF}</style></head>`),
  culm: culmPage().replace('</head>', `<style>${BASE}${asRendered ? '' : NO_ARROW_CULM + LIGHT_CLEAR}</style></head>`),
})
const desc = (c: Cell) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`
const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map(desc)
/** The cells over the gate are exactly the gap's cells, and every gap cell is over: a gap that closed fails here, so its todo cannot go stale. */
const pinned = (cells: Cell[], gap: (c: Cell) => boolean) => {
  assert.deepEqual(fails(cells), cells.filter((c) => c.over > MAX_OVER && gap(c)).map(desc), 'a cell is over the gate outside the gap')
  assert.ok(cells.filter(gap).every((c) => c.over > MAX_OVER), `a gap cell is inside the gate: ${cells.filter(gap).filter((c) => c.over <= MAX_OVER).map(desc)}`)
}
const run = async (n: number, states: State[]) => {
  const p = pages()
  return gate({ reference: p.reference, culm: p.culm, selector: nth(n), states })
}
// dark:hover:bg-input/50 over dark:bg-input/30: a dark layer is written after the hover layer, so a hover cannot change the fill in dark (SOURCE.md, Gaps: dark-after-state)
const darkHover = (c: Cell) => c.scheme === 'dark' && c.state === 'hover'

test('shadcn.native-select rest matches shadcn in every cell but the dark hover fill', { timeout: 180_000 }, async (t) => {
  const cells = await run(1, ALL)
  assert.equal(cells.length, 18) // 3 widths x 2 schemes x 3 states
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  pinned(cells, darkHover)
})
test('shadcn.native-select size sm (32 px) matches shadcn in every cell but the dark hover fill', { timeout: 180_000 }, async () => {
  const cells = await run(2, ALL)
  assert.equal(cells.length, 18)
  pinned(cells, darkHover)
})
test('shadcn.native-select disabled matches shadcn at rest', { timeout: 180_000 }, async () => {
  const cells = await run(3, ['rest'])
  assert.equal(cells.length, 6)
  pinned(cells, () => false)
})
// dark:aria-invalid:ring-destructive/40 is a focus-only ring (SOURCE.md, Gaps: dark-after-state): the dark focus ring here is the light one, destructive/20
test('shadcn.native-select aria-invalid matches shadcn in every cell but the dark focus ring and the dark hover fill', { timeout: 180_000 }, async () => {
  const cells = await run(4, ALL)
  assert.equal(cells.length, 18)
  pinned(cells, (c) => darkHover(c) || (c.scheme === 'dark' && c.state === 'focus-visible'))
})
// text-sm is 14 px at every width; the control's floor is 16 px (field-font-floor)
test('shadcn.native-select with a selected "Choose one" is over the gate in every cell (the font floor)', { timeout: 180_000 }, async () => {
  const cells = await run(5, ALL)
  assert.equal(cells.length, 18)
  pinned(cells, () => true)
})

// As rendered: the browser arrow where shadcn draws its chevron (select-chevron), the opaque fill (transparent-fill) and the browser outline on focus (outline-none).
test('shadcn.native-select as rendered (browser arrow, opaque fill, browser outline): every rest cell is over the gate', { timeout: 180_000 }, async (t) => {
  const kept = await gate({ reference, culm: culmPage(), selector: nth(1), states: ['rest', 'focus-visible'] })
  t.diagnostic(`as rendered: ${kept.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', ')}`)
  assert.ok(kept.every((c) => c.over > MAX_OVER))
  const p = pages(true)
  const fill = await gate({ reference: p.reference.replace('</style>', `${NO_CHEVRON_REF}</style>`), culm: p.culm.replace('</style>', `${NO_ARROW_CULM}</style>`), selector: nth(1), states: ALL })
  t.diagnostic(`chevron and arrow removed, fill kept: ${fill.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', ')}`)
  assert.ok(fill.filter((c) => c.scheme === 'light' && c.state === 'focus-visible').every((c) => c.over > MAX_OVER), 'the light focus ring differs by the opaque fill alone')
})

test.todo('gap select-chevron: a node has no appearance decl and a field draws no icon, so the control keeps the browser arrow where shadcn draws a 16 px lucide chevron-down at 50% (right-3.5, muted-foreground); as rendered every rest cell is over the gate (see SOURCE.md)')
test.todo('gap transparent-fill: a node has no transparent colour, so the control is filled where shadcn leaves it clear (bg-transparent); light focus-visible is over the gate at every width (as rendered, see SOURCE.md)')
test.todo('gap dark-after-state: dark:hover:bg-input/50 and dark:aria-invalid:ring-destructive/40 sit on a state; core writes the dark layer after the hover and focus layers, so the dark hover fill stays input/30 and the dark invalid focus ring is the light one')
test.todo('gap field-font-floor: the control is at least 16 px; shadcn is text-sm, 14 px at every width: the selected text differs in every cell')
test.todo('gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable')
test.todo('gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)')
