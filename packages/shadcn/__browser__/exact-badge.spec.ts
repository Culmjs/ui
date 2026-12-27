import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
const VARIANTS = ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link']
// badge.html: children 1-6 are the six variants as a <span> (rest only: no hover), 7-12 the same as an <a href> (rest, hover, focus-visible)
const nth = (n: number) => `main > div > :nth-child(${n})`
// the <a> itself: in the reference it is the child, in Culm it sits in the block's wrapper
const anchor = (n: number) => `main > div > a:nth-child(${n}), main > div > :nth-child(${n}) > a`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('badge.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function badge(id: string, lookId: string, variant: string, icon?: string): Node {
  const r = insertBlock(registry, 'shadcn.badge', lookId, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const s = applySetting(registry, r.root, 'variant', variant)
  assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
  if (!icon) return s.root
  const i = applySetting(registry, s.root, 'icon', icon)
  assert.ok(i.ok, i.ok ? '' : JSON.stringify(i.problems))
  return i.root
}

/** The 12 badges of badge.html in the same column: padding 24, gap 16, aligned to the start. */
function culmPage(icon?: string): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16, align: 'start' } }
  root.children = [...VARIANTS.map((v) => ['default', v]), ...VARIANTS.map((v) => ['link', v])].map(([l, v], i) => badge(`b${i + 1}`, l, v, icon))
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The <a> draws a focus outline on :focus-visible. shadcn's badge has no outline-none: its outline is the UA outline in the colour of the base rule `* { outline-ring/50 }`; Culm's is the UA default colour, and the focus layer writes no outline decl (the decl exists: gap outline-none, corrected) (SOURCE.md, Gaps: badge-focus-outline).
// The ring, border and background, which the block does set, are compared on pages where a test stylesheet removes the outline from BOTH pages. That is not shadcn's focus look as rendered: the as-rendered cells are measured in their own test below.
const noOutline = (html: string) => html.replace('</head>', '<style>*:focus-visible{outline:none!important}</style></head>')

const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map((c) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`)

// Cells core cannot express (SOURCE.md, Gaps: dark-after-state): a node's dark layer is written after its hover and focus layers, so a property set in dark cannot also change on hover or focus.
// shadcn's <a> destructive badge has dark:bg-destructive/60 at rest and [a&]:hover:bg-destructive/90 on hover, and the element selector of the second weighs more; and dark:focus-visible:ring-destructive/40.
const GAP = (variant: string, c: Cell) => c.scheme === 'dark' && variant === 'destructive' && (c.state === 'hover' || c.state === 'focus-visible')

for (const [i, variant] of VARIANTS.entries()) {
  test(`shadcn.badge ${variant} as a span matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells), [])
  })
  test(`shadcn.badge ${variant} as a link matches shadcn at rest and on hover`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector: anchor(VARIANTS.length + i + 1), states: ['rest', 'hover'] })
    assert.equal(cells.length, 12)
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme} ${c.state}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells.filter((c) => !GAP(variant, c))), [])
  })
  test(`shadcn.badge ${variant} as a link: focus ring, border and background match shadcn with the outline removed from both pages (not the as-rendered look)`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference: noOutline(reference), culm: noOutline(culmPage()), selector: anchor(VARIANTS.length + i + 1), states: ['focus-visible'] })
    assert.equal(cells.length, 6)
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells.filter((c) => !GAP(variant, c))), [])
  })
}

// Without the stripping: shadcn's outline (ring/50) against the browser's default colour on Culm's <a>. Measured, not gated.
const AS_RENDERED = { default: '346/491', secondary: '348/496', destructive: '348/646', outline: '348/496', ghost: '348/496', link: '348/496' } as Record<string, string>
test('shadcn.badge as a link, focus-visible as rendered (outline kept): the measured gap badge-focus-outline, every variant', { timeout: 400_000 }, async (t) => {
  const out: string[] = []
  for (const [i, variant] of VARIANTS.entries()) {
    const cells = await gate({ reference, culm: culmPage(), selector: anchor(VARIANTS.length + i + 1), states: ['focus-visible'] })
    out.push(`${variant}: ${cells.map((c) => `${c.width} ${c.scheme} ${c.over}`).join(', ')}`)
    // the outline colour differs in every cell: a cell inside the gate means the gap closed and the todo below is stale
    assert.ok(cells.every((c) => c.over > MAX_OVER), `${variant}: a focus cell is within the gate as rendered`)
  }
  t.diagnostic(out.join(' | '))
})

test.todo(`gap badge-focus-outline: shadcn's badge <a> keeps its focus outline in ring/50 (base rule \`* { outline-ring/50 }\`, no outline-none); Culm's <a> draws the browser default colour and the focus layer writes no outline decl (the decl exists: gap outline-none, corrected). Pixels over, light/dark, the same at 1280, 834 and 390 px: ${Object.entries(AS_RENDERED).map(([k, v]) => `${k} ${v}`).join(', ')} (destructive dark includes the dark-after-state ring)`)
test.todo('gap dark-after-state: the destructive badge as an <a> shows no hover change in dark ([a&]:hover:bg-destructive/90 outweighs dark:bg-destructive/60 in shadcn)')
test.todo('gap dark-after-state: the destructive badge as an <a> in dark keeps the light focus ring (dark:focus-visible:ring-destructive/40)')

// The icon setting (shadcn's `<Badge><BadgeCheckIcon /> Verified</Badge>`: an svg child at size-3, gap-1) on both looks, against badge-icon.html (badge.html with lucide's check before each label).
test('shadcn.badge with an icon: the span and the <a> match shadcn at rest and on hover, every variant', { timeout: 600_000 }, async (t) => {
  const withIcon = await buildReference(readFileSync(new URL('badge-icon.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
  const out: string[] = []
  for (const [i, variant] of VARIANTS.entries()) {
    const span = await gate({ reference: withIcon, culm: culmPage('check'), selector: nth(i + 1), states: ['rest'] })
    const link = await gate({ reference: withIcon, culm: culmPage('check'), selector: anchor(VARIANTS.length + i + 1), states: ['rest', 'hover'] })
    out.push(`${variant} span ${span.map((c) => c.over).join('/')} link ${link.map((c) => c.over).join('/')}`)
    assert.deepEqual(fails(span), [], `${variant} span`)
    assert.deepEqual(fails(link.filter((c) => !GAP(variant, c))), [], `${variant} link`)
  }
  t.diagnostic(out.join(' | '))
})

test.todo(`gap badge-ring-transition: new-york's badge <a> has transition-[color,box-shadow]; the kit's is core's colour (colour, fill and border), so the focus ring appears at once instead of fading in 150 ms. Nova and Rhea write transition-all, which core's all answers`)
