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
// textarea.html: children 1 rest, 2 disabled, 3 aria-invalid, 4 placeholder="Message"
const nth = (n: number) => `main > div > textarea:nth-child(${n}), main form > label:nth-child(${n + 2}) > textarea`
const ALL: State[] = ['rest', 'hover', 'focus-visible']

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('textarea.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function textarea(id: string, settings: [string, string | boolean][]): Node {
  const r = insertBlock(registry, 'shadcn.textarea', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  return root
}

// The four textareas of textarea.html in a form. `centreMaxWidth` is on, as on every `culm init` site: only then do the height and padding of a field reach its control. The compositions with no text carry a blank placeholder, so the control draws only its box.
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
    textarea('t1', BLANK),
    textarea('t2', [...BLANK, ['disabled', true]]),
    textarea('t3', [...BLANK, ['invalid', true]]),
    textarea('t4', [['placeholder', 'Message']]),
  ]
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The same test setup as exact-input.spec.ts: the browser outline and the caret removed from both pages (outline-none). A core textarea has `rows="3"`, so at its 24 px line it is 90 px tall under the 64 px minimum where an empty `field-sizing-content` one is 64 (SOURCE.md, Gaps: textarea-rows): the Culm page pins its height to 64 so the cells measure the box, the fill and the ring; the as-rendered test below pins the height gap itself.
const TEST_CSS = '*:focus-visible{outline:none!important}input,textarea{caret-color:transparent!important}'
const FIT = 'form textarea{height:64px!important}'
const pages = () => ({
  reference: reference.replace('</head>', `<style>${TEST_CSS}</style></head>`),
  culm: culmPage().replace('</head>', `<style>${TEST_CSS}${FIT}</style></head>`),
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

test('shadcn.textarea rest matches shadcn in every cell', { timeout: 180_000 }, async (t) => {
  const cells = await run(1, ALL)
  assert.equal(cells.length, 18) // 3 widths x 2 schemes x 3 states
  t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
  pinned(cells, () => false)
})
test('shadcn.textarea disabled matches shadcn at rest', { timeout: 180_000 }, async () => {
  const cells = await run(2, ['rest'])
  assert.equal(cells.length, 6)
  pinned(cells, () => false)
})
// dark:aria-invalid:ring-destructive/40 is a focus-only ring (SOURCE.md, Gaps: dark-after-state): the dark focus ring here is the light one, destructive/20
test('shadcn.textarea aria-invalid matches shadcn in every cell but the dark focus ring', { timeout: 180_000 }, async () => {
  const cells = await run(3, ALL)
  assert.equal(cells.length, 18)
  pinned(cells, (c) => c.scheme === 'dark' && c.state === 'focus-visible')
})
// the size (14 px from 768 px) and the colour of the placeholder are shadcn's; its weight is the label's, 500 (field-control-weight): every cell is over the gate
test('shadcn.textarea with a placeholder is over the gate in every cell, by the weight of its text (field-control-weight)', { timeout: 180_000 }, async () => {
  const cells = await run(4, ALL)
  assert.equal(cells.length, 18)
  pinned(cells, () => true)
})

// As rendered: a core textarea has three rows, so its box is taller than shadcn's and every cell is over the gate (textarea-rows); the browser outline shows on focus (outline-none).
test('shadcn.textarea as rendered is 75.75 px (three rows of 19.25 px and its padding) against shadcn\'s 64 and over the gate in every cell: the three rows of core\'s textarea (a gap)', { timeout: 180_000 }, async () => {
  const cells = await gate({ reference, culm: culmPage(), selector: nth(1), states: ['rest'] })
  assert.ok(cells.every((c) => c.over > MAX_OVER), cells.map(desc).join(', '))
  const page = await openPage(`data:text/html;base64,${Buffer.from(culmPage()).toString('base64')}`, 1280, 900)
  try {
    assert.equal(await page.eval<number>(`document.querySelector('form textarea').getBoundingClientRect().height`), 75.75)
  } finally {
    await page.close()
  }
})
test('shadcn.textarea as rendered: the browser outline shows over the ring, so the focus cells are over the gate', { timeout: 180_000 }, async () => {
  const p = { reference, culm: culmPage().replace('</head>', `<style>input,textarea{caret-color:transparent!important}${FIT}</style></head>`) }
  const cells = await gate({ ...p, selector: nth(1), states: ['focus-visible'] })
  assert.ok(cells.every((c) => c.over > MAX_OVER), cells.map(desc).join(', '))
})

test.todo('gap dark-after-state: dark:aria-invalid:ring-destructive/40 is the focus ring in dark; core writes the dark layer after the focus layer, so it would show at rest')
test.todo('gap field-control-weight (textarea): the control takes its label\'s type (14 px, weight 500, leading-snug 19.25 px; 22 px below 768 px), so the placeholder and typed text are weight 500 for 400 and a line of 19.25 / 22 for 20 / 24: the placeholder cells are over the gate')
test.todo('gap textarea-rows: shadcn sizes an empty textarea by field-sizing-content (min-h-16, 64 px) and grows it with its text; core writes rows=3 and has no field-sizing decl, so the control is 75.75 px tall at a 19.25 px line (90 at 24) and scrolls past that')
test.todo('gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable')
test.todo('gap outline-none: the browser draws its focus outline over the ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected))')
