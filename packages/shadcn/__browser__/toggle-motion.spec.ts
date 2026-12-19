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

// What moves in toggle, toggle-group and tabs, on the rendered boxes of a real Chrome (real clicks): the pressed or selected paint eases, and the line tab's underline fades in.
// A part-way value is read at a fixed time (the page's clock crawls, every animation is paused `at` ms into its cycle), never by catching a frame (opening.spec.ts, style-opening.spec.ts).
// Duration and easing are asserted on the computed style too: Tailwind's `transition-*` is 150 ms with cubic-bezier(.4,0,.2,1), which core's `smooth` writes.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const SMOOTH = 'cubic-bezier(0.4, 0, 0.2, 1)'

async function withPage(style: StyleName, block: string, look: string, settings: [string, string | number][], run: (page: Page) => Promise<void>) {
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
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-toggle-motion-'))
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
const settle = async (page: Page) => {
  await page.eval(`(() => { for (const a of document.getAnimations()) a.play(); return true })()`)
  for (let i = 0; i < 400 && (await page.eval<number>('document.getAnimations().length')) > 0; i++) await wait(25)
}
const reduce = (page: Page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
/** The alpha-weighted channel sum of a computed rgba()/rgb()/color(): one number that moves when a fill eases from transparent to a colour. */
const PAINT = (sel: string, prop = 'backgroundColor') => `(() => { const c = getComputedStyle(document.querySelector('${sel}')).${prop}; const n = (c.match(/[\\d.]+/g) || []).map(Number); return n.length === 4 ? n[3] * 1000 + n[0] + n[1] + n[2] : n.length === 3 ? 1000 + n[0] + n[1] + n[2] : -1 })()`
const TIMING = (sel: string) => `(() => { const c = getComputedStyle(document.querySelector('${sel}')); return { property: c.transitionProperty, duration: c.transitionDuration, ease: c.transitionTimingFunction } })()`
const strictly = (v: number, a: number, b: number, what: string) => assert.ok(v > Math.min(a, b) + 0.02 * Math.abs(b - a) && v < Math.max(a, b) - 0.02 * Math.abs(b - a), `${what}: ${v} is not part-way between ${a} and ${b}`)
const clickAt = async (page: Page, sel: string) => {
  const r = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('${sel}').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y })
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 })
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 })
}
/** A real mouse action, then the read, with the clock crawling: the mouse events themselves start the transition. */
const frozenBy = async (page: Page, act: () => Promise<void>, read: string, at: number) => {
  await page.send('Animation.enable')
  await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
  try {
    await act()
    for (let i = 0; i < 200 && !(await page.eval<boolean>('document.getAnimations().length > 0')); i++) await wait(25)
    return await page.eval<{ n: number; v: any }>(`(() => { const all = document.getAnimations(); for (const a of all) { a.pause(); a.currentTime = ${at} } return { n: all.length, v: (${read}) } })()`)
  } finally {
    await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
  }
}
const clickFrozen = (page: Page, sel: string, read: string, at: number) => frozenBy(page, () => clickAt(page, sel), read, at)
const awayFrozen = (page: Page, read: string, at: number) => frozenBy(page, () => page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }).then(() => undefined), read, at)
/** Press the first button of the page with a real click and let go of it with the mouse: both ends of the fill are part-way 75 ms in, and the pressed paint is not the rest paint. Returns the pressed paint. */
const pressAndLeave = async (page: Page, sel: string) => {
  const rest = await page.eval<number>(PAINT(sel))
  const pressing = await clickFrozen(page, sel, PAINT(sel), 75)
  assert.ok(pressing.n > 0, 'pressing animates')
  await settle(page)
  const pressed = await page.eval<number>(PAINT(sel))
  assert.notEqual(pressed, rest, 'a pressed item is painted differently')
  strictly(pressing.v, rest, pressed, 'pressing, 75 ms in')
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 })
  await settle(page)
  assert.equal(await page.eval<number>(PAINT(sel)), pressed, 'it stays pressed when the mouse leaves')
  // turn it off with a click: under the mouse it is hovered, and when the mouse leaves the hover fill goes back to the rest paint
  await clickAt(page, sel)
  await settle(page)
  const hovered = await page.eval<number>(PAINT(sel))
  assert.notEqual(hovered, rest, 'a hovered item is painted differently')
  const releasing = await awayFrozen(page, PAINT(sel), 75)
  assert.ok(releasing.n > 0, 'the hover fill is animated away')
  strictly(releasing.v, hovered, rest, 'leaving, 75 ms in')
  await settle(page)
  assert.equal(await page.eval<number>(PAINT(sel)), rest, 'the rest paint again')
  return { pressed, rest, releasing }
}
const WHAT: Record<StyleName, string> = { 'new-york': 'all', nova: 'all', rhea: 'background-color' }

for (const style of ['new-york', 'nova', 'rhea'] as const) {
  test(`${style} toggle: pressing eases the fill in 150 ms (smooth); at once under reduced motion`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.toggle', 'default', [['variant', 'outline']], async (page) => {
      const sel = 'button'
      const t = await page.eval<{ property: string; duration: string; ease: string }>(TIMING(sel))
      assert.equal(t.duration.split(', ')[0], '0.15s', JSON.stringify(t))
      assert.ok(t.ease.startsWith(SMOOTH), JSON.stringify(t))
      assert.ok(t.property.includes(WHAT[style]), JSON.stringify(t))
      const { pressed } = await pressAndLeave(page, sel)
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 })
      await reduce(page)
      await clickAt(page, sel)
      assert.equal(await page.eval<number>(PAINT(sel)), pressed, 'reduced motion presses at once')
    })
  })

  // New York: shadcn's group item is `transition-[color,box-shadow]`, so its fill changes at once there; Culm's `transition: all` eases it (gap toggle-transition-property, which names the toggle and the group). This asserts what Culm draws.
  test(`${style} toggle-group: pressing an item eases its fill in 150 ms`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.toggle-group', 'multiple', [], async (page) => {
      const sel = 'button'
      const t = await page.eval<{ duration: string; ease: string }>(TIMING(sel))
      assert.equal(t.duration.split(', ')[0], '0.15s', JSON.stringify(t))
      assert.ok(t.ease.startsWith(SMOOTH), JSON.stringify(t))
      await pressAndLeave(page, sel)
    })
  })

  test(`${style} tabs default: the chosen tab's pill fills in and its text darkens part-way, the old tab's pill empties and its text fades, in 150 ms`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.tabs', 'default', [], async (page) => {
      const TAB = (n: number) => `[role=tab]:nth-of-type(${n})`
      const timing = await page.eval<{ property: string; duration: string; ease: string }>(TIMING(TAB(2)))
      assert.equal(timing.duration.split(', ')[0], '0.15s', JSON.stringify(timing))
      assert.ok(timing.ease.startsWith(SMOOTH), JSON.stringify(timing))
      // the fill's alpha and the text colour's channels, and, where the style draws one, the shadow's alpha (what the tab's own `shadow-sm` is)
      const ALPHA = (n: number) => `(() => { const c = getComputedStyle(document.querySelector('${TAB(n)}')).backgroundColor; const m = c.match(/[\\d.]+/g).map(Number); return m.length === 4 ? m[3] : 1 })()`
      const TEXT = (n: number) => `(() => { const m = getComputedStyle(document.querySelector('${TAB(n)}')).color.match(/[\\d.]+/g).map(Number); return m[0] + m[1] + m[2] })()`
      const SHADOW = (n: number) => `(() => { const b = getComputedStyle(document.querySelector('${TAB(n)}')).boxShadow; return (b.match(/rgba?\\([^)]*\\)/g) || []).reduce((a, c) => { const m = c.match(/[\\d.]+/g).map(Number); return a + (m.length === 4 ? m[3] : 1) }, 0) })()`
      const reads = { ['fill 2']: ALPHA(2), ['text 2']: TEXT(2), ['fill 1']: ALPHA(1), ['text 1']: TEXT(1), ['shadow 2']: SHADOW(2) }
      const before = Object.fromEntries(await Promise.all(Object.entries(reads).map(async ([k, r]) => [k, await page.eval<number>(r)])))
      assert.equal(before['fill 2'], 0, 'the second tab has no fill yet')
      assert.ok(before['fill 1'] > 0, 'the first tab is filled')
      const part = await clickFrozen(page, TAB(2), `({ ${Object.entries(reads).map(([k, r]) => `'${k}': ${r}`).join(', ')} })`, 75)
      assert.ok(part.n > 0, 'choosing a tab animates')
      await settle(page)
      const after = Object.fromEntries(await Promise.all(Object.entries(reads).map(async ([k, r]) => [k, await page.eval<number>(r)])))
      for (const k of ['fill 2', 'text 2', 'fill 1', 'text 1', ...(style === 'rhea' ? [] : ['shadow 2'])]) {
        assert.notEqual(after[k], before[k], `${k} changes when the tab is chosen`)
        strictly(part.v[k], before[k], after[k], `${style} ${k}, 75 ms in`)
      }
    })
  })

  test(`${style} tabs line: the underline fades in over 150 ms (smooth) under the chosen tab`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.tabs', 'line', [], async (page) => {
      const TAB = '[role=tab]'
      assert.equal(await page.eval<number>(`document.querySelectorAll('${TAB}').length`), 3)
      const UL = (i: number) => `(() => { const s = document.querySelectorAll('${TAB}')[${i}].querySelector('[aria-label=indicator]'); return s ? Number(getComputedStyle(s).opacity) : -1 })()`
      assert.equal(await page.eval<number>(UL(1)), 0, 'the second tab has no underline yet')
      const timing = await page.eval<{ duration: string; ease: string }>(`(() => { const c = getComputedStyle(document.querySelectorAll('${TAB}')[1].querySelector('[aria-label=indicator]')); return { duration: c.transitionDuration, ease: c.transitionTimingFunction } })()`)
      assert.equal(timing.duration.split(', ')[0], '0.15s', JSON.stringify(timing))
      assert.ok(timing.ease.startsWith(SMOOTH), JSON.stringify(timing))
      const fading = await clickFrozen(page, `${TAB}:nth-of-type(2)`, UL(1), 75)
      assert.ok(fading.n > 0, 'choosing a tab animates')
      strictly(fading.v, 0, 1, 'the underline of the chosen tab, 75 ms in')
      await settle(page)
      assert.equal(await page.eval<number>(UL(1)), 1)
      assert.equal(await page.eval<number>(UL(0)), 0, 'the first tab lost its underline')
      // and back: the underline of the tab left fades out, part-way too
      const leaving = await clickFrozen(page, `${TAB}:nth-of-type(1)`, UL(1), 75)
      assert.ok(leaving.n > 0, 'choosing the first tab again animates')
      strictly(leaving.v, 1, 0, 'the underline of the tab left, 75 ms in')
      await settle(page)
      assert.equal(await page.eval<number>(UL(1)), 0)
    })
  })
}
