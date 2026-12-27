import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { fails, figures, line, pinned, withCss } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

let reference: string
let page: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('collapsible.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
  page = culmPage()
})

// collapsible.html: 1 closed; 2 open
export function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = [1, 2].map((i) => {
    const r = insertBlock(registry, 'shadcn.collapsible', 'default', `c${i}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    return r.root as Node
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}
const nth = (n: number) => `main > div > :nth-child(${n})`
const trigger = (c: number) => `${nth(c)} button`
const CLICK = [trigger(2)]
// 3 px over in every cell: the two chevrons are filled round-capped outlines (a shape's stroke has butt caps), so their edge pixels differ from lucide's stroked path by the anti-aliasing, 3 px of 40,000 (the gate allows 10)
const REST = Array(6).fill(3)

// Both compositions match shadcn's demo at rest in every cell: the header (the h4 and the ghost icon button with the chevrons), the always-visible item, and, open, the two items below it.
// The open one is the Culm page after a real click on its button; the fade (150 ms) is over by the time the gate shoots (400 ms).
for (const [c, name] of [[1, 'closed'], [2, 'open']] as const)
  test(`shadcn.collapsible ${name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: nth(c), states: ['rest'], click: CLICK })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
    figures(cells, REST)
  })

// The trigger is shadcn's ghost icon button at size-8: hover and focus-visible are the button's own, measured on the button as the other blocks measure theirs, with the browser's focus outline removed on both pages (gap outline-none, SOURCE.md).
// A ghost button in dark has no hover change here (gap dark-after-state), and the chevrons are a shape, which has no hover layer: on a light hover shadcn's turn accent-foreground and ours keep foreground (gap collapsible-chevron-hover).
// Cells in gate order (width, scheme, state): the gap cells are the dark hovers and the light hovers.
const GAP = (c: { scheme: string; state: string }) => c.state === 'hover'
// hover: 40 px over in light (the chevrons keep foreground where shadcn's turn accent-foreground), 972 in dark (no hover fill: the chevrons are one colour there); rest and focus-visible are the chevrons' 3 px
const HOVER = [40, 972, 40, 972, 40, 972]
for (const [c, name] of [[1, 'closed'], [2, 'open']] as const)
  test(`shadcn.collapsible ${name}: the trigger matches shadcn at rest and on focus-visible; its hover is the gaps dark-after-state and collapsible-chevron-hover`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: withCss(reference), culm: withCss(page), selector: trigger(c), states: ['rest', 'hover', 'focus-visible'], click: CLICK })
    assert.equal(cells.length, 18)
    t.diagnostic(line(cells))
    pinned(cells, GAP)
    figures(cells, HOVER, GAP)
    figures(cells, Array(12).fill(3), (c) => !GAP(c))
  })

// A collapsible that is not clicked open is over the gate against the open markup (sensitivity)
test('a collapsible that is not clicked open is over the gate against the open markup (sensitivity)', { timeout: 120_000 }, async () => {
  const cells = await gate({ reference, culm: page, selector: nth(2), states: ['rest'] })
  assert.ok(cells.every((c) => c.over > 10), line(cells))
})

// A page whose content never fades or hides is over the gate closed: the content is display: none at rest, as shadcn's `hidden` is
test('a collapsible that shows its content closed is over the gate (sensitivity)', { timeout: 120_000 }, async () => {
  const wrong = page.replaceAll('data-s-expanded="off"', 'data-s-expanded="on"')
  assert.notEqual(wrong, page)
  const cells = await gate({ reference, culm: wrong, selector: nth(1), states: ['rest'] })
  assert.ok(cells.every((c) => c.over > 10), line(cells))
})

test.todo('gap dark-after-state: the ghost trigger in dark shows no hover change (dark:hover:bg-accent/50), via shadcn.button: 972 px over at 1280, 834 and 390 px')
test.todo('gap outline-none: the trigger draws the browser\'s focus outline over its ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected)), via shadcn.button; the cells above are measured with the outline removed on both pages')
test.todo('gap collapsible-chevron-hover: the chevrons are a shape (no hover layer, no currentColor paint): on a light hover the button turns accent-foreground and the chevrons keep foreground: 40 px over at 1280, 834 and 390 px')
