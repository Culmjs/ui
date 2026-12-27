// Reduced motion: with `prefers-reduced-motion: reduce` the charts must show their finished state at once (no wipe, rise or sweep running), light or dark.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { chartPage } from './exact-chart.ts'

test('control: without it, the area chart is still wiping at 300 ms', { timeout: 120_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-rm-'))
  writeFileSync(join(dir, 'p.html'), chartPage('shadcn.chart-area-default', 'default'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 300))
    assert.ok((await page.eval<number>(`document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getComputedTiming().progress < 1).length`)) > 0)
  } finally {
    await page.close()
  }
})

for (const [block, look] of [['shadcn.chart-area-default', 'default'], ['shadcn.chart-bar-multiple', 'default'], ['shadcn.chart-pie-donut-text', 'default'], ['shadcn.chart-radial-simple', 'default'], ['shadcn.chart-radar-dots', 'default'], ['shadcn.chart-radar-lines-only', 'default'], ['shadcn.chart-radial-label', 'default'], ['shadcn.chart-radial-stacked', 'default']] as const) {
  test(`${block}: reduced motion shows the finished chart at once`, { timeout: 120_000 }, async () => {
    const dir = mkdtempSync(join(tmpdir(), 'chart-rm-'))
    writeFileSync(join(dir, 'p.html'), chartPage(block, look))
    const page = await openPage('about:blank', 1280, 900)
    try {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
      await new Promise((r) => setTimeout(r, 300)) // well inside the 400 ms to 1.5 s a motion would take
      const r = await page.eval<{ running: number; moving: string[] }>(`(() => { const an = document.getAnimations(); const run = an.filter((a) => a.playState === 'running' && a.effect.getComputedTiming().progress < 1); return { running: run.length, moving: run.map((a) => a.effect.target.tagName + ' ' + Math.round(a.effect.getComputedTiming().progress * 100) + '%') } })()`)
      assert.equal(r.running, 0, `still moving: ${r.moving.join(', ')}`)
    } finally {
      await page.close()
    }
  })
}
