// The charts draw themselves in as recharts does on load, with no script and no cover (round 3): duration, the CSS `ease` curve and part-way values, asserted in Chromium (and in WebKit: webkit-chart-motion.mts). recharts, read live: area, line, pie, radar, radial 1.5 s; bar 0.4 s; all `ease`.
//  area, line: a clip moves in from the left while its content moves out of it (the chart stands still, nothing covers it, the grid is untouched).
//  bar: the bars rise from the plot's height under the axis, in the plot's clip.
//  pie, radial: each sector is a wedge from east to its end that turns into view in a half-disc clip (a second piece over half a turn), painted last to first; the exact ring fades in at 1.5 s as the wedges go out.
//  radar: the polygon scales in from the centre.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { chartPage } from './exact-chart.ts'
import { ease } from '../src/blocks/chart-motion.ts'
import { pieSpans, radialBars } from '../src/blocks/chart-geometry.ts'
import { ROWS } from '../src/blocks/chart-rows.ts'

type Sample = { tag: string; translate: string; rotate: string; scale: string; opacity: string; bg: string; id: number }
/** Load the page at 1280 px, pause every animation at `t` ms and read each animated element once, in document order. */
async function at(name: string, t: number): Promise<{ html: string; els: Sample[] }> {
  const dir = mkdtempSync(join(tmpdir(), 'chart-motion-'))
  const html = chartPage(`shadcn.${name}`, 'default')
  writeFileSync(join(dir, 'p.html'), html)
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 600))
    const els = await page.eval<Sample[]>(`(() => { const an = document.getAnimations(); an.forEach((a) => { a.pause(); a.currentTime = ${t} }); const seen = []; for (const a of an) { const e = a.effect.target; if (!seen.includes(e)) seen.push(e) } return seen.map((e, id) => { const cs = getComputedStyle(e); return { tag: e.tagName.toLowerCase(), translate: cs.translate, rotate: cs.rotate, scale: cs.scale, opacity: cs.opacity, bg: cs.backgroundColor, id } }) })()`)
    return { html, els }
  } finally {
    await page.close()
  }
}
const num = (s: string, k = 0) => (s === 'none' ? 0 : parseFloat(s.split(' ')[k]))
const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`)
const T = [300, 750, 1200]

test('area and line: the clip moves in, its content moves out (percent), on CSS ease, 1.5 s, nothing covers the chart', { timeout: 180_000 }, async () => {
  for (const name of ['chart-area-default', 'chart-line-dots', 'chart-area-stacked', 'chart-line-multiple', 'chart-area-step', 'chart-area-axes', 'chart-line-dots-colors', 'chart-area-icons', 'chart-line-dots-custom']) {
    for (const t of T) {
      const { html, els } = await at(name, t)
      assert.ok(!html.includes('data-culm-motion'), 'no motion script')
      const [outer, inner] = els
      const p = ease(t / 1500)
      near(num(outer.translate), -100 * (1 - p), 2.5, `${name} ${t} ms clip`)
      near(num(inner.translate), 100 * (1 - p), 2.5, `${name} ${t} ms content`)
      for (const e of els) assert.equal(e.bg, 'rgba(0, 0, 0, 0)', 'an animated box has no background: no cover colour can show')
    }
  }
})

test('bar and tooltip: the bars rise from the plot height under the axis in 0.4 s, on CSS ease', { timeout: 180_000 }, async () => {
  for (const [name, h] of [['chart-bar-multiple', 184], ['chart-tooltip-default', 184], ['chart-bar-stacked', 183], ['chart-bar-active', 184], ['chart-tooltip-icons', 184], ['chart-tooltip-formatter', 184], ['chart-tooltip-advanced', 184]] as const) {
    for (const t of [100, 200, 300]) {
      const { els } = await at(name, t)
      near(num(els[0].translate, 1), h * (1 - ease(t / 400)), 13, `${name} ${t} ms`) // a plan of linear and ease-out steps: up to 2% of the 184 px, and the rounding of the start
    }
  }
})

test('radar: the polygon scales in from the centre, 1.5 s, on CSS ease', { timeout: 180_000 }, async () => {
  for (const t of T) near(num((await at('chart-radar-default', t)).els[0].scale), ease(t / 1500), 0.07, `scale at ${t} ms`)
})

for (const [name, kind] of [['chart-pie-donut-text', 'pie'], ['chart-radial-simple', 'radial'], ['chart-pie-legend', 'pie'], ['chart-pie-label', 'pie'], ['chart-pie-donut-active', 'pie']] as const) {
  test(`${name}: each sector is its own wedge, grown on CSS ease, 1.5 s; no script, no cover`, { timeout: 180_000 }, async () => {
    // the wedge pieces, in document order: last sector first; an upper piece, then a lower one for a sector over half a turn
    const values = ROWS.find((r) => r.name === name)!.data.split('\n').map((l) => Number(l.split(',')[1]))
    const ends = kind === 'pie' ? pieSpans(values).map((s) => s.e) : radialBars(values).map((b) => b.e)
    const order = (kind === 'pie' ? [...ends.keys()].reverse() : [...ends.keys()]).flatMap((k) => (ends[k] > 180 ? [[k, 'u'], [k, 'l']] : [[k, 'u']])) as [number, string][]
    for (const t of T) {
      const { html, els } = await at(name, t)
      assert.ok(!html.includes('data-culm-motion'), 'no motion script')
      const fades = els.filter((e) => e.rotate === 'none' || e.rotate === '0deg' ? e.opacity !== undefined && e.tag !== 'div' : false)
      void fades
      const pieces = els.filter((e) => e.tag === 'div' && e.rotate !== 'none').slice(0, order.length)
      assert.equal(pieces.length, order.length, `${order.length} wedge pieces`)
      const p = ease(t / 1500)
      order.forEach(([k, which], i) => {
        const th = p * ends[k]
        const want = which === 'u' ? 180 - Math.min(th, 180) : 360 - Math.max(th, 180)
        near(((parseFloat(pieces[i].rotate) % 360) + 360) % 360, ((want % 360) + 360) % 360, 18, // a plan of 2 steps (6.1% of the travel: up to 11 degrees), the timing of a sample, and short linear ones after the half turn
           `${name} sector ${k} ${which} piece at ${t} ms`)
      })
      for (const e of els) assert.equal(e.bg, 'rgba(0, 0, 0, 0)', 'no animated box has a background')
    }
  })
}

test('pie: the exact ring fades in as the wedges fade out, at 1.5 s', { timeout: 120_000 }, async () => {
  const layers = async (t: number) => { const { els } = await at('chart-pie-donut-text', t); return [els.find((e) => e.tag === 'svg')!.opacity, els.find((e) => e.tag === 'div' && e.rotate === 'none')!.opacity] }
  assert.deepEqual(await layers(1400), ['0', '1'], 'ring hidden, wedges shown')
  assert.deepEqual(await layers(1650), ['1', '0'], 'ring shown, wedges gone')
})
