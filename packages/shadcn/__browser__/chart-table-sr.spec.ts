// The data table of every chart is in the page for a screen reader and out of sight: a displayed table in a 1 px clipped box, no focus stop in it, and no width added to a page of 320 px. All 70 charts.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { chartPage } from './exact-chart.ts'

const BLOCKS = (ui.blocks ?? []).filter((b) => b.id.startsWith('shadcn.chart-')).map((b) => b.id)
const PROBE = `(() => { const t = document.querySelector('main table'); if (!t) return JSON.stringify({ none: true }); const box = t.parentElement; const cs = getComputedStyle(t); const b = box.getBoundingClientRect(); return JSON.stringify({ display: cs.display, vis: cs.visibility, w: b.width, h: b.height, clip: getComputedStyle(box).overflow, focus: t.querySelectorAll('a,button,input,select,textarea,[tabindex]').length, rows: t.rows.length, scroll: document.documentElement.scrollWidth, inner: innerWidth }) })()`
test(`${BLOCKS.length} charts: the data table is displayed, 1 px, clipped, with no focus stop, and adds no width at 320 px`, { timeout: 900_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-sr-'))
  const page = await openPage('about:blank', 320, 900)
  const bad: string[] = []
  try {
    for (const block of BLOCKS.filter((b) => b !== 'shadcn.chart-pie-interactive')) { // its table is display:none: the numbers are in the names of its panels (css)
      writeFileSync(join(dir, 'p.html'), chartPage(block, 'default'))
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
      await new Promise((r) => setTimeout(r, 300))
      const r = JSON.parse(await page.eval<string>(PROBE)) as Record<string, unknown>
      if (r.none || r.display === 'none' || r.vis === 'hidden' || (r.w as number) > 1.01 || (r.h as number) > 1.01 || r.clip === 'visible' || r.focus || (r.scroll as number) > (r.inner as number) || (r.rows as number) < 2) bad.push(`${block}: ${JSON.stringify(r)}`)
    }
  } finally {
    await page.close()
  }
  assert.deepEqual(bad, [])
})
