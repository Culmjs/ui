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

// How the four popup blocks (popover, hover-card, tooltip, dropdown-menu) move and behave, measured in a real Chrome in every style.
// Motion: the panel fades, scales from 95 % and slides 8 px in; a value part-way is read at a fixed time (the page's clock crawls, every animation is paused `at` ms into its cycle: never a caught frame), and the length and the curve
// are read off the browser's own animations (`getAnimations()`), not off the style text. The kit's curve is core's `out`, cubic-bezier(0, 0, 0.2, 1); shadcn's is tw-animate-css's CSS `ease` (gap dialog-ease-curve).
// Behaviour: what shows and hides the panel (a click, a hover, a focus, Escape), with a real mouse and keyboard.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const OUT = 'cubic-bezier(0, 0, 0.2, 1)'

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
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}

const ROOT = 'main > div > :nth-child(1)'
const TRIGGER = `${ROOT} > button, ${ROOT} > a`
const PANEL = `${ROOT} > :nth-child(2)`
const centre = (page: Page, sel: string) => page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
const shown = (page: Page) => page.eval<string | null>(`document.querySelector(${JSON.stringify(ROOT)}).getAttribute('data-s-shown')`)
const display = (page: Page) => page.eval<string>(`getComputedStyle(document.querySelector(${JSON.stringify(PANEL)})).display`)

/** What the panel looks like now: opacity, its scale (the `scale` property times the transform's) and its animations (property, length, curve). */
const READ = `(() => {
  const p = document.querySelector(${JSON.stringify(PANEL)}), cs = getComputedStyle(p)
  const s = cs.scale === 'none' ? 1 : Number(cs.scale.split(' ')[0])
  const m = cs.transform === 'none' ? 1 : new DOMMatrix(cs.transform).a
  return { opacity: Number(cs.opacity), scale: s * m, display: cs.display, anims: document.getAnimations().filter((a) => a.effect.target === p).map((a) => ({ prop: a.transitionProperty, ms: a.effect.getTiming().duration, ease: a.effect.getTiming().easing })) }
})()`
type Seen = { opacity: number; scale: number; display: string; anims: { prop: string; ms: number; ease: string }[] }

/** Start a change with `act` while the clock crawls, wait for the panel's animation, put every animation `at` ms into its cycle and read once. */
async function frozen(page: Page, act: () => Promise<void>, at: number): Promise<Seen> {
  await page.send('Animation.enable')
  await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
  try {
    await act()
    for (let i = 0; i < 200 && !(await page.eval<boolean>(`document.getAnimations().length > 0`)); i++) await wait(25)
    return await page.eval<Seen>(`(() => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = ${at} } return ${READ} })()`)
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
]

for (const style of STYLES)
  for (const [block, way, lengths] of BLOCKS) {
    const ms = lengths[style]
    test(`${style} ${block}: opens part-way ${Math.round(ms / 2)} ms into ${ms} ms on core's out curve, closes the same way, and under reduced motion at once`, { timeout: 180_000 }, async () => {
      await withPage(style, block, 'default', {}, async (page) => {
        assert.equal(await display(page), 'none', 'closed at first')
        const at = Math.round(ms / 2)
        const opening = await frozen(page, () => way.open(page), at)
        assert.ok(opening.anims.length > 0, 'the opening animates')
        part(opening.opacity, 0, 1, `opacity, ${at} ms into opening`)
        part(opening.scale, 0.95, 1, `scale, ${at} ms into opening`)
        for (const a of opening.anims) {
          assert.equal(a.ms, ms, `${a.prop}: length`)
          assert.equal(a.ease, OUT, `${a.prop}: curve`)
        }
        await settle(page)
        const open = await page.eval<Seen>(READ)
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
        await wait(50)
        const quick = await page.eval<Seen>(READ)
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

// the pointer crosses from the trigger into the card or the bubble along a stepped path (1 to 4 px per event), in every placement: the gap between them is inside the hovered panel (a margin is in neither box and closes it)
for (const style of STYLES)
  for (const block of ['shadcn.hover-card', 'shadcn.tooltip'])
    test(`${style} ${block}: a stepped pointer path from the trigger into the panel keeps it open, in every placement`, { timeout: 600_000 }, async () => {
      for (const [i, look] of lookIds(style, block).entries())
        await withPage(style, block, look, {}, async (page) => {
          const t = await centre(page, TRIGGER)
          await page.hover(t.x, t.y)
          await wait(300)
          assert.equal(await shown(page), 'on', `${look}: hover shows`)
          const card = await centre(page, `${PANEL} > :first-child`)
          const step = (i % 4) + 1
          await walk(page, t, card, step)
          await wait(300)
          assert.equal(await shown(page), 'on', `${look}: still open on the card after a ${step} px path`)
          await page.hover(2, 2)
          await wait(300)
          assert.equal(await shown(page), 'off', `${look}: off both: closed`)
        })
    })

// ---------- behaviour ----------
for (const style of STYLES) {
  test(`${style} popover: a click opens and closes it, aria-expanded follows, Escape closes it and returns focus to the trigger`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.popover', 'default', {}, async (page) => {
      const expanded = () => page.eval<string | null>(`document.querySelector(${JSON.stringify(TRIGGER)}).getAttribute('aria-expanded')`)
      assert.equal(await expanded(), 'false')
      await click.open(page)
      await wait(300)
      assert.equal(await shown(page), 'on')
      assert.equal(await expanded(), 'true')
      assert.notEqual(await display(page), 'none')
      await page.key('Escape', 'Escape', 27)
      await wait(300)
      assert.equal(await shown(page), 'off', 'Escape closes')
      assert.equal(await expanded(), 'false')
      assert.equal(await page.eval<boolean>(`document.activeElement === document.querySelector(${JSON.stringify(TRIGGER)})`), true, 'focus is back on the trigger')
      await click.open(page)
      await wait(300)
      await click.close(page)
      await wait(300)
      assert.equal(await shown(page), 'off', 'a second click closes')
    })
  })

  for (const block of ['shadcn.hover-card', 'shadcn.tooltip'])
    test(`${style} ${block}: the pointer or focus on the trigger shows it, leaving hides it, and the pointer can cross from the trigger into the panel`, { timeout: 120_000 }, async () => {
      await withPage(style, block, 'default', {}, async (page) => {
        assert.equal(await shown(page), 'off')
        await hover.open(page)
        await wait(300)
        assert.equal(await shown(page), 'on', 'hover shows')
        await hover.close(page)
        await wait(300)
        assert.equal(await shown(page), 'off', 'leaving hides')
        // keyboard: Tab onto the trigger shows it, blur hides it
        await page.focusVisible(TRIGGER)
        await wait(300)
        assert.equal(await shown(page), 'on', 'focus shows')
        await page.eval('document.activeElement.blur()')
        await wait(300)
        assert.equal(await shown(page), 'off', 'blur hides')
      })
    })

  test(`${style} dropdown-menu: a click opens it, an item takes the accent fill under the pointer, the submenu opens on hover and Escape closes the menu`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.dropdown-menu', 'default', {}, async (page) => {
      await click.open(page)
      await wait(400)
      assert.equal(await shown(page), 'on')
      const bgOf = (sel: string) => page.eval<string>(`getComputedStyle(document.querySelector(${JSON.stringify(sel)})).backgroundColor`)
      const first = `${PANEL} > :nth-child(2)` // Profile (the label is the first row)
      const rest = await bgOf(first)
      const p = await centre(page, first)
      await page.hover(p.x, p.y)
      await wait(400)
      assert.notEqual(await bgOf(first), rest, 'the item is filled under the pointer')
      // the submenu: the 8th child of the panel is "Invite users" (label, 4 items, separator, Team, sub)
      const sub = `${PANEL} > :nth-child(8)`
      const subPanel = `${sub} > :nth-child(2)`
      const subDisplay = () => page.eval<string>(`getComputedStyle(document.querySelector(${JSON.stringify(subPanel)})).display`)
      assert.equal(await subDisplay(), 'none', 'the submenu is closed at first')
      const s = await centre(page, `${sub} > :nth-child(1)`)
      await page.hover(s.x, s.y)
      await wait(400)
      assert.notEqual(await subDisplay(), 'none', 'hovering the sub-trigger opens the submenu')
      const q = await centre(page, `${subPanel} > :nth-child(1)`)
      await walk(page, s, q, 2)
      await wait(400)
      assert.notEqual(await subDisplay(), 'none', 'the pointer on the submenu keeps it open (a 2 px path from its row)')
      await page.hover(p.x, p.y)
      await wait(400)
      assert.equal(await subDisplay(), 'none', 'back on another item: the submenu closes')
      await page.eval(`document.querySelector(${JSON.stringify(TRIGGER)}).focus()`)
      await page.key('Escape', 'Escape', 27)
      await wait(300)
      assert.equal(await shown(page), 'off', 'Escape closes the menu')
    })
  })
}
