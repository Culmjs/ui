import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, pauseAnimations, type Page } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { LOOK } from '../__tests__/fixture.ts'

const registry = createRegistry()
registry.use(ui)

// One block on a page of its own, in a real Chrome.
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

// The spinner, the skeleton and the uploading attachment loop with core's CSS `animate` (not a motion): their browser tests are in loops.spec.ts.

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
