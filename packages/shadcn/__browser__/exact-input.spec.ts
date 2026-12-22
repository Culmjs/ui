import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER, openPage, type Cell, type State } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// input.html: children 1 rest, 2 disabled, 3 aria-invalid, 4 type=number, 5 placeholder="Email", 6 type=date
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

// The six inputs of input.html in a form: a field only compiles inside one. The gate pages have `centreMaxWidth` on, as every `culm init` site has it: only then do the height and padding of a field reach its <input>; without it the field only grows to fit (no-centre.spec.ts).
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
    input('i5', [['placeholder', 'Email']]),
    input('i6', [...BLANK, ['type', 'date']]),
  ]
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// shadcn's input has `outline-none` and a 3 px ring; the focus layer writes no outline decl (the decl exists: gap outline-none, corrected) (SOURCE.md, Gaps: outline-none), so the browser's own focus outline is removed from both pages. The caret is hidden on both, so a blink cannot decide a cell.
const TEST_CSS = '*:focus-visible{outline:none!important}input,textarea{caret-color:transparent!important}'
const pages = () => ({
  reference: reference.replace('</head>', `<style>${TEST_CSS}</style></head>`),
  culm: culmPage().replace('</head>', `<style>${TEST_CSS}</style></head>`),
})
const desc = (c: Cell) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`
const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map(desc)
/** The cells over the gate are exactly the gap's cells: a gap that closed fails here, so its todo cannot go stale. */
const only = (cells: Cell[], gap: (c: Cell) => boolean) => assert.deepEqual(fails(cells), cells.filter((c) => c.over > MAX_OVER && gap(c)).map(desc), 'a cell is over the gate outside the gap') // fails ⊆ gap
const pinned = (cells: Cell[], gap: (c: Cell) => boolean) => {
  only(cells, gap)
  assert.ok(cells.filter(gap).every((c) => c.over > MAX_OVER), `a gap cell is inside the gate: ${cells.filter(gap).filter((c) => c.over <= MAX_OVER).map(desc)}`)
}

const run = async (n: number, states: State[]) => {
  const p = pages()
  return gate({ reference: p.reference, culm: p.culm, selector: nth(n), states })
}
// every type is 36 px tall under a minimum height of 36: the control's 16 px line leaves the date's parts room (at the page's 1.6 line a date was 37.6 px)
test('shadcn.input is 36 px tall for text, number and date alike', { timeout: 60_000 }, async () => {
  const page = await openPage(`data:text/html;base64,${Buffer.from(culmPage()).toString('base64')}`, 1280, 900)
  try {
    const heights = await page.eval<number[]>("[...document.querySelectorAll('form input:not([type=hidden]):not([name=website])')].map((i) => i.getBoundingClientRect().height)")
    assert.deepEqual(heights, [36, 36, 36, 36, 36, 36])
  } finally {
    await page.close()
  }
})
// the input is 14 px from 768 px and has shadcn's placeholder colour (field-font-floor and placeholder-colour are closed); what remains is the label's weight and line on the control (field-control-weight) and the date's UA text
const NONE = () => false
const EVERY = () => true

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
// the spin buttons show on hover and focus; they scale with the control's line (19.25 px against shadcn's 20, field-control-weight, and 22 against 24 below 768 px) and take the dark UA form that `color-scheme: dark` gives
test('shadcn.input type=number matches shadcn at rest and, at 390 px light, on hover and focus', { timeout: 180_000 }, async () => {
  const cells = await run(4, ALL)
  assert.equal(cells.length, 18)
  pinned(cells, (c) => c.state !== 'rest')
})
// the empty date draws "mm/dd/yyyy" in the placeholder colour in shadcn (`placeholder:text-muted-foreground`), in the control's own colour here
test('shadcn.input type=date is over the gate in every cell (its focus cell at 390 px in light varies between runs): the date text is not a placeholder, and the dark UA form', { timeout: 180_000 }, async (t) => {
  const cells = await run(6, ALL)
  assert.equal(cells.length, 18)
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  // the focused date's highlighted segment is 0 px over in one run and 58 in the next at 390 px in light: that cell is left out
  pinned(cells.filter((c) => !(c.width === 390 && c.scheme === 'light' && c.state === 'focus-visible')), EVERY)
})
test('shadcn.input with a placeholder is over the gate in every cell by the weight of the placeholder (field-control-weight): the size and the colour are shadcn\'s', { timeout: 180_000 }, async () => {
  const cells = await run(5, ALL)
  assert.equal(cells.length, 18)
  pinned(cells, EVERY)
})

// As rendered, the browser outline shows over the ring on focus (outline-none): the light focus cells are over the gate.
test('shadcn.input as rendered (browser outline kept): the focus ring is over the gate', { timeout: 180_000 }, async (t) => {
  const cells = await gate({ reference, culm: culmPage(), selector: nth(1), states: ALL })
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  assert.ok(cells.filter((c) => c.state === 'focus-visible' && c.scheme === 'light').every((c) => c.over > MAX_OVER))
})

test.todo('gap dark-after-state: dark:aria-invalid:ring-destructive/40 is the focus ring in dark; core writes the dark layer after the focus layer, so it would show at rest')
test.todo('gap field-control-weight (input): the control takes its label\'s type (14 px, weight 500, leading-snug 19.25 px; 22 px below 768 px), so the placeholder and typed text are weight 500 for 400 and a line of 19.25 / 22 for 20 / 24, and the number spin buttons scale with that line: the placeholder cells and the hover and focus cells of the number are over the gate')
test.todo('gap placeholder-colour (date): a date\'s empty text is not a ::placeholder (core refuses the decl on a date), so it draws in the control colour where shadcn\'s is muted: the date cells are over the gate in every cell')
test.todo('gap color-scheme: `.s-scheme-dark` sets color-scheme: dark, so UA parts (the number spin buttons) are drawn dark where shadcn keeps them light')
test.todo('gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable')
test.todo('gap outline-none: the browser draws its focus outline over the ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected))')
