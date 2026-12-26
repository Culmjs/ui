// The radial demos with their own angles move as recharts' do (read live): every bar grows from its own start angle over 1.5 s of CSS `ease` (a wedge from east that turns into view in half-disc clips, in a box turned to the bar's start angle; the exact, rounded bars fade in at 1.5 s as the wedges go out); the labels along the arcs of radial-label come with the finished bars (none while they grow, read live); the middle text and the grid are there from the first frame. Asserted from the DOM part-way (300, 750, 1200 ms): each wedge piece's turn against the curve, the start angle of each turned box, no script, no background on a moving box.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { chartPage } from './exact-chart.ts'
import { ease } from '../src/blocks/chart-motion.ts'
import { readData } from '../src/blocks/chart-data.ts'

const stored = (text: string) => { const r = readData(text, { rows: [1, 1e6], series: [1, 5], signed: true }, [], true); if (!r.ok) throw new Error(r.error); return r.data }
import { radialLayout } from '../src/blocks/chart-radial.ts'
import { RADIAL_ROWS } from '../src/blocks/chart-radial-rows.ts'

type Read = { html: string; pieces: { rotate: string; bg: string }[]; turned: string[]; fades: string[] }
async function at(name: string, t: number): Promise<Read> {
  const dir = mkdtempSync(join(tmpdir(), 'radial-motion-'))
  const html = chartPage(`shadcn.${name}`, 'default')
  writeFileSync(join(dir, 'p.html'), html)
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 600))
    const out = await page.eval<Omit<Read, 'html'>>(`(() => {
      const an = document.getAnimations(); an.forEach((a) => { a.pause(); a.currentTime = ${t} })
      const seen = []; for (const a of an) { const e = a.effect.target; if (!seen.includes(e)) seen.push(e) }
      const cs = (e) => getComputedStyle(e)
      // the turned boxes: a static rotate on a div that holds wedge pieces (not animated)
      const turned = [...document.querySelectorAll('main div')].filter((e) => !seen.includes(e) && cs(e).transform !== 'none' && e.querySelector('svg')).map((e) => { const m = new DOMMatrix(cs(e).transform); return String(Math.atan2(m.b, m.a) * 180 / Math.PI) })
      return { pieces: seen.filter((e) => e.tagName === 'DIV' && cs(e).rotate !== 'none').map((e) => ({ rotate: cs(e).rotate, bg: cs(e).backgroundColor })), turned, fades: seen.filter((e) => e.tagName.toLowerCase() === 'svg' || (e.tagName === 'DIV' && cs(e).rotate === 'none')).map((e) => cs(e).opacity) }
    })()`)
    return { html, ...out }
  } finally {
    await page.close()
  }
}
const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`)

for (const row of RADIAL_ROWS) {
  const o = row.opts!.radial!
  const d = stored(row.data)
  const bars = radialLayout(o.stack ? d.values.map((s) => s[0]) : d.values[0], o, o.stack)
  test(`${row.name}: each bar grows from its own start angle on CSS ease, 1.5 s; no script, no cover`, { timeout: 180_000 }, async () => {
    const order = bars.flatMap((b, k) => (b.a1 - b.a0 > 180 ? [[k, 'u'], [k, 'l']] : [[k, 'u']])) as [number, string][]
    for (const t of [300, 750, 1200]) {
      const r = await at(row.name, t)
      assert.ok(!r.html.includes('data-culm-motion'), 'no motion script')
      assert.equal(r.pieces.length, order.length, `${order.length} wedge pieces`)
      const p = ease(t / 1500)
      order.forEach(([k, which], i) => {
        const th = p * (bars[k].a1 - bars[k].a0)
        const want = which === 'u' ? 180 - Math.min(th, 180) : 360 - Math.max(th, 180)
        near(((parseFloat(r.pieces[i].rotate) % 360) + 360) % 360, ((want % 360) + 360) % 360, 18, `${row.name} bar ${k} ${which} at ${t} ms`)
      })
      for (const e of r.pieces) assert.equal(e.bg, 'rgba(0, 0, 0, 0)', 'no moving box has a background')
      // each bar not starting at east sits in a box turned to its start angle
      assert.deepEqual(r.turned.map((x) => Math.round(parseFloat(x))), bars.filter((b) => b.a0 !== 0).map((b) => Math.round(-b.a0)), 'the start angles')
    }
  })
}
test('radial-label: the labels come with the finished bars (hidden at 1400 ms, shown at 1650 ms); the middle text of radial-text is there from the first frame', { timeout: 120_000 }, async () => {
  const opacityOf = async (name: string, t: number, minText: number) => {
    const dir = mkdtempSync(join(tmpdir(), 'radial-motion-'))
    writeFileSync(join(dir, 'p.html'), chartPage(`shadcn.${name}`, 'default'))
    const page = await openPage('about:blank', 1280, 900)
    try {
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
      await new Promise((r) => setTimeout(r, 600))
      return await page.eval<string>(`(() => { document.getAnimations().forEach((a) => { a.pause(); a.currentTime = ${t} }); const s = [...document.querySelectorAll('main svg')].find((e) => e.querySelectorAll('text').length >= ${minText}); return s ? getComputedStyle(s).opacity : 'none' })()`)
    } finally {
      await page.close()
    }
  }
  assert.equal(await opacityOf('chart-radial-label', 1400, 20), '0')
  assert.equal(await opacityOf('chart-radial-label', 1650, 20), '1')
  assert.equal(await opacityOf('chart-radial-text', 0, 2), '1')
})
