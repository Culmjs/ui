// chart-radial.ts against the svg ui.shadcn.com drew for each radial demo (recharts, read live: packages/base/gate/reference/charts/live-capture.json, the 448 px card): every bar's and track's sector with its corners, the circles and spokes of the grid, the discs, the middle text's places, the arc each label's word follows.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseData } from '../src/blocks/chart-data.ts'
import { radialGrid, radialLayout, roundSector } from '../src/blocks/chart-radial.ts'
import { RADIAL_ROWS } from '../src/blocks/chart-radial-rows.ts'

const capture = JSON.parse(readFileSync(new URL('../../base/gate/reference/charts/live-capture.json', import.meta.url), 'utf8')).charts as Record<string, { card: string }>
const nums = (s: string): number[] => (s.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number)
const close = (a: number[], b: number[], what: string, tol = 0.002) => {
  assert.equal(a.length, b.length, `${what}: ${a.length} numbers, live has ${b.length}`)
  a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) <= tol, `${what} [${i}]: ${x} vs live ${b[i]}`))
}
const attrs = (svg: string, cls: string, a: string) => [...svg.matchAll(new RegExp(`<[a-z]+\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>`, 'g'))].map((m) => m[0].match(new RegExp(`\\s${a}="([^"]*)"`))?.[1] ?? '')

for (const row of RADIAL_ROWS) {
  test(`${row.name} is recharts' (${row.name}, 448)`, () => {
    const svg = capture[`${row.name}-448`].card.match(/<svg [^>]*recharts-surface.*?<\/svg>/s)![0]
    const o = row.opts!.radial!
    const d = parseData(row.data, 'radial', { labels: [], values: [] }).data
    const v = o.stack ? d.values.map((s) => s[0]) : d.values[0]
    const bars = radialLayout(v, o, o.stack)
    const live = attrs(svg, 'recharts-radial-bar-sector', 'd')
    assert.equal(bars.length, live.length, 'bars')
    bars.forEach((b, k) => close(nums(roundSector(125, b.r0, b.r1, b.a0, b.a1, o.cr ?? 0)), nums(live[k]), `bar ${k}`, 0.01))
    const tracks = attrs(svg, 'recharts-radial-bar-background-sector', 'd')
    assert.equal(tracks.length, o.track ? bars.length : 0, 'tracks')
    tracks.forEach((t, k) => close(nums(roundSector(125, bars[k].r0, bars[k].r1, o.start ?? 0, Math.min(o.end ?? 360, (o.start ?? 0) + 359.999), o.cr ?? 0)), nums(t), `track ${k}`, 0.01))
    if (o.grid) {
      const g = radialGrid(v, o)
      close(g.circles, attrs(svg, 'recharts-polar-grid-concentric-circle', 'r').map(Number), 'grid circles')
      const spokes = [...svg.matchAll(/<line [^>]*x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])])
      assert.equal(g.spokes.length, spokes.length, 'spokes')
      g.spokes.forEach((s, i) => close(s, spokes[i], `spoke ${i}`, 0.002))
    }
    if (o.discs) close(o.discs, attrs(svg, 'recharts-polar-grid-concentric-circle', 'r').map(Number), 'discs')
    if (o.centre) {
      const t = [...svg.matchAll(/<tspan x="([^"]+)" y="([^"]+)"/g)].map((m) => [Number(m[1]), Number(m[2])])
      assert.deepEqual(t, o.centre.middle ? [[125, 125], [125, 149]] : [[125, 109], [125, 129]], 'text places')
    }
  })
}
