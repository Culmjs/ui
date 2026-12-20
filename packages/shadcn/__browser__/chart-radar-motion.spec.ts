// The radar charts move as recharts' do (read live): the polygon grows from the centre in 1.5 s of CSS `ease`, and its dots go out with its vertices (in the same shape, so their radius grows with it: gap chart-stroke-stretch). Asserted part-way (300, 750, 1200 ms) from the DOM in Chromium: the polygon's scale against the curve, and that the polygon is the only thing that moves; the end is the finished chart; nothing animated has a background (no cover), no motion script, and the whole motion is 1.5 s.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { chartPage } from './exact-chart.ts'
import { ease } from '../src/blocks/chart-motion.ts'
import { RADAR_ROWS } from '../src/blocks/chart-radar-rows.ts'

type Read = { html: string; scale: number[]; bg: string[]; ms: number[] }
async function read(name: string, t: number | 'end', width = 1280): Promise<Read> {
  const dir = mkdtempSync(join(tmpdir(), 'radar-motion-'))
  const html = chartPage(`shadcn.${name}`, 'default')
  writeFileSync(join(dir, 'p.html'), html)
  const page = await openPage('about:blank', width, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 600))
    const out = await page.eval<Omit<Read, 'html'>>(`(() => {
      const an = document.getAnimations()
      const end = new Map(); for (const a of an) { const x = a.effect.getComputedTiming(), e = a.effect.target; end.set(e, Math.max(end.get(e) ?? 0, x.delay + x.activeDuration)) }
      const ms = [...end.values()]
      an.forEach((a) => { a.pause(); a.currentTime = ${t === 'end' ? 5000 : t} })
      const seen = []; for (const a of an) { const e = a.effect.target; if (!seen.includes(e)) seen.push(e) }
      return { scale: seen.map((e) => parseFloat(getComputedStyle(e).scale) || 1), bg: seen.map((e) => getComputedStyle(e).backgroundColor), ms }
    })()`)
    return { html, ...out }
  } finally {
    await page.close()
  }
}

for (const row of RADAR_ROWS) {
  test(`${row.name}: the polygon${row.opts?.radar?.dots ? ' and its dots' : ''} scale in from the centre, on CSS ease, 1.5 s`, { timeout: 180_000 }, async () => {
    for (const t of [300, 750, 1200, 'end'] as const) {
      const r = await read(row.name, t)
      assert.ok(!r.html.includes('data-culm-motion'), 'no motion script')
      const q = t === 'end' ? 1 : ease(t / 1500)
      assert.ok(r.bg.every((b) => b === 'rgba(0, 0, 0, 0)'), 'an animated box has no background: no cover colour can show')
      assert.ok(r.ms.every((m) => Math.abs(m - 1500) < 2), `every element's motion ends at 1.5 s: ${r.ms}`)
      assert.ok(Math.abs(r.scale[0] - q) <= 0.07, `${row.name} ${t}: polygon scale ${r.scale[0]} vs ${q}`) // a plan of two steps: up to 6.1% off ease
      assert.equal(r.scale.length, 1, 'the polygon (with its dots) is the only animated element')
    }
  })
}

test.todo('gap chart-stroke-stretch (radar): a dot is 4 px of radius and a 2 px stroke (lines-only) is 2 px all the way out in recharts; here both are marks of the polygon shape, so they grow with its scale (a dot from 0 to 4 px, a stroke from 0 to 2 px). Needs core\'s non-scaling stroke; a motion of its own for each dot is 1.8 KB of css a radar (core writes a rule and keyframes for each motion: the `equal keyframes as one` ask)')
