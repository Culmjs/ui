import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'

// The browser side of motion for the blocks of lane e2 in Nova and Rhea (button-group, pagination, collapsible, empty, item): what moves, how long and on which curve, measured on the rendered page of a real Chrome.
// A part-way value is read at a fixed time (the page's clock crawls, every animation is paused `at` ms into its cycle), never by catching a frame, as style-opening.spec.ts does.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function withPage(style: StyleName, block: string, look: string, settings: [string, string][], run: (page: Page) => Promise<void>) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  const r = insertBlock(registry, block, look, 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  site.pages[0].root.children = [root]
  site.pages[0].root.style = { base: { padding: 24 } }
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-style-opening-e2-'))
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
/** Start a change with `act` while the page's clock crawls, wait for `ready`, put every animation `at` ms into its cycle and read `read` once. */
const frozen = async (page: Page, act: string | (() => Promise<unknown>), read: string, at: number, ready = 'document.getAnimations().length > 0') => {
  await page.send('Animation.enable')
  await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
  try {
    if (typeof act === 'string') await page.eval(`(() => { ${act}; return true })()`)
    else await act()
    for (let i = 0; i < 200 && !(await page.eval<boolean>(`!!(${ready})`)); i++) await wait(25)
    return await page.eval<{ n: number; timing: { duration: number; easing: string; kf: string }[]; v: any }>(
      `(() => { const all = document.getAnimations(); const timing = all.map((a) => { const t = a.effect.getTiming(); return { duration: Number(t.duration), easing: t.easing, kf: a.effect.getKeyframes?.()[0]?.easing } }); for (const a of all) { a.pause(); a.currentTime = ${at} } return { n: all.length, timing, v: (${read}) } })()`,
    )
  } finally {
    await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
  }
}
const strictly = (v: number, lo: number, hi: number, what: string) => assert.ok(v > lo + 0.02 * Math.abs(hi - lo) && v < hi - 0.02 * Math.abs(hi - lo), `${what}: ${v} is not part-way between ${lo} and ${hi}`)

// ---------- the collapsible: the items fade in over 150 ms ease-out (a departure from shadcn, whose content opens at once: the owner's rule that what moves is animated) ----------
const CONTENT = `document.querySelector('main > div > div > div:last-child')`
const TOGGLE = `document.querySelector('main button').click()`
for (const style of ['nova', 'rhea'] as const)
  test(`${style} collapsible: the items fade in, 150 ms ease-out, and are shown at once under reduced motion`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.collapsible', 'default', [], async (page) => {
      assert.equal(await page.eval<string>(`getComputedStyle(${CONTENT}).display`), 'none', 'closed: not drawn')
      const opening = await frozen(page, TOGGLE, `Number(getComputedStyle(${CONTENT}).opacity)`, 75)
      // the fade, and the trigger's own fill transition (tested below)
      assert.ok(opening.timing.some((x) => x.duration === 150 && (x.easing === 'ease-out' || x.kf === 'cubic-bezier(0.33333333, 0.66666667, 0.66666667, 1)')), JSON.stringify(opening.timing))
      strictly(opening.v, 0, 1, 'the items, 75 ms into opening')
      await page.eval(`(() => { for (const a of document.getAnimations()) a.finish(); return true })()`)
      assert.equal(await page.eval<number>(`Number(getComputedStyle(${CONTENT}).opacity)`), 1)
      assert.equal(await page.eval<string>(`getComputedStyle(${CONTENT}).display`), 'flex', 'open: drawn')
      // closed again, then opened under reduced motion: no animation
      await page.eval(`(() => { ${TOGGLE}; return true })()`)
      await reduce(page)
      await page.eval(`(() => { ${TOGGLE}; return true })()`)
      assert.equal(await page.eval<number>('document.getAnimations().length'), 0, 'reduced motion: nothing animates')
      assert.equal(await page.eval<number>(`Number(getComputedStyle(${CONTENT}).opacity)`), 1)
    })
  })

// ---------- the collapsible's trigger keeps a muted fill while open (aria-expanded:bg-muted): it eases in over the button's transition-all 150 ms; closing hides the items at once, as shadcn's (Radix, no keyframe class) ----------
const TRIGGER = `document.querySelector('main button')`
for (const style of ['nova', 'rhea'] as const)
  test(`${style} collapsible: the open trigger's fill is part-way 75 ms in (150 ms, Tailwind's curve), and closing hides the items at once`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.collapsible', 'default', [], async (page) => {
      const rest = await page.eval<string>(`getComputedStyle(${TRIGGER}).backgroundColor`)
      const opening = await frozen(page, TOGGLE, `getComputedStyle(${TRIGGER}).backgroundColor`, 75, `document.getAnimations().some((a) => a instanceof CSSTransition)`)
      const fill = opening.timing.find((x) => x.duration === 150 && x.easing === 'ease')
      assert.ok(opening.timing.some((x) => x.duration === 150), JSON.stringify(opening.timing))
      assert.ok(fill || opening.timing.some((x) => x.easing === 'cubic-bezier(0.4, 0, 0.2, 1)'), JSON.stringify(opening.timing))
      await page.eval(`(() => { for (const a of document.getAnimations()) a.finish(); return true })()`)
      const end = await page.eval<string>(`getComputedStyle(${TRIGGER}).backgroundColor`)
      assert.notEqual(end, rest, 'open: the trigger has its muted fill')
      assert.notEqual(opening.v, end, 'at 75 ms it is not yet the end colour')
      assert.notEqual(opening.v, rest, 'nor the rest colour')
      await page.eval(`(() => { ${TOGGLE}; return true })()`)
      assert.equal(await page.eval<string>(`getComputedStyle(${CONTENT}).display`), 'none', 'closed: the items are gone at once')
    })
  })

// ---------- the item: the link form's hover fill eases in 100 ms (transition-colors duration-100), not Tailwind's 150 ----------
const ITEM = `document.querySelector('main > div > div')`
for (const style of ['nova', 'rhea'] as const)
  test(`${style} item: the hover fill of the link form is part-way 50 ms in and its transition is 100 ms`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.item', 'icon', [['linked', 'link']], async (page) => {
      const t = await page.eval<{ property: string; duration: string; easing: string }>(`(() => { const c = getComputedStyle(${ITEM}); return { property: c.transitionProperty, duration: c.transitionDuration, easing: c.transitionTimingFunction } })()`)
      assert.equal(t.duration.split(', ')[0], '0.1s', JSON.stringify(t))
      assert.ok(t.property.includes('background-color'), JSON.stringify(t))
      assert.equal(t.easing.split(/, (?=[a-z])/)[0], 'cubic-bezier(0.4, 0, 0.2, 1)', 'Tailwind\'s default curve')
      const rest = await page.eval<string>(`getComputedStyle(${ITEM}).backgroundColor`)
      const rect = await page.eval<{ x: number; y: number }>(`(() => { const r = ${ITEM}.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
      const hovering = await frozen(page, () => page.hover(rect.x, rect.y), `getComputedStyle(${ITEM}).backgroundColor`, 50, `document.getAnimations().some((a) => a instanceof CSSTransition)`)
      assert.ok(hovering.timing.some((x) => x.duration === 100), JSON.stringify(hovering.timing))
      await page.eval(`(() => { for (const a of document.getAnimations()) a.finish(); return true })()`)
      const end = await page.eval<string>(`getComputedStyle(${ITEM}).backgroundColor`)
      assert.notEqual(end, rest, 'the hover fill is not the rest colour')
      assert.notEqual(hovering.v, end, 'at 50 ms it is not yet the end colour')
      assert.notEqual(hovering.v, rest, 'nor the rest colour')
    })
  })

// ---------- the buttons of a pagination and of a button group are the style's button: transition-all 150 ms on Tailwind's curve ----------
for (const style of ['nova', 'rhea'] as const)
  for (const [block, look] of [['shadcn.pagination', 'default'], ['shadcn.button-group', 'default'], ['shadcn.empty', 'default'], ['shadcn.item', 'icon']] as const)
    test(`${style} ${block}: its buttons ease their colour and ring over 150 ms`, { timeout: 120_000 }, async () => {
      await withPage(style, block, look, [], async (page) => {
        const t = await page.eval<{ property: string; duration: string; easing: string }>(`(() => { const c = getComputedStyle(document.querySelector('main a, main button')); return { property: c.transitionProperty, duration: c.transitionDuration, easing: c.transitionTimingFunction } })()`)
        assert.equal(t.property.split(', ')[0], 'all', JSON.stringify(t))
        assert.equal(t.duration.split(', ')[0], '0.15s', JSON.stringify(t))
        assert.equal(t.easing.split(/, (?=[a-z])/)[0], 'cubic-bezier(0.4, 0, 0.2, 1)', JSON.stringify(t))
      })
    })
