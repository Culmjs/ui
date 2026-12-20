import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, openPage } from '@culmjs/ui-base'
import { ALL, fails, figures, line, pinned, withCss } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// breadcrumb.html: 1 Home / Components / the page; 2 Home / ellipsis / Components / the page; 3 the first with long labels, which wrap on a phone
const LONG: [string, string][] = [['label2', 'A section with a rather long name'], ['page', 'A page whose name is long enough to wrap onto a second line']]
const COMPOSITIONS: { name: string; look: string; set: [string, string][] }[] = [
  { name: 'default trail', look: 'default', set: [] },
  { name: 'trail with an ellipsis', look: 'ellipsis', set: [] },
  { name: 'trail with long labels', look: 'default', set: LONG },
]
// the links to hover and focus: the nth item of the list holds each link (shadcn: ol > li > a; here ul > li > a)
const LINKS: [number, number][] = [[1, 1], [1, 3], [2, 5], [3, 3]]
const nth = (n: number) => `main > div > :nth-child(${n})`
const linkOf = (c: number, li: number) => `${nth(c)} li:nth-child(${li}) a`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('breadcrumb.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The three trails of breadcrumb.html in the same column: padding 24, gap 16. */
export function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.breadcrumb', c.look, `b${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let n: Node = r.root
    for (const [k, v] of c.set) {
      const s = applySetting(registry, n, k, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      n = s.root
    }
    return n
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}
let page: string
before(() => {
  page = culmPage()
})

for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.breadcrumb ${c.name} matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// A link hovered turns foreground (`hover:text-foreground`); focus-visible shows nothing of its own, so with the browser's focus outline removed on both pages the cell is the link as it was.
for (const [c, li] of LINKS)
  test(`shadcn.breadcrumb ${COMPOSITIONS[c - 1].name}, link in item ${li} matches shadcn on hover and focus-visible in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: withCss(reference), culm: withCss(page), selector: linkOf(c, li), states: ['hover', 'focus-visible'] })
    assert.equal(cells.length, 12)
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })

// shadcn's link has no `outline-none`: it keeps the browser's focus outline, in the colour of the base rule `* { outline-ring/50 }`. Culm's <a> draws the browser's default colour and the focus layer writes no `outline` decl (the decl exists: gap outline-none, corrected) (gap
// breadcrumb-focus-outline, the marker's and the badge's again). Measured with the outline kept on both pages, light then dark, the same at 1280, 834 and 390 px; each link, both looks. Pinned both ways.
const OUTLINE: Record<string, number[]> = {
  '1.1': [256, 392, 256, 392, 256, 392],
  '1.3': [436, 662, 436, 662, 436, 662],
  '2.5': [436, 662, 436, 662, 436, 662],
  '3.3': [968, 1460, 968, 1460, 968, 1460],
}
for (const [c, li] of LINKS)
  test(`shadcn.breadcrumb ${COMPOSITIONS[c - 1].name}, link in item ${li}, focus-visible as rendered (outline kept): the measured gap breadcrumb-focus-outline`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: linkOf(c, li), states: ['focus-visible'] })
    t.diagnostic(line(cells))
    pinned(cells, ALL)
    figures(cells, OUTLINE[`${c}.${li}`])
  })

// `sm:gap-2.5` is 10 px from 640 px (Tailwind's sm) and `gap-1.5` 6 px below it. Core's width layers are phone (600 px) and tablet (1024 px): the gap is 6 px to 600 px and 10 px above, so 601 to 639 px has
// 4 px too much between crumbs. The gate shoots at 1280, 834 and 390 px only: the gap is the distance the browser lays out from the first link to the first chevron.
test('the gap between crumbs is 6 px below 640 px in shadcn and below 601 px here: between them Culm has 10 px (gap breadcrumb-sm-breakpoint)', { timeout: 180_000 }, async () => {
  const read = async (html: string, w: number, sel: string) => {
    const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, 900)
    try {
      return await p.eval<number>(`(() => { const a = document.querySelector(${JSON.stringify(sel + ' li:nth-child(1) a')}).getBoundingClientRect(); const s = document.querySelector(${JSON.stringify(sel + ' li:nth-child(2)')}).getBoundingClientRect(); return Math.round((s.left - a.right) * 10) / 10 })()`)
    } finally {
      await p.close()
    }
  }
  // the first item's link to the separator item: the item's own padding is 0, so this is the list's gap
  for (const [w, shadcn, here] of [[390, 6, 6], [600, 6, 6], [601, 6, 10], [620, 6, 10], [639, 6, 10], [640, 10, 10], [834, 10, 10]] as const) {
    assert.equal(await read(reference, w, nth(1)), shadcn, `shadcn ${w}`)
    assert.equal(await read(page, w, nth(1)), here, `Culm ${w}`)
  }
})

// a trail whose gap is 6 px on a desktop is over the gate: the gap is what the rest cells measure
test('a trail with the phone gap on a desktop is over the gate (sensitivity)', async () => {
  const wrong = page.replaceAll('gap:10px', 'gap:6px')
  assert.notEqual(wrong, page)
  const cells = await gate({ reference, culm: wrong, selector: nth(1), states: ['rest'] })
  assert.ok(cells.filter((c) => c.width !== 390).every((c) => c.over > 10), line(cells))
})

test.todo('gap breadcrumb-focus-outline: shadcn\'s breadcrumb link keeps the browser focus outline in ring/50 (base rule `* { outline-ring/50 }`, no outline-none); Culm\'s <a> draws the browser default colour and the focus layer writes no outline decl (the decl exists: gap outline-none, corrected). Pixels over, light/dark, the same at 1280, 834 and 390 px: Home 256/392, Components 436/662, a long wrapped link 968/1460; the cells with the outline removed on both pages are exact')
test.todo('gap breadcrumb-sm-breakpoint: shadcn\'s list gap is 6 px to 639 px and sm:gap-2.5 (10 px) from 640 px; core\'s layers end at 600 px (phone) and 1024 px (tablet), so 601 to 639 px has 10 px: 4 px more between crumbs at 620 px; the gate\'s widths 1280, 834 and 390 px are exact')
test.todo('gap tap-floor: a breadcrumb link is a <a> 20 px tall (text-sm over 20), under the 24 px floor of a tap-target allow, so culm check reports it on a page that holds one (the marker link and the badge link are the same case)')
