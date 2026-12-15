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
// input-group.html: children 1 addon at the start and input, 2 input and button at the end, 3 the first disabled, 4 the first invalid.
const box = (n: number) => `main > div > div:nth-of-type(${n}), main form > div:nth-of-type(${n})`
const button = `main > div > div:nth-of-type(2) button, main form > div:nth-of-type(2) button`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('input-group.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function group(id: string, groupLook: string, settings: [string, string | boolean][]): Node {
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

// The four groups of input-group.html in a form. `centreMaxWidth` is on, as on every `culm init` site: only then do the height and padding of a field reach its control. The compositions with no text carry a blank placeholder, so the control draws only its box.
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
    group('g1', 'start', BLANK),
    group('g2', 'end', BLANK),
    group('g3', 'start', [...BLANK, ['disabled', true]]),
    group('g4', 'start', [...BLANK, ['invalid', true]]),
  ]
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The same test setup as exact-input.spec.ts: the browser outline and the caret removed from both pages (outline-none), and Culm's fill made transparent in light (transparent-fill).
const TEST_CSS = '*:focus-visible{outline:none!important}input{caret-color:transparent!important}'
const LIGHT_CLEAR = '@media (prefers-color-scheme: light){form input{background-color:transparent!important}}'
const pages = (asRendered = false) => ({
  reference: reference.replace('</head>', `<style>${TEST_CSS}</style></head>`),
  culm: culmPage().replace('</head>', `<style>${TEST_CSS}${asRendered ? '' : LIGHT_CLEAR}</style></head>`),
})
const desc = (c: Cell) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`
const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map(desc)
/** The cells over the gate are exactly the gap's cells, and every gap cell is over: a gap that closed fails here, so its todo cannot go stale. */
const pinned = (cells: Cell[], gap: (c: Cell) => boolean) => {
  assert.deepEqual(fails(cells), cells.filter((c) => c.over > MAX_OVER && gap(c)).map(desc), 'a cell is over the gate outside the gap')
  assert.ok(cells.filter(gap).every((c) => c.over > MAX_OVER), `a gap cell is inside the gate: ${cells.filter(gap).filter((c) => c.over <= MAX_OVER).map(desc)}`)
}
const run = async (selector: string, states: State[]) => {
  const p = pages()
  return gate({ reference: p.reference, culm: p.culm, selector, states })
}
const dark = (c: Cell) => c.scheme === 'dark'
// In dark the group's border (a translucent colour) lies over the group's own fill in shadcn; here the fill is on the children, inside the border (SOURCE.md, Gaps: input-group-dark-fill)
test('shadcn.input-group start matches shadcn in light in every cell; dark is the fill gap', { timeout: 180_000 }, async (t) => {
  const cells = await run(box(1), ['rest', 'hover'])
  assert.equal(cells.length, 12)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  pinned(cells, dark)
})
test('shadcn.input-group end matches shadcn in light in every cell; dark is the fill gap', { timeout: 180_000 }, async (t) => {
  const cells = await run(box(2), ['rest', 'hover'])
  assert.equal(cells.length, 12)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  pinned(cells, dark)
})
// the addon and the input at 50% (group-data-[disabled=true]/input-group:opacity-50, disabled:opacity-50): the group keeps its border and fill, which the children's opaque fills cannot (transparent-fill)
test('shadcn.input-group disabled matches shadcn in light at rest; dark is the fill gap', { timeout: 180_000 }, async (t) => {
  const cells = await run(box(3), ['rest'])
  assert.equal(cells.length, 6)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
  pinned(cells, dark)
})
test('shadcn.input-group invalid matches shadcn in light at rest (the destructive border)', { timeout: 180_000 }, async (t) => {
  const cells = await run(box(4), ['rest'])
  assert.equal(cells.length, 6)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
  pinned(cells, dark)
})
// InputGroupButton (ghost, xs): 24 px, text-sm, rounded 5 px, muted-foreground; its hover is the ghost's accent fill
test('shadcn.input-group button matches shadcn\'s InputGroupButton in light at rest, on hover and on focus; dark is the fill gap', { timeout: 180_000 }, async (t) => {
  const cells = await run(button, ['rest', 'hover', 'focus-visible'])
  assert.equal(cells.length, 18)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  pinned(cells, dark)
})

// As rendered (the children's fills opaque in light, the browser outline kept): the corner pixels of the group's border differ.
test('shadcn.input-group as rendered (opaque fills): the light rest cells are over the gate by the corner pixels', { timeout: 180_000 }, async (t) => {
  const p = pages(true)
  const cells = await gate({ reference: p.reference, culm: p.culm, selector: box(1), states: ['rest'] })
  t.diagnostic(`as rendered: ${cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', ')}`)
  assert.ok(cells.filter((c) => c.scheme === 'light').every((c) => c.over > MAX_OVER))
})

test.todo('gap group-focus: shadcn rings the group (border-ring and a 3 px ring-ring/50) when its input has focus-visible (has-[[data-slot=input-group-control]:focus-visible]); a node cannot style a parent by its child\'s focus, so the group does not change (ring: 10168 px over at 1280, 6600 at 834, 3048 at 390 in light, measured by hand because the gate focuses the clipped element itself)')
test.todo('gap input-group-dark-fill: dark:bg-input/30 is on the group in shadcn and the input has no fill; a node has no transparent colour, so each child carries the fill and the group none: the group\'s translucent border lies over the page, not over the fill (2666 px at 1280 for the start look), the button\'s margin is not filled (about 1000 px), a disabled group fades the children\'s fills (44314)')
test.todo('gap transparent-fill: a node has no transparent colour, so the input is filled where shadcn leaves it clear (bg-transparent); the corner pixels of the group\'s border differ as rendered (see SOURCE.md)')
test.todo('gap dark-after-state: the ghost button\'s dark:hover:bg-accent/50 and the dark:has-[aria-invalid]:ring-destructive/40 sit on a state; core writes the dark layer after the hover layer, so the button\'s dark fill does not change on hover')
test.todo('gap has-child-layout: shadcn\'s input pads by its siblings (has-[>[data-align=inline-start]]:[&>input]:pl-2, pr-2 at the end, and the button\'s negative margin has-[>button]:mr-[-0.45rem]); the look sets each padding itself, so adding or removing an addon does not move the input\'s padding')
test.todo('gap disabled-attribute: core has no disabled prop on a field or a button here; the disabled setting draws the 50% opacity and the input stays editable and focusable')
test.todo('gap outline-none: the browser draws its focus outline over the input and button (a node has no outline decl)')
