import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { fails, line } from './pins.ts'
import { PLACEHOLDER, withPhoto } from './photo.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
const SIZES = ['default', 'sm', 'lg'] as const
// avatar.html: 1-3 image, 4-6 fallback, 7-9 fallback with a badge, 10-12 image with a badge (each default, sm, lg), 13-15 a group at default, lg, sm
const COMPOSITIONS: { name: string; look: string; size: string; badge: boolean }[] = [
  ...SIZES.map((size) => ({ name: `image, ${size}`, look: 'image', size, badge: false })),
  ...SIZES.map((size) => ({ name: `fallback initials, ${size}`, look: 'fallback', size, badge: false })),
  ...SIZES.map((size) => ({ name: `fallback with a badge, ${size}`, look: 'fallback', size, badge: true })),
  ...SIZES.map((size) => ({ name: `image with a badge, ${size}`, look: 'image', size, badge: true })),
  ...(['default', 'lg', 'sm'] as const).map((size) => ({ name: `group of three and a count, ${size}`, look: 'group', size, badge: false })),
]
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('avatar.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

/** The fifteen of avatar.html in the same column: padding 24, gap 16, aligned to the start, with the photo in place of the placeholder address. */
function culmPage(badges = true): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16, align: 'start' } }
  root.children = COMPOSITIONS.map((c, i) => {
    const r = insertBlock(registry, c.look === 'group' ? 'shadcn.avatar-group' : 'shadcn.avatar', c.look === 'group' ? 'default' : c.look, `av${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let n: Node = r.root
    for (const [k, v] of [['size', c.size], ...(c.badge && badges ? [['badge', 'show']] : []), ...(c.look === 'image' ? [['src', PLACEHOLDER]] : [])] as [string, string][]) {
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
  test(`shadcn.avatar shadcn-neutral ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: page, selector: nth(i + 1), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(line(cells))
    assert.deepEqual(fails(cells), [])
  })
}

// the badge is what is compared: left hidden, the fallback and the image avatar are over the gate (their reference holds a badge)
test('the badge is in the pixels: without it the fallback and the image avatar with a badge are over the gate', { timeout: 180_000 }, async () => {
  const hidden = culmPage(false)
  for (const n of [7, 10]) {
    const cells = await gate({ reference, culm: hidden, selector: nth(n), states: ['rest'] })
    assert.ok(cells.every((c) => c.over > 10), line(cells))
  }
})
