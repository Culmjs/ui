import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { Node } from '@culmjs/core'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { fails, line } from './pins.ts'
import { PLACEHOLDER, withPhoto } from './photo.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// aspect-ratio.html: children 1 and 2 are ratio 16/9 and 1/1
const COMPOSITIONS = [{ name: '16/9', look: '16-9' }, { name: '1/1', look: '1-1' }]
const nth = (n: number) => `main > div > :nth-child(${n}) > :first-child`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('aspect-ratio.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The two boxes of aspect-ratio.html, each in a 320 px column, in the same column: padding 24, gap 16, with the photo in place of the placeholder address. */
function culmPage(photo = true): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, 'shadcn.aspect-ratio', c.look, `ar${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    const s = applySetting(registry, r.root, 'src', PLACEHOLDER)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    return { id: `w${i + 1}`, kind: 'column', name: 'Wrapper', slot: {}, style: { base: { width: { n: 320, unit: 'px' } } }, children: [s.root] } as Node
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return photo ? withPhoto(compiled.html) : compiled.html
}

for (const [i, c] of COMPOSITIONS.entries()) {
  test(`shadcn.aspect-ratio shadcn-neutral ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// the picture is what is compared: with the placeholder address left in (nothing to draw) the muted box alone is far from shadcn's photo
test('the photo is in the pixels: without it every cell of the 16/9 box is over the gate', { timeout: 180_000 }, async () => {
  const cells = await gate({ reference, culm: culmPage(false), selector: nth(1), states: ['rest'] })
  assert.ok(cells.every((c) => c.over > 1000), line(cells))
})
