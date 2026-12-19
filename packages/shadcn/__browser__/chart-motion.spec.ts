// The charts draw themselves in, as recharts does on load: duration, curve and a part-way value, asserted (STYLES.md step 11).
// recharts: Area and Line 1.5 s (a clip rect growing / a stroke-dash draw), Bar about 0.4 s, Pie and RadialBar 1.5 s, all CSS `ease`, read live (task-w3-charts-pilot.md). Core's `ease-out` is cubic-bezier(.333, .667, .667, 1): a different curve (up to 0.098 of the travel away), so the part-way values below are core's.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { chartPage } from './exact-chart.ts'

const bez = (x1: number, y1: number, x2: number, y2: number) => (t: number) => {
  let lo = 0
  let hi = 1
  let u = t
  for (let i = 0; i < 60; i++) {
    const x = 3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u * u * x2 + u ** 3
    if (x < t) lo = u
    else hi = u
    u = (lo + hi) / 2
  }
  return 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u * u * y2 + u ** 3
}
const ease = bez(1 / 3, 2 / 3, 2 / 3, 1)
const EASE = 'cubic-bezier(0.33333333, 0.66666667, 0.66666667, 1)'

type Anim = { tag: string; ms: number; delay: number; easing: string; value: number }
/** Load the page at 1280 px, pause every animation at `at` ms and read each one's own value: a transform's translate x, rotation in degrees, or the stroke-dashoffset share. */
async function sample(block: string, lookId: string, at: number): Promise<Anim[]> {
  const dir = mkdtempSync(join(tmpdir(), 'chart-motion-'))
  writeFileSync(join(dir, 'p.html'), chartPage(block, lookId))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 700))
    return await page.eval<Anim[]>(`(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.isConnected && a.effect.target.getBoundingClientRect().width > 0 || a.effect.target.tagName === 'path').map((a) => {
      a.pause(); a.currentTime = ${at}
      const t = a.effect.target, cs = getComputedStyle(t), tim = a.effect.getTiming()
      const m = new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform)
      const tr = cs.translate === 'none' ? [0, 0] : cs.translate.split(' ').map(parseFloat)
      const rot = cs.rotate === 'none' ? 0 : parseFloat(cs.rotate)
      const kf = a.effect.getKeyframes()
      const draw = kf.some((k) => k.strokeDashoffset !== undefined)
      const off = draw ? parseFloat(cs.strokeDashoffset) / (parseFloat(cs.strokeDasharray) || 1) : 0
      return { tag: t.tagName.toLowerCase(), ms: tim.duration, delay: tim.delay, easing: kf.map((k) => k.easing).join('|'), value: draw ? off : (Math.atan2(m.b, m.a) * 180) / Math.PI + rot + (tr[0] || m.m41) * 0 + (m.m41 || tr[0] || 0) * 1000 * 0 }
    }))()`)
  } finally {
    await page.close()
  }
}

test('chart-area: a card-coloured cover wipes off to the right in 1.5 s (tier 1, a CSS animation, no script)', { timeout: 120_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-motion-'))
  const html = chartPage('shadcn.chart-area', 'default')
  assert.ok(!/<script[^>]*>[^<]*culm-motion/.test(html) && !html.includes('data-culm-motion'), 'the wipe needs no motion script')
  writeFileSync(join(dir, 'p.html'), html)
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 600))
    const r = await page.eval<{ ms: number; easing: string; fill: string; x0: number; x750: number; x1500: number; w: number }>(`(() => {
      const a = document.getAnimations().find((a) => a.effect.target.getBoundingClientRect().width > 300 && getComputedStyle(a.effect.target).position === 'absolute')
      const t = a.effect.target, tim = a.effect.getTiming(); a.pause()
      const at = (ms) => { a.currentTime = ms; const v = getComputedStyle(t).translate; return v === 'none' ? 0 : parseFloat(v.split(' ')[0]) }
      return { ms: tim.duration, easing: a.effect.getKeyframes()[0].easing, fill: tim.fill, x0: at(0), x750: at(750), x1500: at(1500), w: t.getBoundingClientRect().width }
    })()`)
    assert.equal(r.ms, 1500)
    assert.equal(r.easing, EASE)
    assert.equal(r.fill, 'both')
    assert.ok(Math.abs(r.x0) < 0.5, `starts over the plot: ${r.x0}`)
    // core animates the `translate` property in percent of the cover's own width
    assert.ok(Math.abs(r.x750 - ease(0.5) * 100) < 0.5, `half-way (750 ms) it has moved ${(ease(0.5) * 100).toFixed(2)}% of its ${r.w} px: ${r.x750}`)
    assert.ok(Math.abs(r.x1500 - 100) < 0.5, `ends clear of the plot: ${r.x1500}%`)
  } finally {
    await page.close()
  }
})

test('chart-bar: the bars rise from under the axis in 0.4 s, inside a clip', { timeout: 120_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-motion-'))
  writeFileSync(join(dir, 'p.html'), chartPage('shadcn.chart-bar', 'multiple'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 600))
    const r = await page.eval<{ ms: number; easing: string; y0: number; y200: number; y400: number; clip: string }>(`(() => {
      const a = document.getAnimations().find((a) => a.effect.target.tagName.toLowerCase() === 'svg' && a.effect.target.getBoundingClientRect().width > 300)
      const t = a.effect.target; a.pause()
      const at = (ms) => { a.currentTime = ms; const v = getComputedStyle(t).translate; return v === 'none' ? 0 : parseFloat(v.split(' ')[1]) }
      return { ms: a.effect.getTiming().duration, easing: a.effect.getKeyframes()[0].easing, y0: at(0), y200: at(200), y400: at(400), clip: getComputedStyle(t.parentElement).overflow }
    })()`)
    assert.equal(r.ms, 400)
    assert.equal(r.easing, EASE)
    assert.equal(r.clip, 'clip')
    const from = r.y0
    assert.ok(from > 150, `starts a plot-height (189) below: ${from}`)
    assert.ok(Math.abs(r.y200 - from * (1 - ease(0.5))) < 1.5, `half-way (200 ms) it is ${(1 - ease(0.5)).toFixed(4)} of the way up still: ${r.y200}`)
    assert.ok(Math.abs(r.y400) < 0.5, `ends in place: ${r.y400}`)
  } finally {
    await page.close()
  }
})

for (const [block, look] of [['shadcn.chart-pie', 'donut-text'], ['shadcn.chart-radial', 'simple']] as const) {
  test(`${block}: the ring is wiped in counter-clockwise from east by two half-disc covers, 1.5 s, no script`, { timeout: 120_000 }, async () => {
    assert.ok(!chartPage(block, look).includes('data-culm-motion'), 'the wipe needs no motion script')
    const a = await sample(block, look, 375)
    const turns = a.filter((x) => x.tag === 'div')
    assert.equal(turns.length, 2, 'the upper cover and the lower cover')
    assert.deepEqual(turns.map((x) => [x.ms, x.delay, x.easing]), [[750, 0, 'linear|linear'], [750, 750, 'linear|linear']])
    // 375 ms is half-way through the first turn (linear): the upper cover has turned 90 degrees, the lower has not started
    assert.ok(Math.abs(Math.abs(turns[0].value) - 90) < 0.6, `upper cover at ${turns[0].value} deg`)
    assert.ok(Math.abs(turns[1].value) < 0.5, `lower cover at ${turns[1].value} deg`)
    const end = await sample(block, look, 1500)
    assert.ok(Math.abs(Math.abs(end.filter((x) => x.tag === 'div')[1].value) - 180) < 0.6, 'the lower cover has turned 180 at the end')
  })
}
