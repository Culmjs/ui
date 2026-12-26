import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { fails, line, withCss } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// button-group.html: 1 horizontal, three outline buttons; 2 vertical, the same; 3 horizontal, two secondary buttons with a separator; 4 vertical, the same; 5 horizontal, a ButtonGroupText then an outline button;
// 6 vertical, the same; 7 horizontal, three default buttons
const COMPOSITIONS: { name: string; look: string; set?: [string, string][]; buttons: number[]; outline: boolean }[] = [
  { name: 'horizontal, outline', look: 'default', buttons: [1, 2, 3], outline: true },
  { name: 'vertical, outline', look: 'vertical', buttons: [1, 2, 3], outline: true },
  { name: 'horizontal with a separator, secondary', look: 'separated', buttons: [1, 3], outline: false },
  { name: 'vertical with a separator, secondary', look: 'vertical-separated', buttons: [1, 3], outline: false },
  { name: 'horizontal with text, outline', look: 'text', buttons: [2], outline: true },
  { name: 'vertical with text, outline', look: 'vertical-text', buttons: [2], outline: true },
  { name: 'horizontal, default variant', look: 'default', set: [['variant', 'default']], buttons: [1, 2, 3], outline: false },
]
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('button-group.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The seven groups of button-group.html in the same column: padding 24, gap 16. */
export function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.button-group', c.look, `g${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let n: Node = r.root
    for (const [k, v] of c.set ?? []) {
      const s = applySetting(registry, n, k, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      n = s.root
    }
    return n
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return withCss(compiled.html)
}
let page: string
before(() => {
  page = culmPage()
})

// The whole group at rest, in the ring-less gate (the browser's focus outline taken off on both pages, as the button's cells are).
for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.button-group ${c.name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: withCss(reference), culm: page, selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// Hover and focus-visible go to one button each (the gate hovers and focuses the element it clips): the first, a middle and the last button of a group, each with its own corners and shared edge.
// The dark hover of an outline button is `dark:hover:bg-input/50`: core's `darkHover` layer on New York's outline button draws it, so every cell is exact.
for (const [i, c] of COMPOSITIONS.entries())
  for (const b of c.buttons) {
    test(`shadcn.button-group ${c.name}, button ${b} matches shadcn on hover and focus-visible in every cell`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference: withCss(reference), culm: page, selector: `${nth(i + 1)} > :nth-child(${b})`, states: ['hover', 'focus-visible'] })
      assert.equal(cells.length, 12)
      t.diagnostic(line(cells))
      assert.deepEqual(fails(cells), [])
    })
  }

// the corners and the shared edge are what the rest cells measure: a button that keeps its own 8 px corners, or its border where it meets the next, is over the gate
test('a group whose buttons keep their own corners is over the gate (sensitivity)', async () => {
  const wrong = page.replaceAll('border-radius:0px 8px 8px 0px', 'border-radius:8px')
  assert.notEqual(wrong, page)
  const cells = await gate({ reference: withCss(reference), culm: wrong, selector: nth(1), states: ['rest'] })
  assert.ok(cells.every((c) => c.over > 10), line(cells))
})

test.todo('gap outline-none: a button of the group draws the browser\'s own focus outline over its ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected)), as shadcn.button does; the cells above are measured with the outline removed on both pages')
