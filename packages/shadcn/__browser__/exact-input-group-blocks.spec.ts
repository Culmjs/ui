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
// input-group-blocks.html: children 1 a block-start addon over an input, 2 an input over a block-end addon, 3 a group holding a textarea, 4 an icon addon and an input
const box = (n: number) => `main > div > div:nth-of-type(${n}), main form > div:nth-of-type(${n})`
const ALL: State[] = ['rest', 'hover']

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('input-group-blocks.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function group(id: string, groupLook: string, settings: [string, string | boolean][] = []): Node {
  const r = insertBlock(registry, 'shadcn.input-group', groupLook, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  return root
}

// The four groups of input-group-blocks.html in a form, on a page with `centreMaxWidth` (every `culm init` site has it).
function culmPage(): string {
  const site = emptySite('Ada', look)
  site.centreMaxWidth = true
  const root = site.pages[0].root
  root.style = { base: { padding: 24 } }
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.style = { base: { gap: 16 } }
  f.root.children = [group('g1', 'block-start'), group('g2', 'block-end'), group('g3', 'textarea'), group('g4', 'icon')]
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The same test setup as exact-input-group.spec.ts: the outline and the caret removed. The placeholders are hidden on both pages, so the gate measures the boxes (the font floor and the placeholder colour are the input gaps). A core textarea has three rows: the Culm one is pinned to 64 px (SOURCE.md, Gaps: textarea-rows).
const TEST_CSS = '*:focus-visible{outline:none!important}input,textarea{caret-color:transparent!important}input::placeholder,textarea::placeholder{color:transparent!important}'
const FIT = 'form textarea{height:64px!important}'
const pages = () => ({
  reference: reference.replace('</head>', `<style>${TEST_CSS}</style></head>`),
  culm: culmPage().replace('</head>', `<style>${TEST_CSS}${FIT}</style></head>`),
})
const desc = (c: Cell) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`
const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map(desc)
const pinned = (cells: Cell[], gap: (c: Cell) => boolean) => {
  assert.deepEqual(fails(cells), cells.filter((c) => c.over > MAX_OVER && gap(c)).map(desc), 'a cell is over the gate outside the gap')
  assert.ok(cells.filter(gap).every((c) => c.over > MAX_OVER), `a gap cell is inside the gate: ${cells.filter(gap).filter((c) => c.over <= MAX_OVER).map(desc)}`)
}
const run = async (n: number, states: State[]) => {
  const p = pages()
  return gate({ reference: p.reference, culm: p.culm, selector: box(n), states })
}
// md:text-sm is 14 px from 768 px, the control's floor is 16 px (field-font-floor): shadcn's input in a column group is 33 px tall there, 34 here, so the group is a pixel shorter in shadcn
const WIDE = (c: Cell) => c.width >= 768
// resize-none: a node has no resize decl, so the browser's grip shows in the corner of the textarea, a few pixels in light and more on the dark fill (textarea-resize)
const GRIP = (c: Cell) => c.scheme === 'dark'
const CASES: [number, string, (c: Cell) => boolean][] = [
  [1, 'block-start addon over the input matches shadcn at 390 px; the font floor is the gap', WIDE],
  [2, 'block-end addon under the input matches shadcn at 390 px; the font floor is the gap', WIDE],
  [3, 'textarea group matches shadcn in light; the resize grip is the gap in dark', GRIP],
  [4, 'icon addon matches shadcn in every cell', () => false],
]
for (const [n, name, gap] of CASES) {
  test(`shadcn.input-group ${name}`, { timeout: 180_000 }, async (t) => {
    const cells = await run(n, ALL)
    assert.equal(cells.length, 12) // 3 widths x 2 schemes x 2 states
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
    pinned(cells, gap)
  })
}

// The grip is the whole difference: with `resize: none` set by the test page every cell is exact
test('shadcn.input-group textarea group with the browser grip removed matches shadcn in every cell', { timeout: 180_000 }, async () => {
  const p = pages()
  const cells = await gate({ reference: p.reference, culm: p.culm.replace('</head>', '<style>textarea{resize:none!important}</style></head>'), selector: box(3), states: ALL })
  assert.equal(cells.length, 12)
  pinned(cells, () => false)
})

test.todo('gap textarea-resize: shadcn\'s InputGroupTextarea is resize-none; a node has no resize decl, so the browser draws its resize grip in the textarea\'s corner (a few pixels in light, 18 over the gate in dark)')
