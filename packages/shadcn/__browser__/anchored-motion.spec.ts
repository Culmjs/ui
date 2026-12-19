import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'

// How the popup blocks (popover, hover-card, tooltip, dropdown-menu, menubar) move, measured in a real Chrome in every style; the hover card and the tooltip (core's anchored layers opened on hover, beta.10) also behave here.
// Motion: the panel fades, scales from 95 % and slides 8 px in; a value part-way is read at a fixed time (the page's clock crawls, every animation is paused `at` ms into its cycle: never a caught frame), and the length and the curve
// are read off the browser's own animations (`getAnimations()`), not off the style text. Every popup's curve is core's `ease`, the CSS ease tw-animate-css plays shadcn's on (gap dialog-ease-curve is closed).
// Behaviour: what shows and hides the panel (a click, a hover, a focus, Escape), with a real mouse and keyboard.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
// core's `ease`, CSS ease: what tw-animate-css plays shadcn's popups on
const EASE = 'cubic-bezier(0.25, 0.1, 0.25, 1)'

async function withPage(style: StyleName, block: string, look: string, settings: Record<string, string>, run: (page: Page) => Promise<void>) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.pages[0].root.style = { base: { padding: 120, align: 'center' } }
  const r = insertBlock(registry, block, look, 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of Object.entries(settings)) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  site.pages[0].root.children = [root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-popup-motion-'))
  await writeFile(join(dir, 'page.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'page.html')).href, 900, 700)
  try {
    await page.eval('document.fonts.ready.then(() => true)')
    await run(page)
  } finally {
    ;({ TRIGGER, PANEL } = DEFAULT)
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}

const ROOT = 'main > div > :nth-child(1)'
// the panel is the popover layer, the trigger the button that opens it
let TRIGGER = `${ROOT} > button, ${ROOT} > a`
let PANEL = `${ROOT} > [popover]`
const DEFAULT = { TRIGGER, PANEL }
const MENUBAR = { TRIGGER: `${ROOT} > :nth-child(1) > button`, PANEL: `${ROOT} > :nth-child(1) > [popover]` }
const centre = (page: Page, sel: string) => page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
const shown = async (page: Page) => ((await page.eval<boolean>(`document.querySelector(${JSON.stringify(PANEL)}).matches(':popover-open')`)) ? 'on' : 'off')
const display = (page: Page) => page.eval<string>(`getComputedStyle(document.querySelector(${JSON.stringify(PANEL)})).display`)

/** What the panel looks like now: opacity, its scale (the `scale` property times the transform's) and its animations (property, length, curve). */
const READ = () => `(() => {
  const p = document.querySelector(${JSON.stringify(PANEL)}), cs = getComputedStyle(p)
  const s = cs.scale === 'none' ? 1 : Number(cs.scale.split(' ')[0])
  const m = cs.transform === 'none' ? 1 : new DOMMatrix(cs.transform).a
  return { opacity: Number(cs.opacity), scale: s * m, x: cs.transform === 'none' ? 0 : new DOMMatrix(cs.transform).e, y: cs.transform === 'none' ? 0 : new DOMMatrix(cs.transform).f, display: cs.display, anims: document.getAnimations().filter((a) => a.effect.target === p).map((a) => ({ prop: a.transitionProperty, ms: a.effect.getTiming().duration, ease: a.effect.getTiming().easing })) }
})()`
type Seen = { opacity: number; scale: number; x: number; y: number; display: string; anims: { prop: string; ms: number; ease: string }[] }

/** Start a change with `act` while the clock crawls, wait for the panel's animation, put every animation `at` ms into its cycle and read once. */
async function frozen(page: Page, act: () => Promise<void>, at: number): Promise<Seen> {
  await page.send('Animation.enable')
  await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
  try {
    await act()
    // the panel's own animation: a hover on the trigger also starts the button's colour transition, which is not it
    for (let i = 0; i < 400 && !(await page.eval<boolean>(`document.getAnimations().some((a) => a.effect && a.effect.target === document.querySelector(${JSON.stringify(PANEL)}))`)); i++) await wait(25)
    return await page.eval<Seen>(`(() => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = ${at} } return ${READ()} })()`)
  } finally {
    await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
  }
}
const settle = async (page: Page) => {
  await page.eval(`(() => { for (const a of document.getAnimations()) a.play(); return true })()`)
  for (let i = 0; i < 400 && (await page.eval<number>('document.getAnimations().length')) > 0; i++) await wait(25)
}
// a tenth of the range from each end: on core's `out` curve half the time is already 84 % of the way (scale 0.992 of 0.95..1), so a fixed margin would call it finished
const part = (v: number, lo: number, hi: number, what: string) => assert.ok(Math.min(lo, hi) + Math.abs(hi - lo) * 0.1 < v && v < Math.max(lo, hi) - Math.abs(hi - lo) * 0.1, `${what}: ${v} is not part-way between ${lo} and ${hi}`)

// how each block is opened and closed by a visitor
type Way = { open: (page: Page) => Promise<void>; close: (page: Page) => Promise<void> }
const click: Way = {
  open: async (page) => { const p = await centre(page, TRIGGER); await page.click(p.x, p.y) },
  close: async (page) => { const p = await centre(page, TRIGGER); await page.click(p.x, p.y) },
}
const hover: Way = {
  open: async (page) => { const p = await centre(page, TRIGGER); await page.hover(p.x, p.y) },
  close: async (page) => { await page.hover(2, 2) },
}
const BLOCKS: [block: string, way: Way, ms: Record<StyleName, number | 0>][] = [
  ['shadcn.popover', click, { 'new-york': 150, nova: 100, rhea: 100 }],
  ['shadcn.hover-card', hover, { 'new-york': 150, nova: 100, rhea: 100 }],
  ['shadcn.tooltip', hover, { 'new-york': 150, nova: 150, rhea: 150 }],
  // the menu and its submenu open like a popover: `duration-100` in nova and rhea (their translucent `animate-none!` menu is the opt-in menuColor, not the default)
  ['shadcn.dropdown-menu', click, { 'new-york': 150, nova: 100, rhea: 100 }],
  ['shadcn.menubar', click, { 'new-york': 150, nova: 100, rhea: 100 }],
]

for (const style of STYLES)
  for (const [block, way, lengths] of BLOCKS) {
    const ms = lengths[style]
    test(`${style} ${block}: opens part-way ${Math.round(ms / 2)} ms into ${ms} ms on core's ease, closes the same way, and under reduced motion at once`, { timeout: 180_000 }, async () => {
      ;({ TRIGGER, PANEL } = block === 'shadcn.menubar' ? MENUBAR : DEFAULT)
      await withPage(style, block, 'default', {}, async (page) => {
        assert.equal(await display(page), 'none', 'closed at first')
        const at = Math.round(ms / 2)
        const opening = await frozen(page, () => way.open(page), at)
        assert.ok(opening.anims.length > 0, `the opening animates: ${JSON.stringify(opening)}`)
        part(opening.opacity, 0, 1, `opacity, ${at} ms into opening`)
        part(opening.scale, 0.95, 1, `scale, ${at} ms into opening`)
        // the panel slides 8 px in from the side it hangs from (down from above a bottom panel, up from below a tooltip on top) and plays on `ease`
        part(opening.y, block === 'shadcn.tooltip' ? 8 : -8, 0, `slide, ${at} ms into opening`)
        for (const a of opening.anims) {
          assert.equal(a.ms, ms, `${a.prop}: length`)
          assert.equal(a.ease, EASE, `${a.prop}: curve`)
        }
        await settle(page)
        const open = await page.eval<Seen>(READ())
        assert.equal(open.opacity, 1)
        assert.ok(Math.abs(open.scale - 1) < 0.001, `scale ${open.scale}`)
        const closing = await frozen(page, () => way.close(page), at)
        part(closing.opacity, 0, 1, `opacity, ${at} ms into closing`)
        part(closing.scale, 0.95, 1, `scale, ${at} ms into closing`)
        for (const a of closing.anims) assert.equal(a.ms, ms, `${a.prop}: closing length`)
        await settle(page)
        assert.equal(await display(page), 'none', 'closed again')
        // reduced motion: the panel is whole at once, with no animation
        await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
        await way.open(page)
        for (let i = 0; i < 60 && (await display(page)) === 'none'; i++) await wait(25)
        await wait(50)
        const quick = await page.eval<Seen>(READ())
        assert.equal(quick.opacity, 1, 'reduced motion: whole at once')
        assert.deepEqual(quick.anims, [], 'reduced motion: nothing animates')
      })
    })
  }


/** A pointer path of real mouse moves, `step` px at a time (1 to 4), from one point to another. */
async function walk(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, step: number) {
  const d = Math.hypot(to.x - from.x, to.y - from.y)
  const n = Math.max(1, Math.ceil(d / step))
  for (let i = 1; i <= n; i++) {
    await page.hover(from.x + ((to.x - from.x) * i) / n, from.y + ((to.y - from.y) * i) / n)
    await wait(6)
  }
}
const lookIds = (style: StyleName, block: string) => {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  return plugin.blocks!.find((b) => b.id === block)!.looks.map((l) => l.id)
}

// the pointer crosses from the trigger into the card or the bubble along a stepped path (1 to 4 px per event), in every placement: core keeps the layer open while the pointer moves from one towards the other
for (const style of STYLES)
  for (const block of ['shadcn.hover-card', 'shadcn.tooltip'])
    test(`${style} ${block}: a stepped pointer path from the trigger into the panel keeps it open, in every placement`, { timeout: 600_000 }, async () => {
      for (const [i, look] of lookIds(style, block).entries())
        await withPage(style, block, look, {}, async (page) => {
          const t = await centre(page, TRIGGER)
          await page.hover(t.x, t.y)
          for (let k = 0; k < 40 && (await shown(page)) !== 'on'; k++) await wait(25)
          assert.equal(await shown(page), 'on', `${look}: resting on the trigger shows it`)
          await wait(300)
          const card = await centre(page, PANEL)
          const step = (i % 4) + 1
          await walk(page, t, card, step)
          await wait(450)
          assert.equal(await shown(page), 'on', `${look}: still open on the panel after a ${step} px path`)
          await page.hover(2, 2)
          for (let k = 0; k < 40 && (await shown(page)) !== 'off'; k++) await wait(25)
          assert.equal(await shown(page), 'off', `${look}: off both: closed`)
        })
    })

// ---------- behaviour ----------
for (const style of STYLES) {
  // popover and dropdown-menu are anchored popover layers: their behaviour is in popover-behaviour.spec.ts and dropdown-menu-behaviour.spec.ts
  for (const block of ['shadcn.hover-card', 'shadcn.tooltip'])
    test(`${style} ${block}: the pointer resting on the trigger (150 ms) or focus shows it, leaving hides it (300 ms), Escape closes it at once and keeps the focus on the trigger`, { timeout: 120_000 }, async () => {
      const closed = async (what: string) => { for (let k = 0; k < 60 && (await shown(page_)) !== 'off'; k++) await wait(25); assert.equal(await shown(page_), 'off', what) }
      let page_!: Page
      await withPage(style, block, 'default', {}, async (page) => {
        page_ = page
        assert.equal(await shown(page), 'off')
        const t0 = Date.now()
        await hover.open(page)
        for (let k = 0; k < 40 && (await shown(page)) !== 'on'; k++) await wait(10)
        const opened = Date.now() - t0
        assert.equal(await shown(page), 'on', 'resting on the trigger shows it')
        assert.ok(opened >= 120 && opened < 450, `it opens after about 150 ms (${opened} ms)`)
        const t1 = Date.now()
        await hover.close(page)
        for (let k = 0; k < 80 && (await shown(page)) !== 'off'; k++) await wait(10)
        const shut = Date.now() - t1
        assert.equal(await shown(page), 'off', 'leaving hides it')
        assert.ok(shut >= 250 && shut < 700, `it closes about 300 ms after the pointer left (${shut} ms)`)
        // keyboard: Tab onto the trigger shows it, Escape closes it with the focus on the trigger
        await page.focusVisible(TRIGGER)
        for (let k = 0; k < 40 && (await shown(page)) !== 'on'; k++) await wait(25)
        assert.equal(await shown(page), 'on', 'focus shows it')
        await page.key('Escape', 'Escape', 27)
        await closed('Escape closes it')
        assert.ok(await page.eval<boolean>(`document.activeElement === document.querySelector(${JSON.stringify(TRIGGER)})`), 'the focus stays on the trigger')
      })
    })
}
