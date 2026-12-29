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

// The browser side of motion for attachment and bubble in Nova and Rhea (style-opening.spec.ts holds the accordion's and the text controls'). Their motion is New York's, so the numbers asserted are shadcn's:
// the uploading spinner turns (`animate-spin`: 1 s, linear, endless), the uploading title shimmers (the `shimmer` utility: 2 s, linear, endless), and a fill or a border colour eases over `transition-colors`
// (150 ms, cubic-bezier(0.4, 0, 0.2, 1)). A part-way value is read at a fixed time: every animation is paused at it, never a frame caught.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const SMOOTH = 'cubic-bezier(0.4, 0, 0.2, 1)'

async function withPage(style: StyleName, block: string, look: string, set: Record<string, string>, run: (page: Page) => Promise<void>) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.centreMaxWidth = true
  const r = insertBlock(registry, block, look, 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of Object.entries(set)) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : `${k}=${v} ${JSON.stringify(s.problems)}`)
    root = s.root
  }
  site.pages[0].root.children = [root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-style-opening-chat-'))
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
type Timing = { name: string; target: string; duration: number; easing: string; iterations: number | null }
const TIMINGS = `[...document.getAnimations()].map((a) => { const t = a.effect.getTiming(); return { name: a.animationName ?? a.transitionProperty, target: a.effect.target.tagName.toLowerCase() + ':' + (a.effect.target.getAttribute('data-s-id') ?? a.effect.target.className), duration: Number(t.duration), easing: t.easing, iterations: t.iterations } })`
// Infinity is null once the page sends it back
const ENDLESS = (n: number | null) => n === null || n === Infinity
const timings = (page: Page) => page.eval<Timing[]>(TIMINGS)

for (const style of ['nova', 'rhea'] as const) {
  test(`${style} attachment uploading: the spinner turns (1 s, linear, endless), a quarter turn at 250 ms, and the title shimmers (2 s, linear, endless)`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.attachment', 'default', { state: 'uploading' }, async (page) => {
      for (let i = 0; i < 100 && !(await page.eval<number>('document.getAnimations().length')); i++) await wait(50)
      const all = await timings(page)
      const spin = all.filter((a) => a.duration === 1000)
      const shimmer = all.filter((a) => a.duration === 2000)
      assert.ok(spin.length >= 1 && spin.every((a) => a.easing === 'linear' && ENDLESS(a.iterations)), `the spinner: ${JSON.stringify(all)}`)
      assert.ok(shimmer.length >= 1 && shimmer.every((a) => a.easing === 'linear' && ENDLESS(a.iterations)), `the title: ${JSON.stringify(all)}`)
      // a quarter turn at 250 ms: `rotate: 90deg`
      const quarter = await page.eval<number>(`(() => { const a = document.getAnimations().find((x) => Number(x.effect.getTiming().duration) === 1000); a.pause(); a.currentTime = 250; return parseFloat(getComputedStyle(a.effect.target).rotate) })()`)
      assert.ok(Math.abs(quarter - 90) < 1, `the spinner at 250 ms is at ${quarter} degrees`)
    })
  })

  // `transition-colors` on the card: hover over a card with a trigger fills it (has-[>a,>button]:hover:bg-muted/50), 150 ms smooth. The mouse is a real pointer; the page's clock crawls.
  test(`${style} attachment with a trigger: the hover fill eases over 150 ms and is part-way at 75 ms`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.attachment', 'default', { trigger: 'show', state: 'done' }, async (page) => {
      const BG = `getComputedStyle(document.querySelector('main > div > * > *')).backgroundColor` // the card, in the block's own column
      const rest = await page.eval<string>(BG)
      const rect = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('main > div > * > *').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 4 } })()`)
      await page.send('Animation.enable')
      await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
      try {
        await page.hover(rect.x, rect.y)
        for (let i = 0; i < 100 && !(await page.eval<number>(`document.getAnimations().filter((a) => a.transitionProperty === 'background-color').length`)); i++) await wait(25)
        const t = (await timings(page)).filter((a) => a.name === 'background-color')
        assert.ok(t.length > 0 && t.every((a) => a.duration === 150 && a.easing === SMOOTH), `the card's fill: ${JSON.stringify(t)}`)
        const mid = await page.eval<string>(`(() => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = 75 } return ${BG} })()`)
        assert.notEqual(mid, rest, 'part-way, the fill has left its rest value')
        await page.eval(`(() => { for (const a of document.getAnimations()) a.finish(); return true })()`)
        assert.notEqual(mid, await page.eval<string>(BG), 'and is not yet the end value')
      } finally {
        await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
      }
    })
  })

  // a bubble link: transition-colors, so the border (the focus ring's border-ring) is part-way 75 ms in while the ring (a box-shadow) is whole at once
  test(`${style} bubble link: focusing eases the border colour over 150 ms (part-way at 75 ms)`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.bubble', 'link', {}, async (page) => {
      const LINK = `document.querySelector('a')`
      const BORDER = `getComputedStyle(${LINK}).borderTopColor`
      const rest = await page.eval<string>(BORDER)
      await page.send('Animation.enable')
      await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
      try {
        await page.eval(`(() => { ${LINK}.focus(); return true })()`)
        for (let i = 0; i < 100 && !(await page.eval<number>('document.getAnimations().length')); i++) await wait(25)
        const t = (await timings(page)).filter((a) => a.name === 'border-top-color')
        assert.ok(t.length > 0 && t.every((a) => a.duration === 150 && a.easing === SMOOTH), `the border: ${JSON.stringify(await timings(page))}`)
        const mid = await page.eval<string>(`(() => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = 75 } return ${BORDER} })()`)
        await page.eval(`(() => { for (const a of document.getAnimations()) a.finish(); return true })()`)
        const end = await page.eval<string>(BORDER)
        assert.notEqual(end, rest, 'the border colour changes on focus')
        assert.ok(mid !== rest && mid !== end, `75 ms in the border is ${mid}, rest ${rest}, end ${end}`)
      } finally {
        await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
      }
    })
  })
}
