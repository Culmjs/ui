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

// The toast's and sonner's slide in and out, measured on the rendered boxes of a real Chrome (the method of opening.spec.ts). Toast: the bar moves its own height up from below in 500 ms with core's `out`, cubic-bezier(0, 0, 0.2, 1);
// sonner: the same move and an opacity fade in 400 ms with `smooth`, cubic-bezier(0.4, 0, 0.2, 1). Each is read 100 ms into its cycle at a fixed time (the page's clock crawls, every animation is paused), on showing and on hiding, and again under reduced motion.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const reduce = (page: Page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })

async function withPage(style: StyleName, block: string, run: (page: Page) => Promise<void>) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  const r = insertBlock(registry, block, 'default', 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-popup-'))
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

/** y of the cubic bezier (x1, y1, x2, y2) at time fraction t. */
const bezier = (t: number, [x1, y1, x2, y2]: number[]) => {
  const at = (u: number, a: number, b: number) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u ** 2 * b + u ** 3
  let lo = 0, hi = 1
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2
    if (at(m, x1, x2) < t) lo = m
    else hi = m
  }
  return at((lo + hi) / 2, y1, y2)
}

const BAR = `document.querySelector('[popover]')`
const OPEN = `${BAR}.matches(':popover-open')`
const Y = `new DOMMatrix(getComputedStyle(${BAR}).transform).f`
const OPACITY = `parseFloat(getComputedStyle(${BAR}).opacity)`
const SHOW = `document.querySelector('button').click()`
const HIDE = (label: string) => `[...${BAR}.querySelectorAll('button')].find((b) => b.textContent.trim() === '${label}' && b.offsetParent).click()`
const TIMING = `(() => { const c = getComputedStyle(${BAR}); return { property: c.transitionProperty, duration: c.transitionDuration, ease: c.transitionTimingFunction } })()`
const strictly = (v: number, lo: number, hi: number, what: string) => assert.ok(v > Math.min(lo, hi) + 0.02 * Math.abs(hi - lo) && v < Math.max(lo, hi) - 0.02 * Math.abs(hi - lo), `${what}: ${v} is not part-way between ${lo} and ${hi}`)

const CASES = [
  { block: 'shadcn.toast', ms: 500, ease: 'cubic-bezier(0, 0, 0.2, 1)', curve: [0, 0, 0.2, 1], fades: false, close: 'Close toast' },
  { block: 'shadcn.sonner', ms: 400, ease: 'cubic-bezier(0.4, 0, 0.2, 1)', curve: [0.4, 0, 0.2, 1], fades: true, close: 'Undo' },
]
for (const style of STYLES)
  for (const k of CASES)
    test(`${style} ${k.block}: it slides in and out in ${k.ms} ms (${k.ease})${k.fades ? ' and fades' : ''}; reduced motion is at once`, { timeout: 180_000 }, async () => {
      await withPage(style, k.block, async (page) => {
        const timing = await page.eval<{ property: string; duration: string; ease: string }>(TIMING)
        for (const p of k.fades ? ['transform', 'opacity'] : ['transform']) assert.ok(timing.property.split(', ').some((x) => x === p || x === 'all'), `${p} is transitioned: ${timing.property}`)
        assert.equal(timing.duration.split(', ')[0], `${k.ms / 1000}s`)
        assert.equal(timing.ease.split(k.ease).join('').replace(/[, ]/g, ''), '', `every property eases with ${k.ease}: ${timing.ease}`)
        assert.equal(await page.eval(OPEN), false, 'closed at first')
        // showing: the bar rises from its own height below to 0
        const shown = await frozen(page, SHOW, `[${Y}, ${OPACITY}]`, 100, `${OPEN}`)
        assert.ok(shown.n > 0, 'showing animates')
        const [y, o] = shown.v as [number, number]
        const height = await page.eval<number>(`${BAR}.getBoundingClientRect().height`)
        const want = bezier(100 / k.ms, k.curve)
        assert.ok(Math.abs(y / height - (1 - want)) < 0.03, `the slide follows the curve: ${y / height} against ${1 - want}`)
        strictly(y, height, 0, 'showing, 100 ms in')
        if (k.fades) assert.ok(Math.abs(o - want) < 0.03, `the fade follows the curve: ${o} against ${want}`)
        await settle(page)
        assert.equal(await page.eval(OPEN), true)
        assert.ok(Math.abs(await page.eval<number>(Y)) < 0.5, 'at rest the bar is in place')
        assert.equal(await page.eval(OPACITY), 1)
        // hiding: the same way back, then `display: none`
        const hid = await frozen(page, HIDE(k.close), `[${Y}, ${OPACITY}]`, 100)
        assert.ok(hid.n > 0, 'hiding animates')
        strictly(hid.v[0], 0, height, 'hiding, 100 ms in')
        if (k.fades) assert.ok(hid.v[1] > 0.02 && hid.v[1] < 0.98, `fading out: ${hid.v[1]}`)
        await settle(page)
        assert.equal(await page.eval(OPEN), false, 'closed again')
        // reduced motion: shown at once at the first read
        await reduce(page)
        const at = await now(page, SHOW, `[${OPEN}, ${Y}]`)
        assert.deepEqual([at[0], Math.round(at[1])], [true, 0], `reduced motion shows it in place at once: ${JSON.stringify(at)}`)
      })
    })
