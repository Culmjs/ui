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

// The browser side of the table's motion in every style (style-opening.spec.ts has the accordion and the text controls): the row's `transition-colors` is 150 ms on Tailwind's default curve, and the hover fill is
// part-way 75 ms in, read at a fixed time (every animation paused at 75 ms with the page's clock crawling), never by catching a frame. Nova and Rhea draw the same row transition as New York.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const ROW = `document.querySelector('tr:nth-child(2)')`
const FILL = `getComputedStyle(${ROW}).backgroundColor`

async function withTable(style: StyleName, run: (page: Page) => Promise<void>) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  const r = insertBlock(registry, 'shadcn.table', 'simple', 'tb1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-style-opening-table-'))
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

for (const style of STYLES)
  test(`${style} table: the row's fill fades in 150 ms on Tailwind's curve; part-way 75 ms into the hover`, { timeout: 120_000 }, async () => {
    await withTable(style, async (page) => {
      const rest = await page.eval<string>(FILL)
      // the declared transition: colour properties, 150 ms, cubic-bezier(0.4, 0, 0.2, 1)
      const t = await page.eval<{ property: string; duration: string; timing: string }>(`(() => { const c = getComputedStyle(${ROW}); return { property: c.transitionProperty, duration: c.transitionDuration, timing: c.transitionTimingFunction } })()`)
      assert.ok(t.property.split(', ').some((p) => p === 'all' || p === 'background-color'), JSON.stringify(t))
      assert.equal(t.duration.split(', ')[0], '0.15s', JSON.stringify(t))
      assert.ok(t.timing.startsWith('cubic-bezier(0.4, 0, 0.2, 1)'), JSON.stringify(t)) // one list entry per property, each holding commas of its own
      // hover the row with the clock crawling, then read the fill at 75 ms
      const rect = await page.eval<{ x: number; y: number }>(`(() => { const r = ${ROW}.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
      await page.send('Animation.enable')
      await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
      let mid: { n: number; fill: string; duration: number; easing: string }
      try {
        await page.hover(rect.x, rect.y)
        for (let i = 0; i < 200 && !(await page.eval<boolean>('document.getAnimations().length > 0')); i++) await wait(25)
        mid = await page.eval(`(() => { const all = document.getAnimations(); for (const a of all) { a.pause(); a.currentTime = 75 } const tm = all[0]?.effect.getTiming(); return { n: all.length, fill: ${FILL}, duration: tm?.duration, easing: tm?.easing } })()`)
      } finally {
        await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
      }
      assert.ok(mid.n > 0, 'the hover starts a transition')
      assert.equal(mid.duration, 150)
      assert.equal(mid.easing, 'cubic-bezier(0.4, 0, 0.2, 1)')
      await page.eval(`(() => { for (const a of document.getAnimations()) a.play(); return true })()`)
      for (let i = 0; i < 200 && (await page.eval<number>('document.getAnimations().length')) > 0; i++) await wait(25)
      const end = await page.eval<string>(FILL)
      assert.notEqual(end, rest, 'the hover fill is not the rest fill')
      assert.notEqual(mid.fill, rest, `75 ms in the fill has left the rest colour (${mid.fill})`)
      assert.notEqual(mid.fill, end, `75 ms in the fill has not reached the end colour (${mid.fill})`)
    })
  })
