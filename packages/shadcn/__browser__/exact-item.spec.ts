import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { fails, line, pinned, withCss } from './pins.ts'
import { PLACEHOLDER, withPhoto } from './photo.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// item.html: 1 to 3 the variants default, outline and muted at size default with the icon media; 4 outline at size sm; 5 outline with the default media; 6 outline with the image media; 7 the link form (outline, no action; the item-link gap)
const COMPOSITIONS: { name: string; look: string; variant: string; size: string }[] = [
  { name: 'default variant', look: 'icon', variant: 'default', size: 'default' },
  { name: 'outline variant', look: 'icon', variant: 'outline', size: 'default' },
  { name: 'muted variant', look: 'icon', variant: 'muted', size: 'default' },
  { name: 'outline, size sm', look: 'icon', variant: 'outline', size: 'sm' },
  { name: 'outline, default media', look: 'default', variant: 'outline', size: 'default' },
  { name: 'outline, image media', look: 'image', variant: 'outline', size: 'default' },
]
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('item.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The items of item.html in the same column: padding 24, gap 16, stretched to the column; the seventh is the link form: an outline item whose `linked` is on and whose action is hidden. */
export function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  const all = [...COMPOSITIONS, { name: 'link', look: 'icon', variant: 'outline', size: 'default' }]
  root.children = all.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.item', c.look, `it${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let n: Node = r.root
    for (const [k, v] of [['variant', c.variant], ['size', c.size], ...(c.look === 'image' ? [['src', PLACEHOLDER]] : []), ...(i === 6 ? [['showAction', ''], ['linked', 'link']] : []),] as [string, string][]) {
      const s = applySetting(registry, n, k, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      n = s.root
    }
    return n
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return withPhoto(compiled.html)
}

let page: string
before(() => {
  page = culmPage()
})

for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.item shadcn-neutral ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// The link form (`asChild` on an `a`): the item as a link, hovered to `bg-accent/50` and focused to `border-ring` with a 3 px `ring-ring/50`. Core's containers take no link, so `linked` puts a transparent link over the whole item
// (the cover, inset -1 px so it is the border box) and gives the item the hover fill. The gate shoots the item on the reference and the cover on the Culm page (the same box), with the browser's focus outline taken off (outline-none).
const LINK = 'main > div > a, main > div > :nth-child(7) > a'

test('the link form matches shadcn at rest and hovered in every cell', { timeout: 240_000 }, async (t) => {
  const cells = await gate({ reference, culm: withCss(page), selector: LINK, states: ['rest', 'hover'] })
  assert.equal(cells.length, 12)
  t.diagnostic(line(cells))
  assert.deepEqual(fails(cells), [])
})

// The ring is the link's border and shadow drawn over the item's own border: the border's antialiased corners are painted twice. A pin, both ways: these cells are over the gate and nothing else is.
test('the link form focused has a few pixels over the gate at the border corners (gap item-link-focus)', { timeout: 240_000 }, async (t) => {
  const cells = await gate({ reference, culm: withCss(page), selector: LINK, states: ['rest', 'hover', 'focus-visible'] })
  t.diagnostic(line(cells))
  pinned(cells, (c) => c.state === 'focus-visible')
  assert.deepEqual(cells.filter((c) => c.state === 'focus-visible').map((c) => c.over), ITEM_LINK_FOCUS)
})

// 1280, 1280 dark, 834, 834 dark, 390, 390 dark; SOURCE.md, Gaps, item-link-focus
const ITEM_LINK_FOCUS = [58, 52, 58, 52, 58, 52]

test.todo('gap item-link-focus: the link form\'s focus-visible ring is `focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50` on the item itself; core\'s containers take no link, so the Culm ring is on a link laid over the item and its 1 px border is painted over the item\'s own, whose antialiased corners show through: 52 to 58 pixels over at every width (hover and rest are exact)')

// item-parts.html: 1 an ItemHeader and an ItemFooter (a full line each, justify-between), 2 no description (the media is then neither 2 px down nor self-start)
let partsRef: string
before(async () => {
  partsRef = await buildReference(readFileSync(new URL('item-parts.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function partsPage(keepMediaRules = false): string {
  const site = emptySite('Ada', look)
  site.pages[0].root.style = { base: { padding: 24, gap: 16 } }
  site.pages[0].root.children = [
    ['it1', [['variant', 'outline'], ['showHeader', 'show'], ['showFooter', 'show']]],
    ['it2', [['variant', 'outline'], ['descriptionShown', 'hide'], ['showAction', '']]],
  ].map(([id, settings]) => {
    const r = insertBlock(registry, 'shadcn.item', 'icon', id as string)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let n: Node = r.root
    for (const [k, v] of settings as [string, string][]) {
      const x = applySetting(registry, n, k, v)
      assert.ok(x.ok, x.ok ? '' : JSON.stringify(x.problems))
      n = x.root
    }
    if (keepMediaRules && id === 'it2') {
      const media = n.children!.find((k) => k.id.endsWith('media'))!
      media.slot = { align: 'start' }
      ;(media.style!.base as Record<string, unknown>).move = { x: { n: 0, unit: 'px' }, y: { n: 2, unit: 'px' } }
    }
    return n
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

for (const [n, name] of [[1, 'with a header and a footer'], [2, 'without a description']] as const) {
  test(`shadcn.item shadcn-neutral ${name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: partsRef, culm: partsPage(), selector: nth(n), states: ['rest'] })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// the media rules are what the second composition measures: left as for an item with a description, it is over the gate
test('without a description the media must not keep its 2 px and start alignment (sensitivity)', { timeout: 180_000 }, async () => {
  const cells = await gate({ reference: partsRef, culm: partsPage(true), selector: nth(2), states: ['rest'] })
  assert.ok(cells.every((c) => c.over > 10), line(cells))
})
