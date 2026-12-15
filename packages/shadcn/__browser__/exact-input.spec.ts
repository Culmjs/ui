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
// input.html: children 1 rest, 2 disabled, 3 aria-invalid, 4 type=number, 5 type=date, 6 placeholder="Email"
const nth = (n: number) => `main > div > input:nth-child(${n}), main form > label:nth-child(${n + 2}) > input`
const ALL: State[] = ['rest', 'hover', 'focus-visible']

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('input.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function input(id: string, settings: [string, string | boolean][]): Node {
  const r = insertBlock(registry, 'shadcn.input', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  return root
}

// The six inputs of input.html in a form: a field only compiles inside one. The gate pages need `centreMaxWidth` on, as every `culm init` site has it: only then do the height and padding of a field reach its <input>.
// Compositions with no text carry a blank placeholder, so the control draws nothing but its box (the placeholder composition below draws "Email").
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
    input('i1', BLANK),
    input('i2', [...BLANK, ['disabled', true]]),
    input('i3', [...BLANK, ['invalid', true]]),
    input('i4', [...BLANK, ['type', 'number']]),
    input('i5', [...BLANK, ['type', 'date']]),
    input('i6', [['placeholder', 'Email']]),
  ]
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// shadcn's input has `outline-none` and a 3 px ring; a node has no outline decl (SOURCE.md, Gaps: outline-none), so the browser's own focus outline is removed from both pages. The caret is hidden on both, so a blink cannot decide a cell.
const TEST_CSS = '*:focus-visible{outline:none!important}input,textarea{caret-color:transparent!important}'
// A node has no transparent colour: the control's fill is opaque, where `bg-transparent` shows the page. In light that moves the pixels at the rounded corners (SOURCE.md, Gaps: transparent-fill), so the cells that measure everything else are taken with the fill made transparent on Culm's page, in light only (dark's fill is the translucent `input/30` itself).
const pages = (asRendered = false) => ({
  reference: reference.replace('</head>', `<style>${TEST_CSS}</style></head>`),
  culm: culmPage().replace('</head>', `<style>${TEST_CSS}${asRendered ? '' : '@media (prefers-color-scheme: light){form input{background-color:transparent!important}}'}</style></head>`),
})
const desc = (c: Cell) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`
const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map(desc)
/** The cells over the gate are exactly the gap's cells: a gap that closed fails here, so its todo cannot go stale. */
const only = (cells: Cell[], gap: (c: Cell) => boolean) => assert.deepEqual(fails(cells), cells.filter((c) => c.over > MAX_OVER && gap(c)).map(desc), 'a cell is over the gate outside the gap') // fails ⊆ gap
const pinned = (cells: Cell[], gap: (c: Cell) => boolean) => {
  only(cells, gap)
  assert.ok(cells.filter(gap).every((c) => c.over > MAX_OVER), `a gap cell is inside the gate: ${cells.filter(gap).filter((c) => c.over <= MAX_OVER).map(desc)}`)
}

const run = async (n: number, states: State[], asRendered = false) => {
  const p = pages(asRendered)
  return gate({ reference: p.reference, culm: p.culm, selector: nth(n), states })
}
// the md:text-sm of shadcn's input is 14 px from 768 px; the control's floor is 16 px (field-font-floor)
const WIDE = (c: Cell) => c.width >= 768
const NONE = () => false

test('shadcn.input rest matches shadcn in every cell', { timeout: 180_000 }, async (t) => {
  const cells = await run(1, ALL)
  assert.equal(cells.length, 18) // 3 widths x 2 schemes x 3 states
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  pinned(cells, NONE)
})
test('shadcn.input disabled matches shadcn at rest', { timeout: 180_000 }, async () => {
  const cells = await run(2, ['rest'])
  assert.equal(cells.length, 6)
  pinned(cells, NONE)
})
// dark:aria-invalid:ring-destructive/40 is a focus-only ring (SOURCE.md, Gaps: dark-after-state): the dark focus ring here is the light one, destructive/20
test('shadcn.input aria-invalid matches shadcn in every cell but the dark focus ring', { timeout: 180_000 }, async () => {
  const cells = await run(3, ALL)
  assert.equal(cells.length, 18)
  pinned(cells, (c) => c.scheme === 'dark' && c.state === 'focus-visible')
})
// the spin buttons show on hover and focus; they scale with the control's font (14 px against the 16 px floor from 768 px) and take the dark UA form that `color-scheme: dark` gives
test('shadcn.input type=number matches shadcn at rest and, at 390 px light, on hover and focus', { timeout: 180_000 }, async () => {
  const cells = await run(4, ALL)
  assert.equal(cells.length, 18)
  pinned(cells, (c) => c.state !== 'rest' && (WIDE(c) || c.scheme === 'dark'))
})
// the empty date draws "mm/dd/yyyy" in the placeholder colour in shadcn (`placeholder:text-muted-foreground`), in the control's own colour here
test('shadcn.input type=date is over the gate in every cell: the placeholder colour and the font floor (gaps)', { timeout: 180_000 }, async () => {
  const cells = await run(5, ALL)
  assert.equal(cells.length, 18)
  pinned(cells, () => true)
})
test('shadcn.input with a placeholder matches shadcn at 390 px in light; the font floor and the dark placeholder colour are the gaps', { timeout: 180_000 }, async () => {
  const cells = await run(6, ALL)
  assert.equal(cells.length, 18)
  pinned(cells, (c) => WIDE(c) || c.scheme === 'dark')
})

// As rendered: the opaque fill moves the light corner pixels (transparent-fill) and the browser outline shows on focus (outline-none). Measured, and the cells that decide it are pinned.
test('shadcn.input as rendered (opaque fill, browser outline kept): the light focus ring is over the gate', { timeout: 180_000 }, async (t) => {
  const p = { reference, culm: culmPage() }
  const cells = await gate({ ...p, selector: nth(1), states: ALL })
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  assert.ok(cells.filter((c) => c.state === 'focus-visible').every((c) => c.over > MAX_OVER))
  const fill = await run(1, ALL, true)
  t.diagnostic(`outline removed, fill kept: ${fill.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', ')}`)
  assert.ok(fill.filter((c) => c.scheme === 'light' && c.state === 'focus-visible').every((c) => c.over > MAX_OVER), 'the light focus ring differs by the opaque fill alone')
})

test.todo('gap transparent-fill: a node has no transparent colour, so the control is filled where shadcn leaves it clear (bg-transparent); light, focus-visible: 43 px over at every width; aria-invalid light rest 16')
test.todo('gap dark-after-state: dark:aria-invalid:ring-destructive/40 is the focus ring in dark; core writes the dark layer after the focus layer, so it would show at rest')
test.todo('gap field-font-floor: the control is at least 16 px (font-size:max(16px,1em)); shadcn is text-base md:text-sm, 14 px from 768 px: placeholder text and the number spin buttons differ at 1280 and 834 px')
test.todo('gap placeholder-colour: a node has no ::placeholder decl; the browser draws its own placeholder colour (dark: 248 px over at 390 px) and the empty date text in the control colour')
test.todo('gap color-scheme: `.s-scheme-dark` sets color-scheme: dark, so UA parts (the number spin buttons) are drawn dark where shadcn keeps them light')
test.todo('gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable')
test.todo('gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)')
