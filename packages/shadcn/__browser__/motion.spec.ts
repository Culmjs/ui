import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import { openPage, pauseAnimations, type Page } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { LOOK } from '../__tests__/fixture.ts'

const registry = createRegistry()
registry.use(ui)

// One block on a page of its own, in a real Chrome: core's motion runtime animates through the Web Animations API, so document.getAnimations() sees what the gate's pauseAnimations pauses.
async function withPage(block: string, look: string, settings: Record<string, string | number>, run: (page: Page) => Promise<void>, still = false) {
  const site = emptySite('Ada', LOOK)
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
  const dir = await mkdtemp(join(tmpdir(), 'culm-motion-'))
  await writeFile(join(dir, 'page.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'page.html')).href, 800, 600)
  try {
    await page.eval('document.fonts.ready.then(() => true)')
    // the runtime mounts after fonts.ready; wait for its animation
    if (still) await new Promise((r) => setTimeout(r, 500))
    else for (let i = 0; i < 100 && !(await page.eval<number>('document.getAnimations().length')); i++) await new Promise((r) => setTimeout(r, 50))
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}

const style = (page: Page, prop: string) => page.eval<string>(`getComputedStyle(document.getAnimations()[0].effect.target).${prop}`)
const at = async (page: Page, ms: number, prop: string) => (await pauseAnimations(page, ms), parseFloat(await style(page, prop)))

test('spinner turns once per second, linear, forever', { timeout: 60_000 }, async () => {
  await withPage('shadcn.spinner', 'default', {}, async (page) => {
    const [a] = await page.eval<{ tag: string; duration: number; easing: string; rotate: string[] }[]>(`document.getAnimations().map((a) => ({ tag: a.effect.target.tagName, duration: a.effect.getTiming().duration, easing: a.effect.getTiming().easing, rotate: a.effect.getKeyframes().map((k) => k.rotate) }))`)
    assert.deepEqual(a, { tag: 'svg', duration: 1000, easing: 'linear', rotate: ['0deg', '360deg'] })
    // linear: a quarter turn per quarter second
    for (const [ms, deg] of [[0, 0], [250, 90], [500, 180], [750, 270]]) assert.ok(Math.abs((await at(page, ms, 'rotate')) - deg) < 0.5, `${ms} ms`)
    // forever: left running, the turn wraps (the angle falls) more than once and the animation is still running
    await page.eval('document.getAnimations().forEach((a) => a.play())')
    let prev = -1, wraps = 0
    for (let i = 0; i < 70; i++) {
      const v = parseFloat(await style(page, 'rotate'))
      if (v < prev - 180) wraps++
      prev = v
      await new Promise((r) => setTimeout(r, 40))
    }
    assert.ok(wraps >= 2, `${wraps} wraps in 2.8 s`)
    assert.equal(await page.eval('document.getAnimations()[0].playState'), 'running')
  })
})

test('skeleton pulses opacity 1 → 0.5 → 1 over 2 s', { timeout: 60_000 }, async () => {
  await withPage('shadcn.skeleton', 'line', {}, async (page) => {
    const [a] = await page.eval<{ n: number; duration: number; opacity: string[] }[]>(`[{ n: document.getAnimations().length, duration: document.getAnimations()[0].effect.getTiming().duration, opacity: document.getAnimations()[0].effect.getKeyframes().map((k) => k.opacity) }]`)
    // the two 1,000 ms steps are one 2,000 ms animation: 1, 0.5, (the turn at 0.5), 1
    assert.deepEqual([a.n, a.duration, a.opacity], [1, 2000, ['1', '0.5', '0.5', '1']])
    for (const [ms, o] of [[0, 1], [500, 0.75], [1000, 0.5], [1500, 0.75], [1999, 1]]) assert.ok(Math.abs((await at(page, ms, 'opacity')) - o) < 0.01, `${ms} ms`)
    // forever: left running past one cycle, the clock has gone round (the animation's time is under the page's)
    await page.eval('document.getAnimations().forEach((a) => a.play())')
    await new Promise((r) => setTimeout(r, 2600))
    const x = await page.eval<{ t: number; now: number; state: string }>(`({ t: document.getAnimations()[0].currentTime, now: performance.now(), state: document.getAnimations()[0].playState })`)
    assert.equal(x.state, 'running')
    assert.ok(x.t < 2000 && x.now > 2600, JSON.stringify(x))
  })
})

test('attachment uploading icon spins', { timeout: 60_000 }, async () => {
  await withPage('shadcn.attachment', 'default', { state: 'uploading' }, async (page) => {
    const info = await page.eval<{ n: number; tag: string; w: number; h: number; id: string }>(`(() => { const a = document.getAnimations(); const t = a[0].effect.target; const c = getComputedStyle(t); return { n: a.length, tag: t.tagName, w: parseFloat(c.width), h: parseFloat(c.height), id: t.id } })()`)
    assert.deepEqual([info.n, info.tag, info.w, info.h], [1, 'svg', 16, 16], JSON.stringify(info))
    for (const [ms, deg] of [[0, 0], [250, 90], [500, 180]]) assert.ok(Math.abs((await at(page, ms, 'rotate')) - deg) < 0.5, `${ms} ms`)
  })
  // every other state draws no animation at all
  await withPage('shadcn.attachment', 'default', { state: 'done' }, async (page) => {
    assert.equal(await page.eval('document.getAnimations().length'), 0)
  }, true)
})

// Review Focus 3: core's surface profile refuses any node with a motion (validate/surface.ts:280): the spinner and the skeleton are site only, with the rule surface.motion, whatever kinds and blocks the profile lists
test('spinner/skeleton in a surface: refused with surface.motion, exactly as core\'s profile says', () => {
  for (const [block, kind] of [['shadcn.spinner', 'shape'], ['shadcn.skeleton', 'box']] as const) {
    const made = createSurface({ registry, profile: { kinds: ['column', kind], blocks: [block], layout: 'desktop', elements: 40, depth: 8 }, look: LOOK })
    assert.ok(made.ok)
    const r = made.surface.apply([{ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block, look: block === 'shadcn.spinner' ? 'default' : 'line', id: 'x1' } as never])
    assert.ok(!r.ok && r.problems.length > 0 && r.problems.every((p) => p.rule === 'surface.motion'), `${block} ${JSON.stringify(r)}`)
  }
})

// shadcn's docs demo: the bar is at 13, and 500 ms later at 66, with transition-all (150 ms) on the indicator. What is visible is the fill's box against the track's, as a share of the fill's own width.
const SHARE = `(() => { const f = document.querySelector('main > div > div > div'), t = f.parentElement, a = f.getBoundingClientRect(), b = t.getBoundingClientRect(); return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) / f.offsetWidth })()`
const share = (page: Page) => page.eval<number>(SHARE)
const close = (got: number, want: number, ms: string) => assert.ok(Math.abs(got - want) < 0.01, `${ms}: ${got} for ${want}`)

test('progress default: 13/66 of the fill shows for 500 ms, then it slides to all of it in 150 ms; whatever the value', { timeout: 60_000 }, async () => {
  for (const value of [33, 66, 100]) {
    await withPage('shadcn.progress', 'default', { value }, async (page) => {
      const timing = await page.eval<{ delay: number; duration: number; fill: string }>(`(() => { const t = document.getAnimations()[0].effect.getTiming(); return { delay: t.delay, duration: t.duration, fill: t.fill } })()`)
      assert.deepEqual(timing, { delay: 500, duration: 150, fill: 'both' }, String(value))
      // just after load, in real time: the animation's own clock says which part of the story this read is
      const first = await page.eval<{ t: number }>(`({ t: document.getAnimations()[0].currentTime })`)
      const s = await share(page)
      const after = await page.eval<number>('document.getAnimations()[0].currentTime')
      if (after < 500) close(s, 13 / 66, `first read at ${first.t} ms`)
      // by 1 s all of it shows (the animation ends 650 ms after it starts)
      let end = s
      for (let i = 0; i < 100 && end < 0.999; i++) (await new Promise((r) => setTimeout(r, 50)), (end = await share(page)))
      close(end, 1, 'by the end')
      // seeked: the first frame is the wait (no flash of the full bar), the slide is monotone, the end is the whole fill
      const at = async (ms: number) => (await pauseAnimations(page, ms), share(page))
      const seen = [await at(0), await at(499), await at(550), await at(575), await at(600), await at(650)]
      close(seen[0], 13 / 66, '0 ms'); close(seen[1], 13 / 66, '499 ms'); close(seen[5], 1, '650 ms')
      assert.ok(seen[2] > seen[1] && seen[3] > seen[2] && seen[4] > seen[3] && seen[5] > seen[4], seen.join(' '))
    })
  }
})

test('progress still does not move: no animation, the whole fill from the first frame', { timeout: 60_000 }, async () => {
  await withPage('shadcn.progress', 'still', { value: 66 }, async (page) => {
    assert.equal(await page.eval('document.getAnimations().length'), 0)
    close(await share(page), 1, 'at once')
    await new Promise((r) => setTimeout(r, 800))
    close(await share(page), 1, 'after 800 ms')
  }, true)
})

// core writes the keyframes and the animation inside prefers-reduced-motion: no-preference (compile/motion.ts:549): a visitor who asks for less motion sees the whole bar at once, not a bar stuck at a fifth
test('progress default under prefers-reduced-motion: reduce has no animation and shows the whole fill', { timeout: 60_000 }, async () => {
  const site = emptySite('Ada', LOOK)
  const r = insertBlock(registry, 'shadcn.progress', 'default', 'b1')
  assert.ok(r.ok)
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok)
  const dir = await mkdtemp(join(tmpdir(), 'culm-motion-'))
  await writeFile(join(dir, 'page.html'), compiled.html)
  const page = await openPage('about:blank', 800, 600)
  try {
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'page.html')).href })
    for (let i = 0; i < 100 && !(await page.eval<boolean>(`document.readyState === 'complete' && !!document.querySelector('main')`)); i++) await new Promise((r) => setTimeout(r, 50))
    await page.eval('document.fonts.ready.then(() => true)')
    await new Promise((r) => setTimeout(r, 300))
    assert.equal(await page.eval('document.getAnimations().length'), 0)
    close(await share(page), 1, 'reduced motion')
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
})
