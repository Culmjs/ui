import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildReference, gate, openPage } from '@culmjs/ui-base'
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

// Deliberate departure from shadcn (the owner's ruling, SOURCE.md "avatar badge"): shadcn's overflow-hidden circle clips the badge and its ring to a crescent; here an unclipped relative wrapper holds the clipped circle and the badge.
/** A page of one avatar, run in the browser. */
async function inBrowser<T>(settings: [string, string][], look: string, expr: string): Promise<T> {
  const site = emptySite('Ada', ui.looks!.find((l) => l.id === 'shadcn-neutral')!)
  const r = insertBlock(registry, 'shadcn.avatar', look, 'av1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let n: Node = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, n, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    n = s.root
  }
  site.pages[0].root.children = [n]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-avatar-'))
  await writeFile(join(dir, 'index.html'), withPhoto(compiled.html))
  const page = await openPage(pathToFileURL(join(dir, 'index.html')).href, 800, 600)
  try {
    return await page.eval<T>(expr)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}
/** The badge (the one absolutely placed element) with its 2 px ring, as a circle, against every clipping ancestor's rounded rectangle: what is outside one is not drawn. Returns the ancestors that cut it. */
const CUTS = `(() => {
  const b = [...document.querySelectorAll('main *')].find((e) => getComputedStyle(e).position === 'absolute')
  if (!b) return ['no badge']
  const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, rb = r.width / 2 + 2
  const cuts = []
  for (let a = b.parentElement; a && a.tagName !== 'BODY'; a = a.parentElement) {
    const s = getComputedStyle(a)
    if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
    const q = a.getBoundingClientRect(), rad = Math.min(parseFloat(s.borderTopLeftRadius) || 0, q.width / 2, q.height / 2)
    // 64 points round the ring against the rounded rectangle (the inner rectangle grown by the radius)
    const inside = Array.from({ length: 64 }, (_, i) => [cx + rb * Math.cos((i * Math.PI) / 32), cy + rb * Math.sin((i * Math.PI) / 32)]).every(([x, y]) => Math.hypot(x - Math.min(Math.max(x, q.left + rad), q.right - rad), y - Math.min(Math.max(y, q.top + rad), q.bottom - rad)) <= rad + 0.01)
    if (!inside) cuts.push(a.tagName + '.' + a.className + ' ' + s.overflowX + ' radius ' + rad)
  }
  return cuts
})()`
for (const look of ['image', 'fallback']) {
  for (const size of SIZES) {
    test(`the badge is wholly inside the visible area at every size: ${look}, ${size}`, { timeout: 60_000 }, async () => {
      const cuts = await inBrowser<string[]>([['size', size], ['badge', 'show'], ...(look === 'image' ? [['src', PLACEHOLDER] as [string, string]] : [])], look, CUTS)
      assert.deepEqual(cuts, [])
    })
  }
}

test('an image avatar with no address shows its initials, and the setting changes them', { timeout: 60_000 }, async () => {
  const show = `(() => { const a = document.querySelector('main > div > *'); const r = a.getBoundingClientRect(); return { text: a.innerText.trim(), w: r.width, h: r.height, bg: getComputedStyle(a.querySelector('[role=img]') ?? a).backgroundColor } })()`
  const a = await inBrowser<{ text: string; w: number; h: number; bg: string }>([], 'image', show)
  assert.deepEqual([a.text, a.w, a.h], ['CN', 32, 32])
  const b = await inBrowser<{ text: string }>([['initials', 'LR']], 'image', show)
  assert.equal(b.text, 'LR')
  // an address that is set and then cleared falls back again
  const c = await inBrowser<{ text: string }>([['src', PLACEHOLDER], ['src', '']], 'image', show)
  assert.equal(c.text, 'CN')
})
