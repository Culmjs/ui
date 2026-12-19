import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'

// The carousel's slide, measured on the rendered boxes of a real Chrome (the method of opening.spec.ts): Next and Previous move the strip one slide in 500 ms with core's `out` curve, cubic-bezier(0, 0, 0.2, 1).
// A part-way value is read at a fixed time, never by catching a frame: one page script clicks, the page's clock crawls, every animation is paused 100 ms into its cycle and the strip's x is read once.
// What it proves: the duration and the curve (read from the computed style of the moving element), that the strip is part-way at 100 ms and where the curve says it should be, that it ends one slide over, that the end buttons do nothing, and that reduced motion jumps.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const reduce = (page: Page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })

async function withPage(style: StyleName, look: string, run: (page: Page) => Promise<void>, width = 800) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  const r = insertBlock(registry, 'shadcn.carousel', look, 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  site.pages[0].root.style = { base: { padding: [24, 64, 24, 64] } } as never
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-carousel-'))
  await writeFile(join(dir, 'page.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'page.html')).href, width, 600)
  try {
    await page.eval('document.fonts.ready.then(() => true)')
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}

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
const now = (page: Page, act: string, read: string) => page.eval<any>(`(() => { ${act}; return (${read}) })()`)

// the carousel's own parts: the root has the state attribute; its first child is the clip, whose first child is the first level of the strip
const ROOT = `document.querySelector('[data-s-slide]')`
const LEVEL = `${ROOT}.firstElementChild.firstElementChild`
const X = `new DOMMatrix(getComputedStyle(${LEVEL}).transform).e`
const SLIDE = `${ROOT}.getAttribute('data-s-slide')`
// the card of slide n: the centre of its number, relative to the carousel (the digits differ in width, so their left edges would not line up)
const NUMBER_X = (n: number) => `(() => { const s = [...${ROOT}.querySelectorAll('span')].find((e) => e.textContent === '${n}'); const r = s.getBoundingClientRect(); return Math.round((r.left + r.width / 2 - ${ROOT}.getBoundingClientRect().left) * 10) / 10 })()`
const NEXT = `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Next slide' && b.offsetParent).click()`
const PREV = `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Previous slide' && b.offsetParent).click()`
// at the end the live button is gone and its faded box stands there: not a button, and a click on it changes nothing
const DEAD_END = `(() => { const e = [...${ROOT}.children].find((c) => getComputedStyle(c).opacity === '0.5' && c.offsetParent); e.click(); return !e.querySelector('button') && e.tabIndex < 0 })()`
const HAS_BUTTON = (label: string) => `[...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === '${label}' && b.offsetParent).length`
const TIMING = `(() => { const c = getComputedStyle(${LEVEL}); return { property: c.transitionProperty, duration: c.transitionDuration, ease: c.transitionTimingFunction } })()`

/** y of cubic-bezier(0, 0, 0.2, 1) at time fraction t (core's `out`): the share of the slide done at 100 ms of 500. */
const bezier = (t: number) => {
  const [x1, y1, x2, y2] = [0, 0, 0.2, 1]
  const at = (u: number, a: number, b: number) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u ** 2 * b + u ** 3
  let lo = 0, hi = 1
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2
    if (at(m, x1, x2) < t) lo = m
    else hi = m
  }
  return at((lo + hi) / 2, y1, y2)
}

for (const style of STYLES)
  test(`${style} carousel: Next and Previous slide the strip one slide in 500 ms (out); the ends stop; reduced motion jumps`, { timeout: 180_000 }, async () => {
    await withPage(style, 'default', async (page) => {
      assert.equal(await page.eval(SLIDE), 's1')
      const timing = await page.eval<{ property: string; duration: string; ease: string }>(TIMING)
      assert.ok(timing.property.split(', ').some((x) => x === 'transform' || x === 'all'), `the strip transitions its transform (and its offsets: all): ${timing.property}`)
      assert.equal(timing.duration.split(', ')[0], '0.5s')
      assert.equal(timing.ease, 'cubic-bezier(0, 0, 0.2, 1)')
      assert.equal(await page.eval(HAS_BUTTON('Previous slide')), 0, 'at slide 1 Previous is a faded box, not a button')
      assert.equal(await page.eval(HAS_BUTTON('Next slide')), 1)
      const x0 = await page.eval<number>(NUMBER_X(1))
      // the first position: Previous is faded and does nothing, Next is a button that moves
      const pitch = await page.eval<number>(`${ROOT}.firstElementChild.getBoundingClientRect().width`)
      assert.ok(pitch > 200, `the clip is ${pitch} px wide`)

      const opening = await frozen(page, NEXT, X)
      assert.ok(opening.n > 0, 'Next animates')
      // 100 ms into 500 ms of `out`: the share of the slide that is done is the curve's, within a few percent
      const share = Math.abs(opening.v) / (pitch + 16) // the first level is the clip's width plus the strip's -16 margin
      const want = bezier(100 / 500)
      assert.ok(share > 0.05 && share < 0.95, `part-way: ${share}`)
      assert.ok(Math.abs(share - want) < 0.03, `the curve: ${share} against ${want}`)
      await settle(page)
      assert.equal(await page.eval(SLIDE), 's2')
      const at2 = await page.eval<number>(NUMBER_X(2))
      assert.ok(Math.abs(at2 - x0) < 1, `slide 2 is where slide 1 was: ${at2} for ${x0}`)

      const back = await frozen(page, PREV, X)
      assert.ok(back.n > 0, 'Previous animates')
      const left = Math.abs(back.v) / (pitch + 16)
      assert.ok(left > 0.05 && left < 0.95, `part-way back: ${left}`)
      assert.ok(Math.abs(1 - left - want) < 0.03, `the curve back: ${1 - left} against ${want}`)
      await settle(page)
      assert.equal(await page.eval(SLIDE), 's1')
      assert.ok(Math.abs((await page.eval<number>(NUMBER_X(1))) - x0) < 1)

      // every position: Next four times reaches slide 5, which is where slide 1 was; Next is then a dead button (it sets nothing)
      for (let i = 2; i <= 5; i++) {
        await page.eval(NEXT)
        await settle(page)
        assert.equal(await page.eval(SLIDE), `s${i}`)
        const at = await page.eval<number>(NUMBER_X(i))
        assert.ok(Math.abs(at - x0) < 1, `slide ${i} is in view: its number is at ${at}, slide 1's was at ${x0}`)
      }
      assert.equal(await page.eval(HAS_BUTTON('Next slide')), 0, 'no live Next button at the end')
      assert.equal(await page.eval(DEAD_END), true, 'the faded copy is no button and a click does nothing')
      await settle(page)
      assert.equal(await page.eval(SLIDE), 's5', 'Next at the last position stays')
      assert.equal(await page.eval<number>('document.getAnimations().length'), 0)

      // reduced motion: the strip is at the other slide at the first read after the click
      await reduce(page)
      const jumped = await now(page, PREV, NUMBER_X(4))
      assert.ok(Math.abs(jumped - x0) < 1, `reduced motion jumps: slide 4 is at ${jumped} for ${x0}`)
    })
  })

test('carousel (vertical look): the strip slides on y, 146 px (one card) a stop, 500 ms, and the last stop is where the strip ends', { timeout: 180_000 }, async () => {
  await withPage('new-york', 'vertical', async (page) => {
    const Y = `new DOMMatrix(getComputedStyle(${LEVEL}).transform).f`
    const timing = await page.eval<{ duration: string; ease: string }>(TIMING)
    assert.equal(timing.duration.split(', ')[0], '0.5s')
    assert.equal(timing.ease, 'cubic-bezier(0, 0, 0.2, 1)')
    const NUMBER_Y = (n: number) => `(() => { const s = [...${ROOT}.querySelectorAll('span')].find((e) => e.textContent === '${n}'); const r = s.getBoundingClientRect(); return Math.round((r.top + r.height / 2 - ${ROOT}.getBoundingClientRect().top) * 10) / 10 })()`
    const y1 = await page.eval<number>(NUMBER_Y(1))
    const y2 = await page.eval<number>(NUMBER_Y(2))
    assert.equal(Math.round(y2 - y1), 146, 'the cards are 146 px apart: a flex item does not shrink below its content')
    const opening = await frozen(page, NEXT, Y)
    const share = Math.abs(opening.v) / 146
    assert.ok(Math.abs(share - bezier(100 / 500)) < 0.03, `the curve: ${share} against ${bezier(100 / 500)}`)
    assert.ok(Math.abs(await page.eval<number>(`new DOMMatrix(getComputedStyle(${LEVEL}).transform).e`)) < 0.5, 'no sideways move')
    await settle(page)
    assert.equal(await page.eval(SLIDE), 's2')
    assert.ok(Math.abs((await page.eval<number>(NUMBER_Y(2))) - y1) < 1, 'slide 2 is where slide 1 was')
    for (const i of [3, 4, 5]) {
      await page.eval(NEXT)
      await settle(page)
      assert.equal(await page.eval(SLIDE), `s${i}`)
    }
    // the last stop: the strip's end is the box's end (embla trims the last snap), 530 px along, not 4 x 146
    const last = await page.eval<number>(NUMBER_Y(5))
    const boxH = await page.eval<number>(`${ROOT}.firstElementChild.getBoundingClientRect().height`)
    assert.ok(last > 0 && last < boxH, `slide 5 is in the box: ${last} of ${boxH}`)
    assert.equal(await page.eval(DEAD_END), true, 'the faded copy is no button and a click does nothing')
    await settle(page)
    assert.equal(await page.eval(SLIDE), 's5', 'Next at the last position stays')
  })
})

test('carousel (size look, 3 up): the strip moves a third of its width per slide and stops after slide 3', { timeout: 180_000 }, async () => {
  await withPage('nova', 'size', async (page) => {
    const x0 = await page.eval<number>(NUMBER_X(1))
    for (const i of [2, 3]) {
      await page.eval(NEXT)
      await settle(page)
      assert.equal(await page.eval(SLIDE), `s${i}`)
      const at = await page.eval<number>(NUMBER_X(i))
      assert.ok(Math.abs(at - x0) < 1, `slide ${i} is first in view: its number is at ${at}, slide 1's was at ${x0}`)
    }
    // the last position shows slides 3 to 5: Next is a faded box and does nothing
    assert.equal(await page.eval(DEAD_END), true)
    await settle(page)
    assert.equal(await page.eval(SLIDE), 's3')
  })
})

// A pressed button shifts 1 px down in Nova and Rhea (`active:translate-y-px`) and nowhere else: the placement (-16 px up, or a quarter turn) is on a wrapper, so the shift does not replace it.
for (const [style, look] of [['new-york', 'default'], ['nova', 'default'], ['rhea', 'default'], ['nova', 'vertical']] as const)
  test(`${style} carousel (${look}): a pressed Next button stays where it is (1 px down at most)`, { timeout: 120_000 }, async () => {
    await withPage(style, look, async (page) => {
      const BOX = `(() => { const r = document.querySelector('[data-n4]').getBoundingClientRect(); return { x: r.left, y: r.top } })()`
      await page.eval(`(() => { [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Next slide' && b.offsetParent).setAttribute('data-n4', ''); return true })()`)
      const rest = await page.eval<{ x: number; y: number }>(BOX)
      await page.send('DOM.enable')
      await page.send('CSS.enable')
      const { root } = (await page.send('DOM.getDocument', {})) as { root: { nodeId: number } }
      const { nodeId } = (await page.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-n4]' })) as { nodeId: number }
      await page.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['active'] })
      await wait(300)
      const down = await page.eval<{ x: number; y: number }>(BOX)
      const dx = down.x - rest.x
      const dy = down.y - rest.y
      // the vertical look turns the wrapper a quarter, so the shift goes sideways there (shadcn's `translate` is applied before the button's own rotation, a pixel down): 1 px either way, not 14
      if (look === 'vertical') assert.ok(Math.abs(dx) < 1.5 && Math.abs(dy) < 1.5, `at most 1 px: (${dx}, ${dy})`)
      else assert.ok(Math.abs(dx) < 1 && dy > -1 && dy < 2, `1 px down at most, no sideways jump: (${dx}, ${dy})`)
    })
  })
