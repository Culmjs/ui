import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { ALL, fails, figures, line, pinned } from './pins.ts'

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
const CLICK = [`${nth(2)} > summary`]
const trigger = (c: number) => `${nth(c)} :is(summary, button)`

// Both compositions match shadcn at rest in every cell: the closed heading alone, and the open one with its two bordered items (the 8 px of the root's gap-2, 36 px items with a 1 px border and 8 px corners).
for (const [c, name] of [[1, 'closed'], [2, 'open']] as const)
  test(`shadcn.collapsible ${name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: nth(c), states: ['rest'], click: CLICK })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
    figures(cells, Array(6).fill(0))
  })

// The trigger is a bare button in shadcn (no class string) and the summary here: hover changes nothing in either, and the focus-visible outline is the browser's on both. shadcn's is the `auto` outline in the colour of the base rule
// `* { outline-ring/50 }` (theme.css), the summary's is the browser's default colour, and a node has no `outline` decl (gap collapsible-focus-outline, the badge's and the marker's gap again): pinned both ways as rendered, light then dark.
const RING = (c: { state: string }) => c.state === 'focus-visible'
const FOCUS = [1488, 2240, 1488, 2240, 1456, 2192]
for (const [c, name] of [[1, 'closed'], [2, 'open']] as const)
  test(`shadcn.collapsible ${name}: hover is exact, focus-visible is over by the outline colour alone (gap collapsible-focus-outline)`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: nth(c), focus: trigger(c), states: ['rest', 'hover', 'focus-visible'], click: CLICK })
    assert.equal(cells.length, 18)
    t.diagnostic(line(cells))
    pinned(cells, RING)
    figures(cells, FOCUS, RING)
    figures(cells, Array(12).fill(0), (c) => !RING(c))
  })

// With the outline removed on both pages nothing differs but nothing is drawn either, so it shows nothing: the same cells as rendered above are the measurement.
test('a collapsible that is not clicked open is over the gate against the open markup (sensitivity)', { timeout: 120_000 }, async () => {
  const cells = await gate({ reference, culm: page, selector: nth(2), states: ['rest'] })
  assert.ok(cells.every((c) => c.over > 10), line(cells))
})

// Other design (gap collapsible-trigger-button): the heading as a button that toggles a popover holding the content, so the trigger could be a button. A popover is in the top layer, out of the flow (position fixed, centred by the browser),
// so the open content does not follow the heading: the open composition is over the gate where the details' is exact. Measured with the heading button as the exact shadcn ghost button's text colour and no other style.
test('other design: the content as a popover opened by a button is not in the flow, so the open collapsible is over the gate', { timeout: 180_000 }, async (t) => {
  const site = emptySite('Ada', look)
  site.pages[0].root.style = { base: { padding: 24, gap: 16 } }
  const mk = (id: string): Node => {
    const r = insertBlock(registry, 'shadcn.collapsible', 'default', id)
    assert.ok(r.ok)
    const root = r.root as Node
    const content = root.children![0]
    content.props = { layer: 'popover-auto' }
    const heading: Node = { id: `${id}.t`, kind: 'button', name: 'Heading', slot: {}, props: { label: String(root.props!.summary), opens: content.id, command: 'toggle-popover' }, style: { base: { size: 14, lineHeight: 20 / 14, weight: 600, color: { style: 'shadcn-foreground' }, width: 'fit' } } }
    return { ...root, kind: 'column', props: {}, children: [heading, content] }
  }
  site.pages[0].root.children = [mk('c1'), mk('c2')]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  const cells = await gate({ reference, culm: compiled.html, selector: nth(2), states: ['rest'], click: [`${nth(2)} > button`] })
  t.diagnostic(line(cells))
  pinned(cells, ALL)
  figures(cells, POPOVER)
})
const POPOVER = [44888, 44888, 44888, 44888, 43896, 43896]

test.todo('gap collapsible-focus-outline: the trigger of shadcn\'s Collapsible is a bare button with no outline-none, so it keeps the browser\'s focus outline in the colour of the base rule `* { outline-ring/50 }`; the summary draws the browser\'s default colour and a node has no `outline` decl: 1,488 / 2,240 px over (light / dark) at 1280 and 834 px, 1,456 / 2,192 at 390 px, closed and open')
test.todo('gap collapsible-trigger-button: the docs demo\'s trigger is a ghost icon Button (size-8, lucide ChevronsUpDown) beside the heading; the summary of a native <details> holds a string only (core compile/elementsForm.ts:375) and a button cannot open a details (document/kinds.ts:203-209, COMMANDS: show-modal, close and the popover commands), so the heading is the trigger and the block draws no button')
