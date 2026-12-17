import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, openPage } from '@culmjs/ui-base'
import { fails, line } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// empty.html: 1 the default media with the action, 2 the icon media with the action, 3 the icon media without it
const COMPOSITIONS = [
  { name: 'default media with the action', look: 'default', action: true },
  { name: 'icon media with the action', look: 'icon', action: true },
  { name: 'icon media without the action', look: 'icon', action: false },
]
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('empty.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The three of empty.html in the same column: padding 24, gap 16, stretched to the column. */
function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.empty', c.look, `e${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let n: Node = r.root
    if (!c.action) {
      const s = applySetting(registry, n, 'showAction', '')
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      n = s.root
    }
    return n
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.empty shadcn-neutral ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// shadcn's `md:p-12` starts at 768 px (Tailwind's md). Core's layers are tablet (to 1024 px) and phone (to 600 px): the padding is 24 px to 600 px and 48 px above, so 601 to 767 px differs.
// The gate shoots at 1280, 834 and 390 px only, so the gap is measured as the padding and the height the browser lays out.
test('Empty is 24 px padded below 768 px in shadcn and below 601 px here: between them the Culm padding is 48 px (gap empty-md-breakpoint)', { timeout: 180_000 }, async () => {
  const read = async (html: string, w: number) => {
    const page = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, 900)
    try {
      return await page.eval<[string, number]>(`(() => { const e = document.querySelector('main > div > :nth-child(1)'); return [getComputedStyle(e).paddingTop, e.getBoundingClientRect().height] })()`)
    } finally {
      await page.close()
    }
  }
  const culm = culmPage()
  for (const [w, shadcn, here] of [[390, '24px', '24px'], [600, '24px', '24px'], [601, '24px', '48px'], [700, '24px', '48px'], [767, '24px', '48px'], [768, '48px', '48px'], [834, '48px', '48px']] as const) {
    assert.equal((await read(reference, w))[0], shadcn, `shadcn ${w}`)
    assert.equal((await read(culm, w))[0], here, `Culm ${w}`)
  }
  // at 700 px the Culm empty is 48 px taller (24 px more on each side) than shadcn's
  const [a, b] = [(await read(reference, 700))[1], (await read(culm, 700))[1]]
  assert.equal(Math.round(b - a), 48)
})

test.todo('gap empty-md-breakpoint: shadcn\'s Empty is p-6 (24 px) below 768 px and md:p-12 (48 px) from it; core\'s layers end at 600 px (phone) and 1024 px (tablet), so the Culm padding is 24 px to 600 px and 48 px above: 601 to 767 px is 24 px too padded on each side (the empty is 48 px taller at 700 px); the three gate widths 1280, 834 and 390 px are exact')
