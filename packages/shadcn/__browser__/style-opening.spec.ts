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

// The browser side of motion in Nova and Rhea (opening.spec.ts is New York's): the accordion's slide and its chevron's turn, and the text controls' transition, measured on the rendered boxes of a real Chrome.
// A part-way value is read at a fixed time (the page's clock crawls, every animation is paused 100 ms into its cycle), never by catching a frame, as opening.spec.ts does.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function withPage(style: StyleName, block: string, look: string, run: (page: Page) => Promise<void>, inForm = false) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.centreMaxWidth = true
  const r = insertBlock(registry, block, look, 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  if (inForm) {
    const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
    assert.ok(f.ok, f.ok ? '' : JSON.stringify(f.problems))
    f.root.children = [root]
    root = f.root
  }
  site.pages[0].root.children = [root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-style-opening-'))
  await writeFile(join(dir, 'page.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'page.html')).href, 800, 600)
  try {
    await page.eval('document.fonts.ready.then(() => true)')
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}
const reduce = (page: Page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
/** Start a change with `act` while the page's clock crawls, wait for `ready`, put every animation `at` ms into its cycle and read `read` once (the way opening.spec.ts does). */
const frozen = async (page: Page, act: string, read: string, at = 100, ready = 'document.getAnimations().length > 0') => {
  await page.send('Animation.enable')
  await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
  try {
    await page.eval(`(() => { ${act}; return true })()`)
    for (let i = 0; i < 200 && !(await page.eval<boolean>(`!!(${ready})`)); i++) await wait(25)
    return await page.eval<{ n: number; v: any }>(`(() => { const all = document.getAnimations(); for (const a of all) { a.pause(); a.currentTime = ${at} } return { n: all.length, v: (${read}) } })()`)
  } finally {
    await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
  }
}
const settle = async (page: Page) => {
  await page.eval(`(() => { for (const a of document.getAnimations()) a.play(); return true })()`)
  for (let i = 0; i < 400 && (await page.eval<number>('document.getAnimations().length')) > 0; i++) await wait(25)
}
const strictly = (v: number, lo: number, hi: number, what: string) => assert.ok(v > lo + 0.02 * Math.abs(hi - lo) && v < hi - 0.02 * Math.abs(hi - lo), `${what}: ${v} is not part-way between ${lo} and ${hi}`)

// ---------- the accordion: the answer slides open and closed in 200 ms, the chevron turns ----------
const HEIGHT = `document.querySelector('details').getBoundingClientRect().height`
const TOGGLE = `document.querySelector('summary').click()`
const SLIDE = `document.getAnimations().some((a) => a.effect.pseudoElement === '::details-content')`
// the chevron's angle: the rotation of the summary's icon (core's `turn`), degrees
const ANGLE = `(() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('summary .s-si, summary svg')).transform); return Math.abs(Math.atan2(m.b, m.a) * 180 / Math.PI) })()`
for (const style of ['nova', 'rhea'] as const)
  test(`${style} accordion: the answer slides open and closed, 200 ms, and the chevron turns; at once under reduced motion`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.accordion', 'faq', async (page) => {
      const closed = await page.eval<number>(HEIGHT)
      const opening = await frozen(page, TOGGLE, `({ h: ${HEIGHT}, a: ${ANGLE} })`, 100, SLIDE)
      assert.ok(opening.n > 0, 'the opening animates')
      await settle(page)
      const full = await page.eval<number>(HEIGHT)
      assert.ok(full > closed + 10, `open ${full} against closed ${closed}`)
      strictly(opening.v.h, closed, full, 'opening, 100 ms in')
      assert.ok(Math.abs((await page.eval<number>(ANGLE)) - 180) < 0.5, 'the chevron is at 180 degrees when open')
      const closing = await frozen(page, TOGGLE, `({ h: ${HEIGHT}, a: ${ANGLE} })`, 100, SLIDE)
      strictly(closing.v.h, closed, full, 'closing, 100 ms in')
      await settle(page)
      assert.ok(Math.abs((await page.eval<number>(HEIGHT)) - closed) < 0.5, 'closed again')
      assert.ok((await page.eval<number>(ANGLE)) < 0.5, 'the chevron is back')
      await reduce(page)
      await page.eval(`(() => { ${TOGGLE}; return true })()`)
      assert.ok(Math.abs((await page.eval<number>(HEIGHT)) - full) < 0.5, 'reduced motion opens at once')
    })
  })

// the chevron part-way: its own test, so a slide without a turn fails on its own line
for (const style of ['nova', 'rhea'] as const)
  test(`${style} accordion: the chevron is part-way between 0 and 180 degrees 100 ms into opening`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.accordion', 'faq', async (page) => {
      const opening = await frozen(page, TOGGLE, ANGLE, 100, SLIDE)
      strictly(opening.v, 0, 180, 'the chevron, 100 ms into opening')
    })
  })

// ---------- the text controls: what shadcn's transition covers ----------
// new-york and rhea: transition-[color,box-shadow] (150 and 200 ms): the ring fades. nova: transition-colors, 150 ms: the border and the fill ease, and the ring (a box-shadow) is whole at once.
const PICK = (tag: string) => (tag === 'input' ? `input:not([type=hidden]):not([name=website])` : tag)
const CONTROLS: [block: string, look: string, tag: string][] = [['shadcn.input', 'default', 'input'], ['shadcn.textarea', 'default', 'textarea'], ['shadcn.native-select', 'default', 'select'], ['shadcn.field', 'text', 'input']]
const EXPECT: Record<'nova' | 'rhea', { ms: string; shadow: boolean }> = { nova: { ms: '0.15s', shadow: false }, rhea: { ms: '0.2s', shadow: true } }
for (const style of ['nova', 'rhea'] as const)
  for (const [block, look, tag] of CONTROLS)
    test(`${style} ${block} ${look}: the <${tag}> eases its border${EXPECT[style].shadow ? ' and ring' : ' (the ring is whole at once)'}, ${EXPECT[style].ms}`, { timeout: 120_000 }, async () => {
      await withPage(style, block, look, async (page) => {
        const t = await page.eval<{ property: string; duration: string }>(`(() => { const c = getComputedStyle(document.querySelector('${PICK(tag)}')); return { property: c.transitionProperty, duration: c.transitionDuration } })()`)
        const props = t.property.split(', ')
        assert.ok(props.includes('all') || props.includes('border-color'), JSON.stringify(t))
        assert.equal(props.includes('all') || props.includes('box-shadow'), EXPECT[style].shadow, `box-shadow in ${JSON.stringify(t)}`)
        assert.equal(t.duration.split(', ')[0], EXPECT[style].ms)
      }, true)
    })

// The ring is a 3 px box-shadow on focus. Rhea: part-way 50 ms in. Nova: whole as soon as the focus lands, while the border colour is part-way.
const INPUT = `document.querySelector('input:not([type=hidden]):not([name=website])')`
// the shadow colour is rgb, oklab or color-mix text (alpha refs in the palette): any colour function, then offsets, blur and spread
const RING = `(() => { const m = getComputedStyle(${INPUT}).boxShadow.match(/(?:rgba?|oklab|oklch|color|color-mix)\\([^)]*\\)+ (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px/); return m ? Number(m[4]) : -1 })()`
const BORDER = `getComputedStyle(${INPUT}).borderTopColor`
test('rhea input: part-way through gaining focus the ring is between none and whole', { timeout: 120_000 }, async () => {
  await withPage('rhea', 'shadcn.input', 'default', async (page) => {
    assert.equal(await page.eval<number>(RING), -1, 'no ring at rest')
    const gaining = await frozen(page, `${INPUT}.focus()`, RING, 50)
    strictly(gaining.v, 0, 3, 'the ring, 50 ms into gaining focus')
    await settle(page)
    assert.equal(await page.eval<number>(RING), 3)
  }, true)
})
test('nova input: the ring is whole at once on focus, and the border colour is part-way', { timeout: 120_000 }, async () => {
  await withPage('nova', 'shadcn.input', 'default', async (page) => {
    const rest = await page.eval<string>(BORDER)
    const gaining = await frozen(page, `${INPUT}.focus()`, `({ ring: ${RING}, border: ${BORDER} })`, 50)
    assert.equal(gaining.v.ring, 3, 'the ring is whole 50 ms in (transition-colors does not move box-shadow)')
    await settle(page)
    const end = await page.eval<string>(BORDER)
    assert.notEqual(end, rest, 'the border colour changes on focus')
    assert.notEqual(gaining.v.border, end, 'and at 50 ms it is not yet the end colour')
    assert.notEqual(gaining.v.border, rest, 'nor the rest colour')
  }, true)
})

// ---------- the drawer (all three styles): it slides up from the bottom edge and back, and its backdrop fades with it ----------
// vaul's slide is `.5s cubic-bezier(.32,.72,0,1)` and Base UI's `duration-450 ease-[cubic-bezier(0.22,1,0.36,1)]`: core has six named curves, so the kit's is `out` (cubic-bezier(0,0,.2,1)) at the same length (gap dialog-ease-curve).
const DRAWER_MS: Record<StyleName, number> = { 'new-york': 500, nova: 500, rhea: 450 }
const DRAWER_OVERLAY: Record<StyleName, number> = { 'new-york': 0.5, nova: 0.1, rhea: 0.3 }
const SHEET = `document.querySelector('dialog')`
const TY = `new DOMMatrix(getComputedStyle(${SHEET}).transform).m42`
// the backdrop's colour alpha times its opacity: core fades the opacity (compile/opening.ts backdropRules), the colour is the style's own
const VEIL = `(() => { const b = getComputedStyle(${SHEET}, '::backdrop'); const m = b.backgroundColor.match(/rgba?\\(([^)]+)\\)/); const p = m ? m[1].split(',').map(Number) : []; return (p.length > 3 ? p[3] : p.length === 3 ? 1 : 0) * Number(b.opacity) })()`
const SLIDING = `({ ty: ${TY}, h: ${SHEET}.offsetHeight, veil: ${VEIL}, slide: [...document.getAnimations()].filter((a) => a.transitionProperty === 'transform').map((a) => ({ ms: a.effect.getTiming().duration, ease: a.effect.getTiming().easing })) })`
const OPEN_DRAWER = `document.querySelector('main button').click()`
const CLOSE_DRAWER = `${SHEET}.close()`
const TRANSFORM_ANIMATES = `[...document.getAnimations()].some((a) => a.transitionProperty === 'transform')`
/** cubic-bezier(0, 0, .2, 1) (core's `out`): the progress at time fraction x, by bisection on the curve's x. */
const out = (x: number) => {
  const at = (t: number, a: number, b: number) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t
  let lo = 0, hi = 1
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (at(mid, 0, 0.2) < x) lo = mid
    else hi = mid
  }
  return at((lo + hi) / 2, 0, 1)
}
for (const style of ['new-york', 'nova', 'rhea'] as const)
  test(`${style} drawer: opening and closing slide ${DRAWER_MS[style]} ms on the out curve, the backdrop fades with it, and reduced motion is at once`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.drawer', 'default', async (page) => {
      const ms = DRAWER_MS[style]
      const veilEnd = DRAWER_OVERLAY[style]
      // opening, 100 ms in: the sheet is part-way up, at the eased place, and the backdrop is part-way to its colour
      const opening = await frozen(page, OPEN_DRAWER, SLIDING, 100, TRANSFORM_ANIMATES)
      assert.ok(opening.v.slide.length > 0, 'the transform is transitioning')
      assert.equal(opening.v.slide[0].ms, ms, 'the slide is the style\'s length')
      assert.equal(opening.v.slide[0].ease, 'cubic-bezier(0, 0, 0.2, 1)', 'on core\'s out curve')
      const h = opening.v.h
      assert.ok(h > 200, `the sheet is ${h} px tall`)
      strictly(opening.v.ty, 0, h, 'opening, 100 ms in: the sheet\'s offset')
      assert.ok(Math.abs(opening.v.ty - h * (1 - out(100 / ms))) < 2, `at 100 ms of ${ms} the offset is ${opening.v.ty}, the out curve says ${h * (1 - out(100 / ms))}`)
      strictly(opening.v.veil, 0, veilEnd, 'opening, 100 ms in: the backdrop')
      await settle(page)
      assert.ok(Math.abs(await page.eval<number>(TY)) < 0.5, 'open: the sheet is in place')
      assert.ok(Math.abs((await page.eval<number>(VEIL)) - veilEnd) < 0.01, 'open: the backdrop is whole')
      // closing, 100 ms in: the same, the other way
      const closing = await frozen(page, CLOSE_DRAWER, SLIDING, 100, TRANSFORM_ANIMATES)
      assert.equal(closing.v.slide[0].ms, ms)
      strictly(closing.v.ty, 0, h, 'closing, 100 ms in: the sheet\'s offset')
      assert.ok(Math.abs(closing.v.ty - h * out(100 / ms)) < 2, `closing at 100 ms the offset is ${closing.v.ty}, the out curve says ${h * out(100 / ms)}`)
      strictly(closing.v.veil, 0, veilEnd, 'closing, 100 ms in: the backdrop')
      await settle(page)
      assert.equal(await page.eval<boolean>(`${SHEET}.open`), false, 'closed again')
      // reduced motion: in place at once, nothing animates
      await reduce(page)
      await page.eval(`(() => { ${OPEN_DRAWER}; return true })()`)
      assert.ok(Math.abs(await page.eval<number>(TY)) < 0.5, 'reduced motion: the sheet is in place at once')
      assert.equal(await page.eval<boolean>(TRANSFORM_ANIMATES), false, 'and nothing slides')
    })
  })

// ---------- the menubar and the navigation menu: state panels that open on a click ----------
const SMOOTH = 'cubic-bezier(0.4, 0, 0.2, 1)'
// the anchored panels of the menubar and the navigation menu play on core's `ease` (CSS ease, what tw-animate-css runs)
const EASE = 'cubic-bezier(0.25, 0.1, 0.25, 1)'
const MENU_PANEL = `document.querySelector('main > div > :nth-child(1) > :nth-child(1) > [popover]')`
const NAV_PANEL = `document.querySelector('main > div > :nth-child(1) > [popover]')`
const CLICK_FIRST = `document.querySelector('main button').click()`
/** what a panel is at this moment: shown, its opacity, scale and vertical offset, and the transitions running on it (property, length, curve) */
const PANEL = (panel: string) => `(() => { const p = ${panel}; const c = getComputedStyle(p); const m = new DOMMatrix(c.transform === 'none' ? undefined : c.transform); return { shown: c.display !== 'none', opacity: Number(c.opacity), scale: m.a, ty: m.m42, anims: [...document.getAnimations()].filter((a) => a.effect.target === p).map((a) => ({ prop: a.transitionProperty, ms: a.effect.getTiming().duration, ease: a.effect.getTiming().easing })) } })()`
const ANIMATING = `document.getAnimations().length > 0`

// every style's menubar content is `animate-in fade-in-0 zoom-in-95 slide-in-from-top-2` and closes with `animate-out fade-out-0 zoom-out-95` (150 ms in New York, `duration-100` in Nova and Rhea): it fades, scales from 95% and rises 8 px. (Nova's and Rhea's `animate-none!` belongs to the opt-in translucent menu, which the CLI strips by default.)
const MENU_MS: Record<StyleName, number> = { 'new-york': 150, nova: 100, rhea: 100 }
for (const style of ['new-york', 'nova', 'rhea'] as const)
  test(`${style} menubar: the File menu fades, zooms from 95% and slides 8 px in ${MENU_MS[style]} ms on core's ease curve, and back; at once under reduced motion`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.menubar', 'default', async (page) => {
      const ms = MENU_MS[style]
      const at = Math.round(ms / 3)
      const opening = await frozen(page, CLICK_FIRST, PANEL(MENU_PANEL), at, ANIMATING)
      const v = opening.v
      assert.ok(v.shown, 'the menu is shown')
      assert.ok(v.anims.length > 0 && v.anims.every((a: { ms: number; ease: string }) => a.ms === ms && a.ease === EASE), JSON.stringify(v.anims))
      strictly(v.opacity, 0, 1, `opening, ${at} ms in: the opacity`)
      strictly(v.scale, 0.95, 1, `opening, ${at} ms in: the scale`)
      strictly(v.ty, -8, 0, `opening, ${at} ms in: the offset`)
      await settle(page)
      const open = await page.eval<{ opacity: number; scale: number; ty: number }>(PANEL(MENU_PANEL))
      assert.deepEqual([open.opacity, open.scale, open.ty], [1, 1, 0], 'open: whole')
      const closing = await frozen(page, CLICK_FIRST, PANEL(MENU_PANEL), at, ANIMATING)
      strictly(closing.v.opacity, 0, 1, `closing, ${at} ms in: the opacity`)
      strictly(closing.v.scale, 0.95, 1, `closing, ${at} ms in: the scale`)
      await settle(page)
      assert.equal((await page.eval<{ shown: boolean }>(PANEL(MENU_PANEL))).shown, false, 'closed again')
      await reduce(page)
      await page.eval(`(() => { ${CLICK_FIRST}; return true })()`)
      const none = await page.eval<{ shown: boolean; opacity: number; anims: unknown[] }>(PANEL(MENU_PANEL))
      assert.deepEqual([none.shown, none.opacity, none.anims.length], [true, 1, 0], 'reduced motion: shown at once, nothing animates')
    })
  })

// the navigation menu: the panel zooms from 90% (new-york's viewport `zoom-in-90`, tw-animate's 150 ms), nova's and rhea's popup (Base UI) scale from 90% and fade in over 350 ms; the chevron turns 180 degrees in 300 ms
const NAV: Record<StyleName, { ms: number; fade: boolean }> = { 'new-york': { ms: 150, fade: false }, nova: { ms: 350, fade: true }, rhea: { ms: 350, fade: true } }
const CHEVRON = `(() => { const s = document.querySelector('main button svg'); const m = new DOMMatrix(getComputedStyle(s).transform); return { angle: Math.abs(Math.atan2(m.b, m.a) * 180 / Math.PI), anims: [...document.getAnimations()].filter((a) => a.effect.target === s).map((a) => ({ ms: a.effect.getTiming().duration, ease: a.effect.getTiming().easing })) } })()`
for (const style of ['new-york', 'nova', 'rhea'] as const)
  test(`${style} navigation menu: the panel zooms from 90%${NAV[style].fade ? ' and fades' : ''} in ${NAV[style].ms} ms on the ease curve, the chevron turns 180 degrees in 300 ms; at once under reduced motion`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.navigation-menu', 'default', async (page) => {
      const { ms, fade } = NAV[style]
      const read = `({ panel: ${PANEL(NAV_PANEL)}, chevron: ${CHEVRON} })`
      // the length of the panel's own transition is its `ms`; a time 100 ms in is part-way only inside it (rhea's 350 ms; new-york's 150 and nova's 100 are read at a third of their length)
      const at = Math.round(ms / 3)
      const opening = await frozen(page, CLICK_FIRST, read, at, `document.getAnimations().some((a) => a.effect.target === ${NAV_PANEL}) && document.getAnimations().some((a) => a.effect.target === document.querySelector('main button svg'))`) // the chevron's turn starts a frame or two after the panel's opening: the state follows the panel's enter-view
      const { panel, chevron } = opening.v
      assert.ok(panel.shown)
      assert.ok(panel.anims.length > 0 && panel.anims.every((a: { ms: number; ease: string }) => a.ms === ms && a.ease === EASE), JSON.stringify(panel.anims))
      strictly(panel.scale, 0.9, 1, `opening, ${at} ms in: the panel's scale`)
      if (fade) strictly(panel.opacity, 0, 1, `opening, ${at} ms in: the panel's opacity`)
      else assert.equal(panel.opacity, 1, 'new-york and nova zoom without a fade')
      assert.ok(chevron.anims.length > 0 && chevron.anims.every((a: { ms: number; ease: string }) => a.ms === 300 && a.ease === SMOOTH), JSON.stringify(chevron.anims))
      await settle(page)
      const end = await page.eval<{ panel: { scale: number; opacity: number }; chevron: { angle: number } }>(read)
      assert.deepEqual([end.panel.scale, end.panel.opacity], [1, 1])
      assert.ok(Math.abs(end.chevron.angle - 180) < 0.5, 'the chevron is at 180 degrees when open')
      // the chevron turns back once the panel has closed (the state follows the panel's leave-view: gap popup-chevron-late), on a normal clock: sampled every 8 ms for 1.5 s, it is seen part-way on a 300 ms transition on `smooth`
      const turning = await page.eval<{ angle: number; anims: [number, string][] }[]>(`(async () => { ${CLICK_FIRST}; const s = document.querySelector('main button svg'); const out = []; const t0 = performance.now(); while (performance.now() - t0 < 1500) { const m = new DOMMatrix(getComputedStyle(s).transform); out.push({ angle: Math.abs(Math.atan2(m.b, m.a) * 180 / Math.PI), anims: document.getAnimations().filter((a) => a.effect.target === s).map((a) => [a.effect.getTiming().duration, a.effect.getTiming().easing]) }); await new Promise((r) => setTimeout(r, 8)) } return out })()`)
      assert.ok(turning.some((t) => t.angle > 20 && t.angle < 160), 'closing: the chevron is seen part-way between 180 and 0')
      assert.ok(turning.flatMap((t) => t.anims).every(([ms, ease]) => ms === 300 && ease === SMOOTH), JSON.stringify(turning.flatMap((t) => t.anims).slice(0, 3)))
      assert.ok(turning.at(-1)!.angle < 0.5, 'closing: the chevron is back')
      await settle(page)
      assert.equal((await page.eval<{ panel: { shown: boolean } }>(read)).panel.shown, false, 'closed again')
      await reduce(page)
      await page.eval(`(() => { ${CLICK_FIRST}; return true })()`)
      const none = await page.eval<{ panel: { shown: boolean; scale: number; anims: unknown[] } }>(read)
      assert.deepEqual([none.panel.shown, none.panel.scale, none.panel.anims.length], [true, 1, 0], 'reduced motion: shown at once, nothing animates')
    })
})

// ---------- the badge's link and the breadcrumb's link: the hover eases 150 ms (nova and rhea: `transition-all` on the badge, `transition-colors` on the breadcrumb link) ----------
const CENTRE = (sel: string) => `(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`
// red, green, blue and alpha (x 255): a hover that only changes the alpha (bg-primary/80) moves the last
const channels = (c: string) => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); return [n[0], n[1], n[2], (n[3] ?? 1) * 255] }
/** the hover of `sel`, 75 ms in: the colour of `prop` is between the rest colour and the settled hover colour, on a transition of `property` for 150 ms with core's `smooth` curve */
async function hoverEases(page: Page, sel: string, prop: 'backgroundColor' | 'color', property: string[]) {
  // any computed colour text (rgb, oklab, color-mix) is read through a canvas as rgba, so a palette alpha ref is compared as numbers
  const read = `((c) => { const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, 1, 1); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return 'rgba(' + d[0] + ', ' + d[1] + ', ' + d[2] + ', ' + d[3] / 255 + ')' })(getComputedStyle(document.querySelector('${sel}')).${prop})`
  const t = await page.eval<{ property: string; duration: string; fn: string }>(`(() => { const c = getComputedStyle(document.querySelector('${sel}')); return { property: c.transitionProperty, duration: c.transitionDuration, fn: c.transitionTimingFunction } })()`)
  assert.equal(t.duration.split(', ')[0], '0.15s', JSON.stringify(t))
  assert.equal(t.fn.split('), ')[0].replace(/\)$/, ''), 'cubic-bezier(0.4, 0, 0.2, 1', 'core\'s smooth curve')
  assert.ok(property.some((p) => t.property.split(', ').includes(p)), `${sel} transitions ${property.join(' or ')}: ${JSON.stringify(t)}`)
  const rest = channels(await page.eval<string>(read))
  const c = await page.eval<{ x: number; y: number }>(CENTRE(sel))
  await page.send('Animation.enable')
  await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
  let mid: number[]
  try {
    await page.hover(c.x, c.y)
    for (let i = 0; i < 200 && !(await page.eval<boolean>('document.getAnimations().length > 0')); i++) await wait(25)
    mid = channels(await page.eval<string>(`(() => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = 75 } return ${read} })()`))
  } finally {
    await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
  }
  await settle(page)
  const end = channels(await page.eval<string>(read))
  const moved = rest.findIndex((v, i) => Math.abs(v - end[i]) > 4)
  assert.ok(moved >= 0, `the hover changes ${prop} (${rest} to ${end})`)
  strictly(mid[moved], Math.min(rest[moved], end[moved]), Math.max(rest[moved], end[moved]), `${sel} ${prop}, 75 ms into the hover (smooth is ~80% at the half)`)
}
for (const style of ['nova', 'rhea'] as const) {
  test(`${style} badge link: the hover fill eases part-way, 150 ms, transition-all`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.badge', 'link', (page) => hoverEases(page, 'main a', 'backgroundColor', ['all']))
  })
  test(`${style} breadcrumb link: the hover colour eases part-way, 150 ms`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.breadcrumb', 'default', (page) => hoverEases(page, 'main a', 'color', ['all', 'color', 'background-color']))
  })
}

// ---------- the dialog and the alert dialog: the panel fades and zooms from 95% and the backdrop fades, 100 ms (duration-100) ----------
// Read in one script: the panel's opacity, its scale, the ::backdrop's opacity and colour (bg-black/10 in nova, /30 in rhea). Part-way is read 50 ms into the 100.
const READ = `(() => { const d = document.querySelector('dialog'); const r = (n) => Math.round(n * 1000) / 1000; return [r(parseFloat(getComputedStyle(d).opacity)), r(new DOMMatrix(getComputedStyle(d).transform).a), r(parseFloat(getComputedStyle(d, '::backdrop').opacity)), getComputedStyle(d, '::backdrop').backgroundColor] })()`
const OPEN_DIALOG = `document.querySelector('button').click()`
const CANCEL = `[...document.querySelectorAll('dialog button')].find((b) => b.textContent.trim() === 'Cancel').click()`
const NAMES = ['panel opacity', 'panel scale', 'backdrop opacity']
const FROM = [0, 0.95, 0]
const BACKDROP = { nova: 'rgba(0, 0, 0, 0.1)', rhea: 'rgba(0, 0, 0, 0.3)' }
for (const style of ['nova', 'rhea'] as const)
  for (const block of ['shadcn.dialog', 'shadcn.alert-dialog'])
    test(`${style} ${block}: the panel fades and zooms from 95% and the backdrop fades, 100 ms, on opening and closing; at once under reduced motion`, { timeout: 120_000 }, async () => {
      await withPage(style, block, 'default', async (page) => {
        assert.equal(await page.eval<string>(`getComputedStyle(document.querySelector('dialog')).transitionDuration.split(', ')[0]`), '0.1s')
        // shadcn's tw-animate uses `ease`; core draws its `out` curve (gap dialog-ease-curve): a change of curve is caught here
        assert.equal(await page.eval<string>(`getComputedStyle(document.querySelector('dialog')).transitionTimingFunction.split(', cubic')[0]`), 'cubic-bezier(0, 0, 0.2, 1)')
        const opening = await frozen(page, OPEN_DIALOG, READ, 50)
        opening.v.slice(0, 3).forEach((o: number, i: number) => strictly(o, FROM[i], 1, `${NAMES[i]} opening, 50 ms in`))
        assert.equal(opening.v[3], BACKDROP[style], 'the backdrop colour while it fades in')
        await settle(page)
        assert.deepEqual(await page.eval(READ), [1, 1, 1, BACKDROP[style]], 'open: opaque, full size, the backdrop whole')
        const closing = await frozen(page, CANCEL, READ, 50)
        closing.v.slice(0, 3).forEach((o: number, i: number) => strictly(o, FROM[i], 1, `${NAMES[i]} closing, 50 ms in`))
        await settle(page)
        assert.equal(await page.eval(`getComputedStyle(document.querySelector('dialog')).display`), 'none', 'closed after the fade')
        await reduce(page)
        await page.eval(`(() => { ${OPEN_DIALOG}; return true })()`)
        assert.deepEqual(await page.eval(READ), [1, 1, 1, BACKDROP[style]], 'reduced motion opens at once')
      })
    })

// ---------- the tick controls (core 1.5): the switch's thumb slides, the checkbox's fill eases ----------
// The switch thumb is the track's ::before, slid by `margin-inline-start`, with the node's own transition (written under prefers-reduced-motion: no-preference): all, 150 ms, shadcn's ease (cubic-bezier(.4,0,.2,1)).
// The checkbox eases its fill and border (new-york and rhea: all, nova: color, background-color, border-color; 150 ms). The slider and the radio dot have nothing to prove: shadcn's thumb only fades a ring (gap slider-thumb) and its dot appears at once.
const TICK_INPUT = `document.querySelector('input[type=checkbox]')`
const THUMB_X = `parseFloat(getComputedStyle(${TICK_INPUT}, '::before').marginInlineStart)`
const THUMB_T = `(() => { const c = getComputedStyle(${TICK_INPUT}, '::before'); return { property: c.transitionProperty, duration: c.transitionDuration, easing: c.transitionTimingFunction } })()`
for (const style of ['new-york', 'nova', 'rhea'] as const)
  test(`${style} switch: the thumb slides part-way 75 ms in (150 ms, shadcn's ease), whole at the end, back again, and at once under reduced motion`, { timeout: 180_000 }, async () => {
    await withPage(style, 'shadcn.switch', 'default', async (page) => {
      const t = await page.eval<{ property: string; duration: string; easing: string }>(THUMB_T)
      assert.equal(t.duration, '0.15s')
      assert.equal(t.easing, 'cubic-bezier(0.4, 0, 0.2, 1)')
      assert.ok(t.property === 'all' || t.property.includes('margin'), JSON.stringify(t))
      const off = await page.eval<number>(THUMB_X)
      const sliding = await frozen(page, `${TICK_INPUT}.click()`, THUMB_X, 75)
      assert.ok(sliding.n > 0, 'the click starts a transition')
      await settle(page)
      const on = await page.eval<number>(THUMB_X)
      assert.ok(on > off + 8, `the thumb moved from ${off} to ${on}`)
      strictly(sliding.v, off, on, 'the thumb, 75 ms into sliding on')
      const back = await frozen(page, `${TICK_INPUT}.click()`, THUMB_X, 75)
      strictly(back.v, off, on, 'the thumb, 75 ms into sliding off')
      await settle(page)
      assert.equal(await page.eval<number>(THUMB_X), off)
      await reduce(page)
      await page.eval(`(() => { ${TICK_INPUT}.click(); return true })()`)
      assert.equal(await page.eval<number>(`document.getAnimations().length`), 0, 'no animation under reduced motion')
      assert.equal(await page.eval<number>(THUMB_X), on, 'the thumb is at its place at once')
    }, true)
  })
const FILL = `getComputedStyle(${TICK_INPUT}).backgroundColor`
const EDGE = `getComputedStyle(${TICK_INPUT}).borderTopColor`
for (const style of ['new-york', 'nova', 'rhea'] as const)
  test(`${style} checkbox: the box eases its fill and border on check, 150 ms`, { timeout: 180_000 }, async () => {
    await withPage(style, 'shadcn.checkbox', 'default', async (page) => {
      const t = await page.eval<{ property: string; duration: string; easing: string }>(`(() => { const c = getComputedStyle(${TICK_INPUT}); return { property: c.transitionProperty, duration: c.transitionDuration, easing: c.transitionTimingFunction } })()`)
      assert.equal(t.duration.split(', ')[0], '0.15s')
      assert.equal(t.easing.split('), ')[0].replace(/\)?$/, ')'), 'cubic-bezier(0.4, 0, 0.2, 1)')
      const props = t.property.split(', ')
      assert.ok(props.includes('all') || (props.includes('background-color') && props.includes('border-color')), JSON.stringify(t))
      const rest = await page.eval<{ fill: string; edge: string }>(`({ fill: ${FILL}, edge: ${EDGE} })`)
      const checking = await frozen(page, `${TICK_INPUT}.click()`, `({ fill: ${FILL}, edge: ${EDGE} })`, 75)
      await settle(page)
      const end = await page.eval<{ fill: string; edge: string }>(`({ fill: ${FILL}, edge: ${EDGE} })`)
      assert.notEqual(end.fill, rest.fill, 'checking changes the fill')
      assert.notEqual(checking.v.fill, rest.fill, 'the fill has left its rest colour 75 ms in')
      assert.notEqual(checking.v.fill, end.fill, 'and is not yet its end colour')
    }, true)
  })

// ---------- progress, skeleton, spinner: what moves in Nova and Rhea ----------
// The same CSS the New York blocks use (loops.spec.ts and motion.spec.ts measure those): the bar grows on load (500 ms wait, 150 ms slide), the fill eases `all` over 150 ms on Tailwind's curve, the skeleton pulses (2 s) and the spinner turns (1 s, linear).
// Each is read part-way at a fixed time on the page of the style, with the duration and the easing asserted.
const SHARE = `(() => { const f = document.querySelector('main > div > div > div'), t = f.parentElement, a = f.getBoundingClientRect(), b = t.getBoundingClientRect(); return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) / f.offsetWidth })()`
const timingOf = (el: string) => `(() => { const a = (${el}).getAnimations()[0], t = a.effect.getTiming(); return { name: a.animationName, css: a instanceof CSSAnimation, delay: t.delay, duration: t.duration, easing: t.easing, fill: t.fill, iterations: String(t.iterations) } })()`
for (const style of ['nova', 'rhea'] as const) {
  test(`${style} progress: the bar grows on load (13/66 of the fill, 500 ms wait, then 150 ms ease-out), part-way 75 ms into the slide`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.progress', 'default', async (page) => {
      for (let i = 0; i < 100 && !(await page.eval<number>('document.getAnimations().length')); i++) await wait(50)
      const FILL = `document.querySelector('main > div > div > div')`
      const tm = await page.eval<{ css: boolean; delay: number; duration: number; fill: string; iterations: string }>(timingOf(FILL))
      assert.deepEqual({ css: tm.css, delay: tm.delay, duration: tm.duration, fill: tm.fill, iterations: tm.iterations }, { css: true, delay: 500, duration: 150, fill: 'both', iterations: '1' })
      // a CSS animation's curve is its `animation-timing-function` (the effect's own easing reads linear): core's ease-out, cubic-bezier(.333, .667, .667, 1)
      const easing = await page.eval<string>(`getComputedStyle(${FILL}).animationTimingFunction`)
      const bez = /^cubic-bezier\(([^)]+)\)$/.exec(easing)?.[1].split(',').map(Number)
      assert.ok(bez && [0.333, 0.667, 0.667, 1].every((n, i) => Math.abs(bez[i] - n) < 0.001), easing)
      const wait500 = await frozen(page, '', SHARE, 400)
      assert.ok(Math.abs(wait500.v - 13 / 66) < 0.01, `still in the wait at 400 ms: ${wait500.v}`)
      const sliding = await frozen(page, '', SHARE, 575)
      strictly(sliding.v, 13 / 66, 1, 'the fill, 75 ms into the slide')
      await settle(page)
      assert.ok(Math.abs((await page.eval<number>(SHARE)) - 1) < 0.01, 'the whole fill at the end')
    })
  })
  test(`${style} progress: a change of value eases the fill over 150 ms (transition-all, Tailwind's curve), part-way 75 ms in`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.progress', 'still', async (page) => {
      const FILL = `document.querySelector('main > div > div > div')`
      const t = await page.eval<{ property: string; duration: string; fn: string }>(`(() => { const c = getComputedStyle(${FILL}); return { property: c.transitionProperty, duration: c.transitionDuration, fn: c.transitionTimingFunction } })()`)
      assert.deepEqual(t, { property: 'all', duration: '0.15s', fn: 'cubic-bezier(0.4, 0, 0.2, 1)' })
      const from = await page.eval<number>(`${FILL}.offsetWidth`)
      const moving = await frozen(page, `${FILL}.style.width = '90%'`, `${FILL}.offsetWidth`, 75)
      assert.ok(moving.n > 0, 'the change animates')
      const to = await (async () => (await settle(page), page.eval<number>(`${FILL}.offsetWidth`)))()
      assert.ok(to > from + 20, `the fill grows from ${from} to ${to}`)
      strictly(moving.v, from, to, 'the fill, 75 ms into the change')
    })
  })
  test(`${style} skeleton: pulses in css, 2 s forever, half way at 1 s, the eased curve at 250 and 750 ms (Tailwind's cubic-bezier(0.4, 0, 0.6, 1))`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.skeleton', 'line', async (page) => {
      const SK = `document.querySelector('main > div > div')`
      const timing = await page.eval<{ css: boolean; duration: number; easing: string; iterations: string; name: string }>(timingOf(SK))
      assert.deepEqual({ ...timing, name: undefined }, { css: true, delay: 0, duration: 2000, easing: 'linear', fill: 'none', iterations: 'Infinity', name: undefined })
      assert.match(timing.name, /pulse/)
      // a CSS animation's curve is its computed animation-timing-function (the effect's easing reads linear); 500 ms is the symmetric middle of the first half, where linear and eased agree, so 250 and 750 ms tell them apart
      assert.equal(await page.eval<string>(`getComputedStyle(${SK}).animationTimingFunction`), 'cubic-bezier(0.4, 0, 0.6, 1)')
      const OPACITY = `parseFloat(getComputedStyle(${SK}).opacity)`
      for (const [ms, want] of [[250, 0.932], [500, 0.75], [750, 0.568], [1000, 0.5], [2000, 1]] as const) {
        const at = await frozen(page, '', OPACITY, ms)
        assert.ok(Math.abs(at.v - want) < 0.02, `opacity at ${ms} ms: ${at.v}, wanted ${want}`)
      }
    })
  })
  test(`${style} spinner: turns in css, one turn a second, linear, forever: 90 degrees at 250 ms, 180 at 500`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.spinner', 'default', async (page) => {
      const SP = `document.querySelector('main svg[aria-label="Loading"]')`
      const timing = await page.eval<{ css: boolean; duration: number; easing: string; iterations: string }>(timingOf(SP))
      assert.deepEqual({ css: timing.css, duration: timing.duration, easing: timing.easing, iterations: timing.iterations }, { css: true, duration: 1000, easing: 'linear', iterations: 'Infinity' })
      assert.equal(await page.eval<string>(`getComputedStyle(${SP}).animationTimingFunction`), 'linear')
      for (const [ms, want] of [[250, 90], [500, 180]] as const) {
        const at = await frozen(page, '', `parseFloat(getComputedStyle(${SP}).rotate)`, ms)
        assert.ok(Math.abs(at.v - want) < 0.5, `rotate at ${ms} ms: ${at.v}, wanted ${want}`)
      }
    })
  })
}
