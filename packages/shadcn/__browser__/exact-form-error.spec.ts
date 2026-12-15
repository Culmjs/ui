import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, openPage, type Cell, type State } from '@culmjs/ui-base'
import { fails, line, pinned, TEST_CSS, withCss } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// form-error.html: one invalid Field (label, aria-invalid input, FieldError). On the Culm side it is the form look `with-error` cut to its failed email: the column holding the field and its error.
const WHOLE = 'main > div > div:nth-child(1), main form > div'
const ERROR = 'main > div > div > div[role=alert], main form > div > p'
const CONTROL = 'main > div > div > input, main form input[name=email]'
const ALL: State[] = ['rest', 'hover', 'focus-visible']
// Test setup, as for the field (exact-field.spec.ts): the browser outline and the caret removed; the label to control gap-3 is 4 px (core fixes it: field-label-gap) with the 12 px to the error kept, so the reference's label and error margins are changed; a blank placeholder so the control draws only its box.
const GAP_4 = '[data-slot=field]{gap:4px!important}[data-slot=field-error]{margin-top:8px!important}'

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('form-error.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function culmPage(): string {
  const site = emptySite('Ada', look)
  site.centreMaxWidth = true
  site.pages[0].root.style = { base: { padding: 24 } }
  const f = insertBlock(registry, 'shadcn.form', 'with-error', 'f1')
  assert.ok(f.ok, f.ok ? '' : JSON.stringify(f.problems))
  f.root.style = { base: { gap: 16 } }
  const wrapper = f.root.children![1]
  wrapper.children![0].props = { ...wrapper.children![0].props, placeholder: ' ' }
  f.root.children = [wrapper]
  site.pages[0].root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}
const run = (selector: string, states: State[]) => gate({ reference: withCss(reference, TEST_CSS + GAP_4), culm: withCss(culmPage()), selector, states })
// dark:aria-invalid:ring-destructive/40 is a focus-only ring in dark (gap dark-after-state), as for the field
const darkInvalidRing = (c: Cell) => c.scheme === 'dark' && c.state === 'focus-visible'

test('shadcn.form with-error: the field and its FieldError (12 px under the control) match shadcn\'s invalid Field in every cell', { timeout: 180_000 }, async (t) => {
  const cells = await run(WHOLE, ['rest'])
  assert.equal(cells.length, 6) // 3 widths x 2 schemes
  t.diagnostic(line(cells))
  assert.deepEqual(fails(cells), [])
})

// As rendered (the reference's gap-3 kept) the column is 8 px shorter than shadcn's, so every cell is over (field-label-gap): this pins the transform above.
test('shadcn.form with-error as rendered (reference gap-3): the field and its error are over the gate in every cell', { timeout: 180_000 }, async (t) => {
  const cells = await gate({ reference: withCss(reference), culm: withCss(culmPage()), selector: WHOLE, states: ['rest'] })
  assert.equal(cells.length, 6)
  t.diagnostic(line(cells))
  pinned(cells, () => true)
})

test('shadcn.form with-error: the error alone is FieldError in every cell', { timeout: 180_000 }, async (t) => {
  const cells = await run(ERROR, ['rest'])
  assert.equal(cells.length, 6)
  t.diagnostic(line(cells))
  assert.deepEqual(fails(cells), [])
})

test('shadcn.form with-error: the failed control is exact at rest and hover, and in light on focus-visible', { timeout: 180_000 }, async (t) => {
  const cells = await run(CONTROL, ALL)
  assert.equal(cells.length, 18) // 3 widths x 2 schemes x 3 states
  t.diagnostic(line(cells))
  pinned(cells, darkInvalidRing)
})

test('shadcn.form with-error: the error sits 12 px under the control on both pages (shadcn\'s Field gap-3)', { timeout: 60_000 }, async () => {
  const gapOf = async (html: string, control: string, error: string) => {
    const page = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, 1280, 900)
    try {
      return await page.eval<number>(`document.querySelector(${JSON.stringify(error)}).getBoundingClientRect().top - document.querySelector(${JSON.stringify(control)}).getBoundingClientRect().bottom`)
    } finally {
      await page.close()
    }
  }
  assert.equal(await gapOf(reference, 'input', '[role=alert]'), 12) // gap-3
  assert.equal(await gapOf(withCss(reference, GAP_4), 'input', '[role=alert]'), 12) // label gap 4, error margin 8
  assert.equal(await gapOf(culmPage(), 'form input[name=email]', 'form > div > p'), 12)
})

test.todo('gap dark-after-state: dark:aria-invalid:ring-destructive/40 is the focus ring in dark; core writes the dark layer after the focus layer, so it would show at rest (the failed control, dark focus-visible)')
test.todo('gap field-label-gap: core puts a fixed 4 px between a field\'s label and its control; shadcn\'s Field is gap-3, 12 px: the whole field above is compared with the reference\'s label gap set to 4 px (see SOURCE.md)')
test.todo('note form-error (not a gap): core has no role="alert" and no aria-invalid attribute on a field: the error is a paragraph and the failed control is drawn by its border and ring (an invalid setting), not announced')
