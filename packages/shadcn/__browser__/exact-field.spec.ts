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
// field.html: children 1 rest, 2 disabled, 3 invalid. The box is the whole Field (the label and the control); the control is its input, the element Tab reaches.
const box = (n: number) => `main > div > div:nth-child(${n}), main form > label:nth-child(${n + 2})`
const nth = (n: number) => `main > div > div:nth-child(${n}) > input, main form > label:nth-child(${n + 2}) > input`
const ALL: State[] = ['rest', 'hover', 'focus-visible']

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('field.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function field(id: string, settings: [string, string | boolean][]): Node {
  const r = insertBlock(registry, 'shadcn.field', 'text', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  return root
}

// The three fields of field.html in a form. `centreMaxWidth` is on, as on every `culm init` site: only then do the height and padding of a field reach its control. The compositions with no text carry a blank placeholder, so the control draws only its box.
const BLANK: [string, string][] = [['placeholder', ' ']]
function culmPage(centre = true): string {
  const site = emptySite('Ada', look)
  site.centreMaxWidth = centre
  const root = site.pages[0].root
  root.style = { base: { padding: 24 } }
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.style = { base: { gap: 16 } }
  f.root.children = [
    field('a1', BLANK),
    field('a2', [...BLANK, ['disabled', true]]),
    field('a3', [...BLANK, ['invalid', true]]),
  ]
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The same test setup as exact-input.spec.ts: the browser outline and the caret removed from both pages (outline-none), and Culm's fill made transparent in light (transparent-fill). For the box (label and control) the reference's gap-3 is set to 4 px, which is core's fixed gap between a field's label and its control (gap field-label-gap); the control cells need no such change, the clip is the control alone.
const TEST_CSS = '*:focus-visible{outline:none!important}input,textarea{caret-color:transparent!important}'
const GAP_4 = '[data-slot=field]{gap:4px!important}'
const LIGHT_CLEAR = '@media (prefers-color-scheme: light){form input{background-color:transparent!important}}'
const pages = (opts: { gap4?: boolean; clear?: boolean } = {}) => ({
  reference: reference.replace('</head>', `<style>${TEST_CSS}${opts.gap4 ? GAP_4 : ''}</style></head>`),
  culm: culmPage().replace('</head>', `<style>${TEST_CSS}${opts.clear === false ? '' : LIGHT_CLEAR}</style></head>`),
})
const desc = (c: Cell) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`
const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map(desc)
/** The cells over the gate are exactly the gap's cells, and every gap cell is over: a gap that closed fails here, so its todo cannot go stale. */
const pinned = (cells: Cell[], gap: (c: Cell) => boolean) => {
  assert.deepEqual(fails(cells), cells.filter((c) => c.over > MAX_OVER && gap(c)).map(desc), 'a cell is over the gate outside the gap')
  assert.ok(cells.filter(gap).every((c) => c.over > MAX_OVER), `a gap cell is inside the gate: ${cells.filter(gap).filter((c) => c.over <= MAX_OVER).map(desc)}`)
}
const control = async (n: number, states: State[]) => {
  const p = pages()
  return gate({ reference: p.reference, culm: p.culm, selector: nth(n), states })
}
const whole = async (n: number) => {
  const p = pages({ gap4: true })
  return gate({ reference: p.reference, culm: p.culm, selector: box(n), states: ['rest'] })
}
// dark:aria-invalid:ring-destructive/40 is a focus-only ring (SOURCE.md, Gaps: dark-after-state): the dark focus ring here is the light one
const darkInvalidRing = (c: Cell) => c.scheme === 'dark' && c.state === 'focus-visible'

test('shadcn.field control matches shadcn at rest, on hover and on focus in every cell', { timeout: 180_000 }, async () => {
  const cells = await control(1, ALL)
  assert.equal(cells.length, 18) // 3 widths x 2 schemes x 3 states
  pinned(cells, () => false)
})
test('shadcn.field label and control match shadcn at rest, with the label gap at 4 px', { timeout: 180_000 }, async () => {
  const cells = await whole(1)
  assert.equal(cells.length, 6)
  pinned(cells, () => false)
})
test('shadcn.field disabled: the label and the control are at 50%, as in shadcn', { timeout: 180_000 }, async () => {
  const [a, b] = await Promise.all([control(2, ['rest']), whole(2)])
  assert.equal(a.length + b.length, 12)
  pinned([...a, ...b], () => false)
})
test('shadcn.field invalid: the label text and the border are destructive; the control is exact but for the dark focus ring', { timeout: 180_000 }, async () => {
  const [a, b] = await Promise.all([control(3, ALL), whole(3)])
  assert.equal(a.length, 18)
  pinned(a, darkInvalidRing)
  pinned(b, () => false)
})

// As rendered the label sits 4 px under shadcn's 12 px gap: the field is 8 px shorter and the control 8 px higher (field-label-gap).
test('shadcn.field as rendered (reference gap-3): the whole field is over the gate in every cell, the control is not', { timeout: 180_000 }, async (t) => {
  const p = pages()
  const cells = await gate({ reference: p.reference, culm: p.culm, selector: box(1), states: ['rest'] })
  t.diagnostic(`as rendered: ${cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', ')}`)
  assert.equal(cells.length, 6)
  assert.ok(cells.every((c) => c.over > MAX_OVER))
})

// Without centreMaxWidth the height and padding go to the label and the control keeps core's 44 px minimum (9.6 px and 12.8 px padding): a 36 px label holding a 44 px control (centre-sizing).
test('shadcn.field on a site without centreMaxWidth: the control is 44 px, not 36, and is over the gate in every cell', { timeout: 180_000 }, async (t) => {
  const p = pages()
  const cells = await gate({ reference: p.reference, culm: culmPage(false).replace('</head>', `<style>${TEST_CSS}</style></head>`), selector: nth(1), states: ['rest'] })
  t.diagnostic(`no centre: ${cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', ')}`)
  assert.equal(cells.length, 6)
  assert.ok(cells.every((c) => c.over > MAX_OVER))
})

test.todo('gap centre-sizing: core moves a field\'s height and padding from the label to the control only under centreMaxWidth (emptySite and any site without it do not have it); without it the label is 36 px holding a 44 px control: the control is over the gate in every cell (69540 px at 1280, see SOURCE.md)')
test.todo('gap field-label-gap: core puts a fixed 4 px between a field\'s label and its control (no gap decl); shadcn\'s Field is flex-col gap-3, 12 px; the whole field is over the gate in every cell as rendered (see SOURCE.md)')
test.todo('unbuilt field-parts (scope, not a core gap): FieldSet, FieldLegend, FieldGroup, FieldDescription, FieldError, FieldSeparator, FieldContent, FieldTitle and the horizontal and responsive orientations are not blocks of their own: a core field draws one label and one control; compose them from column, text and divider nodes')
test.todo('gap transparent-fill: a node has no transparent colour, so the control is filled where shadcn leaves it clear (bg-transparent); light focus-visible is over the gate at every width (as rendered, see SOURCE.md)')
test.todo('gap dark-after-state: dark:aria-invalid:ring-destructive/40 is the focus ring in dark; core writes the dark layer after the focus layer, so it would show at rest')
test.todo('gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable')
test.todo('gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)')
