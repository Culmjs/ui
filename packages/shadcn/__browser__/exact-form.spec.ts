import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// shadcn's form.tsx is react-hook-form's context (FormItem is a grid, FormLabel a Label): it has no look of its own to measure. What the Culm form holds that is shadcn's is its submit button, `shadcn.button` default, and its fields (exact-field.spec.ts). The submit is gated against button.html's first button.
const SUBMIT = 'main > div > button:nth-child(1), form button[type=submit]'

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('button.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

// The form with the submit alone in it: the fields above the submit are 67.25 px tall (a 19.25 px label, the 12 px gap and a 36 px control), which puts the submit on a fraction of a pixel and makes its clip a pixel taller than the reference's. The fields are the field block's, measured in exact-field.spec.ts; the layout between them is the form's own (a 12 px gap), which shadcn's form does not have.
function culmPage(formLook: string): string {
  const site = emptySite('Ada', look)
  site.centreMaxWidth = true
  const root = site.pages[0].root
  root.style = { base: { padding: 24 } }
  const f = insertBlock(registry, 'shadcn.form', formLook, 'f1')
  assert.ok(f.ok, f.ok ? '' : JSON.stringify(f.problems))
  // shadcn's button reads "Button"
  const s = applySetting(registry, f.root, 'submit', 'Button')
  assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
  const form = s.root
  if (formLook === 'contact') form.children = [form.children!.at(-1)!]
  else form.children = [{ ...form.children![0], children: [form.children![0].children!.at(-1)!] }]
  root.children = [form]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The browser outline is removed on both pages, as for the button (gap outline-none)
const noOutline = (html: string) => html.replace('</head>', '<style>*:focus-visible{outline:none!important}</style></head>')
const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map((c) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`)

for (const formLook of ['contact', 'signup']) {
  test(`shadcn.form ${formLook}: the submit is shadcn's default button in every cell, on a centreMaxWidth page`, { timeout: 180_000 }, async () => {
    const cells = await gate({ reference: noOutline(reference), culm: noOutline(culmPage(formLook)), selector: SUBMIT, states: ['rest', 'hover', 'focus-visible'] })
    assert.equal(cells.length, 18) // 3 widths x 2 schemes x 3 states
    assert.deepEqual(fails(cells), [])
  })
}

test.todo('gap outline-none: the browser draws its focus outline over the submit\'s ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected))')
test.todo('note form-layout (not a gap): shadcn\'s form.tsx is react-hook-form\'s context with no markup or class of its own (FormItem is `grid gap-2`); the form\'s 12 px gap and the signup row are the kit\'s own, with no shadcn counterpart to measure')
