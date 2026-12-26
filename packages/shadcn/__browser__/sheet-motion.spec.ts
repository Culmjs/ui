import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'

// Motion of shadcn.sheet in its three styles and on its four sides, part-way, in a real Chrome (the way style-opening.spec.ts reads the drawer: the page's clock crawls, every animation is paused 100 ms into its cycle and read once).
// shadcn: New York's content slides its whole width or height from its own side in `duration-500` and out in `duration-300` on Tailwind's ease-in-out (core's `smooth`), no fade; the overlay fades in 150 ms (`animate-in fade-in-0` names no duration). Nova and Rhea (Base UI): `transition duration-200 ease-in-out`, the content moves 2.5rem (40 px) from its side and fades, the overlay `transition-opacity duration-150`.
// The kit: one `opening` transition on the panel (core has one length for both ways: the opening's, gap drawer-close-ms), and the backdrop fades with the panel's own timing (gap sheet-overlay-duration).
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
type Side = 'right' | 'left' | 'top' | 'bottom'
const SIDES: Side[] = ['right', 'left', 'top', 'bottom']
const MS: Record<StyleName, number> = { 'new-york': 500, nova: 200, rhea: 200 }
const VEIL_END: Record<StyleName, number> = { 'new-york': 0.5, nova: 0.1, rhea: 0.3 }

async function withSheet(style: StyleName, side: Side, run: (page: Page) => Promise<void>, size: [number, number] = [800, 600]) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  const r = insertBlock(registry, 'shadcn.sheet', side, 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-sheet-motion-'))
  await writeFile(join(dir, 'page.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'page.html')).href, ...size)
  try {
    await page.eval('document.fonts.ready.then(() => true)')
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}
const reduce = (page: Page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
const frozen = async (page: Page, act: string, read: string, at = 100, ready = 'document.getAnimations().length > 0') => {
  await page.send('Animation.enable')
  await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
  try {
    await page.eval(`(() => { ${act}; return true })()`)
    for (let i = 0; i < 200 && !(await page.eval<boolean>(`!!(${ready})`)); i++) await wait(25)
    return await page.eval<any>(`(() => { const all = document.getAnimations(); for (const a of all) { a.pause(); a.currentTime = ${at} } return (${read}) })()`)
  } finally {
    await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
  }
}
const settle = async (page: Page) => {
  await page.eval(`(() => { for (const a of document.getAnimations()) a.play(); return true })()`)
  for (let i = 0; i < 400 && (await page.eval<number>('document.getAnimations().length')) > 0; i++) await wait(25)
}
/** cubic-bezier(0.4, 0, 0.2, 1) (Tailwind's ease-in-out, core's `smooth`): the progress at time fraction x, by bisection on the curve's x. */
const smooth = (x: number) => {
  const bez = (t: number, a: number, b: number) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t
  let lo = 0, hi = 1
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (bez(mid, 0.4, 0.2) < x) lo = mid
    else hi = mid
  }
  return bez((lo + hi) / 2, 0, 1)
}
const SHEET = `document.querySelector('dialog')`
const M = `new DOMMatrix(getComputedStyle(${SHEET}).transform)`
const VEIL = `(() => { const b = getComputedStyle(${SHEET}, '::backdrop'); const m = b.backgroundColor.match(/rgba?\\(([^)]+)\\)/); const p = m ? m[1].split(',').map(Number) : []; return (p.length > 3 ? p[3] : p.length === 3 ? 1 : 0) * Number(b.opacity) })()`
const READ = `({ tx: ${M}.m41, ty: ${M}.m42, w: ${SHEET}.offsetWidth, h: ${SHEET}.offsetHeight, opacity: Number(getComputedStyle(${SHEET}).opacity), veil: ${VEIL},
  moves: [...document.getAnimations()].filter((a) => a.transitionProperty === 'transform').map((a) => ({ ms: a.effect.getTiming().duration, ease: a.effect.getTiming().easing })),
  fades: [...document.getAnimations()].filter((a) => a.transitionProperty === 'opacity' && !a.effect.pseudoElement).map((a) => ({ ms: a.effect.getTiming().duration, ease: a.effect.getTiming().easing })),
  backdrop: [...document.getAnimations()].filter((a) => a.effect.pseudoElement === '::backdrop').map((a) => a.effect.getTiming().duration) })`
const MOVING = `[...document.getAnimations()].some((a) => a.transitionProperty === 'transform')`
const OPEN = `document.querySelector('main button').click()`
const CLOSE = `${SHEET}.close()`
const near = (got: number, want: number, what: string, tol = 1.5) => assert.ok(Math.abs(got - want) < tol, `${what}: ${got}, wanted ${want}`)

for (const style of ['new-york', 'nova', 'rhea'] as const)
  for (const side of SIDES)
    test(`${style} sheet from the ${side}: ${MS[style]} ms on smooth, ${style === 'new-york' ? 'sliding its whole size' : 'sliding 40 px and fading'}, both ways, the backdrop fading with it; at once under reduced motion`, { timeout: 120_000 }, async () => {
      await withSheet(style, side, async (page) => {
        const ms = MS[style]
        const along = (v: { tx: number; ty: number }) => (side === 'left' || side === 'right' ? v.tx : v.ty)
        const sign = side === 'right' || side === 'bottom' ? 1 : -1
        const full = (v: { w: number; h: number }) => (side === 'left' || side === 'right' ? v.w : v.h)
        const opening = await frozen(page, OPEN, READ, 100, MOVING)
        assert.ok(opening.moves.length > 0, 'the transform transitions')
        assert.equal(opening.moves[0].ms, ms, 'the opening is the style\'s length')
        assert.equal(opening.moves[0].ease, 'cubic-bezier(0.4, 0, 0.2, 1)', 'on Tailwind\'s ease-in-out')
        const dist = style === 'new-york' ? full(opening) : 40
        near(along(opening), sign * dist * (1 - smooth(100 / ms)), 'opening, 100 ms in: the offset')
        assert.ok(Math.abs(along(opening)) > 0.02 * dist && Math.abs(along(opening)) < 0.98 * dist, 'part-way')
        if (style === 'new-york') assert.equal(opening.opacity, 1, 'new-york does not fade the content')
        else {
          assert.equal(opening.fades[0]?.ms, ms, 'the content fades in the same length')
          near(opening.opacity, smooth(100 / ms), 'opening, 100 ms in: the fade', 0.02)
        }
        assert.ok(opening.veil > 0.02 * VEIL_END[style] && opening.veil < 0.98 * VEIL_END[style], `the backdrop is part-way: ${opening.veil}`)
        assert.equal(opening.backdrop[0], ms, 'the backdrop fades over the panel\'s own length (shadcn\'s overlay: 150 ms: gap sheet-overlay-duration)')
        await settle(page)
        const rest = await page.eval<any>(READ)
        near(along(rest), 0, 'open: in place', 0.5)
        near(rest.veil, VEIL_END[style], 'open: the backdrop is whole', 0.01)
        const closing = await frozen(page, CLOSE, READ, 100, MOVING)
        assert.equal(closing.moves[0].ms, ms, 'the closing has the same length (New York\'s shadcn closes in 300 ms: gap drawer-close-ms)')
        near(along(closing), sign * dist * smooth(100 / ms), 'closing, 100 ms in: the offset')
        assert.ok(closing.veil > 0.02 * VEIL_END[style] && closing.veil < 0.98 * VEIL_END[style], `closing: the backdrop is part-way: ${closing.veil}`)
        await settle(page)
        assert.equal(await page.eval<boolean>(`${SHEET}.open`), false, 'closed again')
        await reduce(page)
        await page.eval(`(() => { ${OPEN}; return true })()`)
        near(along(await page.eval<any>(READ)), 0, 'reduced motion: in place at once', 0.5)
        assert.equal(await page.eval<boolean>(MOVING), false, 'and nothing slides')
      })
    })
