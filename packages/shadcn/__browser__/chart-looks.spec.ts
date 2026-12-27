// The charts follow the Look (round 4): every series is the palette's chart-1..5, so a chart is the Look's own colours, light and dark. Three Looks (neutral: the site's blue ramp, the owner's choice where the registry gives greys, asserted by value; blue: the same ramp, the registry's own; orange: a colour theme whose dark chart-1 differs), both schemes: the colours the svg paints with are the Look's chart-N, read from the DOM.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { VALUES } from '../src/palette.ts'

const registry = createRegistry()
registry.use(ui)
const rgb = (hex: string) => { const n = parseInt(hex.slice(1, 7), 16); return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})` }
// neutral's ramp is written out: VALUES alone would follow the table back to greys
const NEUTRAL = ['#8ec5ff', '#2b7fff', '#155dfc', '#1447e6', '#193cb8']
const CASES: [string, number[]][] = [['shadcn.chart-pie-donut-text', [1, 2, 3, 4, 5]], ['shadcn.chart-area-default', [1]], ['shadcn.chart-bar-multiple', [1, 2]], ['shadcn.chart-line-label-custom', [2]], ['shadcn.chart-radar-lines-only', [1, 2]], ['shadcn.chart-radar-grid-circle-fill', [1]], ['shadcn.chart-radial-stacked', [1, 2]], ['shadcn.chart-radial-text', [2]]]

test('three Looks, light and dark: the series are the Look\'s chart-1..5', { timeout: 300_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-looks-'))
  const page = await openPage('about:blank', 900, 900)
  const wrong: string[] = []
  try {
    for (const lookName of ['neutral', 'blue', 'orange'] as const) {
      const look = ui.looks!.find((l) => l.id === `shadcn-${lookName}`)!
      for (const scheme of ['light', 'dark'] as const) {
        await page.setScheme(scheme)
        for (const [block, wanted] of CASES) {
          const site = emptySite('Ada', look)
          const r = insertBlock(registry, block, 'default', 'c1')
          assert.ok(r.ok)
          site.pages[0].root.children = [r.root]
          const compiled = compilePage(site, 'home', { registry })
          assert.ok(compiled.ok)
          writeFileSync(join(dir, 'p.html'), compiled.html)
          await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
          await new Promise((res) => setTimeout(res, 1900))
          const painted = new Set(JSON.parse(await page.eval<string>(`JSON.stringify([...document.querySelectorAll('main svg path, main svg circle')].flatMap((e) => { const cs = getComputedStyle(e); return [cs.fill, cs.stroke] }))`)) as string[])
          for (const i of wanted) {
            const want = rgb(lookName === 'neutral' ? NEUTRAL[i - 1] : (VALUES[lookName] as Record<string, readonly [string, string]>)[`chart-${i}`][scheme === 'light' ? 0 : 1])
            if (!painted.has(want)) wrong.push(`${lookName} ${scheme} ${block}: chart-${i} ${want} is not painted`)
          }
        }
      }
    }
  } finally {
    await page.close()
  }
  assert.deepEqual(wrong, [])
})
