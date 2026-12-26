// chart-radial.ts against the svg ui.shadcn.com drew for each radial demo (recharts, read live: packages/base/gate/reference/charts/live-capture.json, the 448 px card): every bar's and track's sector with its corners, the circles and spokes of the grid, the discs, the middle text's places, the arc each label's word follows.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readData } from '../src/blocks/chart-data.ts'

const stored = (text: string) => { const r = readData(text, { rows: [1, 1e6], series: [1, 5], signed: true }, [], true); if (!r.ok) throw new Error(r.error); return r.data }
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
    const d = stored(row.data)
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

// review I10: the arc each label's word follows. The reference's `recharts-radial-line` paths (the textPath of each word) start 5 degrees past the bar's start, at every radius; the kit's words are letters turned to that arc, so the angle of each word's first letter must follow it.
test('chart-radial-label: each word starts where the reference\'s textPath does (5 degrees past the bar\'s start)', async () => {
  const { createRegistry, insertBlock } = await import('@culmjs/core')
  const { default: ui } = await import('../src/index.ts')
  const registry = createRegistry()
  registry.use(ui)
  const svg = capture['chart-radial-label-448'].card
  const starts = [...svg.matchAll(/<path id="recharts-radial-line-\d+" d="M([\d.]+),([\d.]+)/g)].map((m) => (Math.atan2(125 - Number(m[2]), Number(m[1]) - 125) * 180) / Math.PI)
  assert.equal(starts.length, 5)
  const r = insertBlock(registry, 'shadcn.chart-radial-label', 'default', 'c1')
  assert.ok(r.ok)
  const find = (n: import('@culmjs/core').Node): import('@culmjs/core').Node | undefined => (n.id.endsWith('arcs') ? n : n.children?.map(find).find(Boolean))
  const marks = (find(r.root)!.props as { marks: { label: string; rotate: [number, number, number] }[] }).marks
  let i = 0
  ;['Chrome', 'Safari', 'Firefox', 'Edge', 'Other'].forEach((w, k) => {
    const [, cx, cy] = marks[i].rotate
    const ang = (Math.atan2(125 - cy, cx - 125) * 180) / Math.PI
    // half of the first letter's own width (at most 4.5 px) lies past the path's start
    const half = ((Math.hypot(cx - 125, cy - 125) > 0 ? 4 : 0) / Math.hypot(cx - 125, cy - 125)) * (180 / Math.PI)
    assert.ok(Math.abs(ang - starts[k] - half) < 1.2, `${w}: first letter at ${ang.toFixed(2)} degrees, the reference's word starts at ${starts[k].toFixed(2)}`)
    i += w.length
  })
})
