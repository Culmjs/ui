// chart-radar.ts against the svg ui.shadcn.com drew for each radar demo (recharts, read live: packages/base/gate/reference/charts/live-capture.json, the 448 px card; the chart is 250 px at every width): the rings (polygons or circles, which radii), the spokes, every series' polygon, the dots, the labels.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readData } from '../src/blocks/chart-data.ts'

const stored = (text: string) => { const r = readData(text, { rows: [1, 1e6], series: [1, 5], signed: true }, [], true); if (!r.ok) throw new Error(r.error); return r.data }
import type { Prim } from '../src/blocks/chart-geometry.ts'
import { radarParts } from '../src/blocks/chart-radar.ts'
import { RADAR_ROWS } from '../src/blocks/chart-radar-rows.ts'

const capture = JSON.parse(readFileSync(new URL('../../base/gate/reference/charts/live-capture.json', import.meta.url), 'utf8')).charts as Record<string, { card: string }>
const nums = (s: string): number[] => (s.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number)
const close = (a: number[], b: number[], what: string, tol = 0.002) => {
  assert.equal(a.length, b.length, `${what}: ${a.length} numbers, live has ${b.length}`)
  a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) <= tol, `${what} [${i}]: ${x} vs live ${b[i]}`))
}
const tags = (svg: string, tag: string, cls: string) => [...svg.matchAll(new RegExp(`<${tag}\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>`, 'g'))].map((m) => m[0])
const attr = (el: string, a: string) => el.match(new RegExp(`\\s${a}="([^"]*)"`))?.[1]

for (const row of RADAR_ROWS) {
  test(`${row.name} is recharts' (${row.name}, 448)`, () => {
    const svg = capture[`${row.name}-448`].card.match(/<svg [^>]*recharts-surface.*?<\/svg>/s)![0]
    const d = stored(row.data)
    const o = row.opts!.radar!
    const p = radarParts(d.labels, d.values, o)
    const path = (x: Prim) => x as Extract<Prim, { t: 'path' }>
    // rings: the live ones with a radius of 0 draw nothing and are not drawn
    const rings = [...tags(svg, 'path', 'recharts-polar-grid-concentric-polygon'), ...tags(svg, 'circle', 'recharts-polar-grid-concentric-circle')].filter((e) => attr(e, 'r') !== '0' && !/^M 125,125L 125,125/.test(attr(e, 'd') ?? ''))
    const mine = p.grid.filter((x) => x.t === 'path' && !(x as { d: string }).d.startsWith(`M125,125L`)) as Extract<Prim, { t: 'path' }>[]
    assert.equal(mine.length, o.grid === 'none' ? 0 : rings.length, 'rings')
    rings.forEach((e, i) => (e.startsWith('<circle') ? close(nums(path(mine[i]).d).slice(0, 1), [125 - Number(attr(e, 'r'))], `circle ${i}`) : close(nums(path(mine[i]).d), nums(attr(e, 'd')!), `ring ${i}`)))
    // spokes
    const spokes = tags(svg, 'line', 'recharts-polar-grid-angle').length ? [] : [...svg.matchAll(/<g class="recharts-polar-grid-angle">(.*?)<\/g>/gs)].flatMap((m) => [...m[1].matchAll(/<line[^>]*>/g)].map((x) => x[0]))
    const mineSpokes = p.grid.filter((x) => x.t === 'line' || (x.t === 'path' && x.d.startsWith('M125,125L')))
    assert.equal(mineSpokes.length, spokes.length, 'spokes')
    spokes.forEach((e, i) => close(nums(mineSpokes[i].t === 'line' ? `${(mineSpokes[i] as { x2: number }).x2} ${(mineSpokes[i] as { y2: number }).y2}` : path(mineSpokes[i]).d).slice(-2), [Number(attr(e, 'x2')), Number(attr(e, 'y2'))], `spoke ${i}`, 0.002))
    // every series' polygon (live closes it by repeating the first point)
    const polys = tags(svg, 'path', 'recharts-polygon').filter((e) => attr(e, 'id')?.startsWith('recharts-radar'))
    assert.equal(p.polys.length, polys.length + (o.dots ? 1 : 0), 'series, and one path of dots when there are dots')
    polys.forEach((e, i) => close(nums(path(p.polys[i]).d), nums(attr(e, 'd')!).slice(0, 12), `polygon ${i}`))
    // how each is painted
    polys.forEach((e, i) => {
      assert.equal(path(p.polys[i]).stroke ? 0 : path(p.polys[i]).fillOpacity ?? 1, attr(e, 'fill-opacity') === undefined ? 1 : Number(attr(e, 'fill-opacity')), `fill-opacity ${i}`)
      assert.equal(path(p.polys[i]).stroke ? Number(path(p.polys[i]).sw) : undefined, attr(e, 'stroke-width') ? Number(attr(e, 'stroke-width')) : undefined, `stroke ${i}`)
    })
    // dots sit on the polygon's vertices: one path of circles (`M x-4,y a4,4 ...`), r 4 and no stroke as live
    const dots = tags(svg, 'circle', 'recharts-radar-dot')
    const mineDots = o.dots ? [...path(p.polys[polys.length]).d.matchAll(/M(-?[\d.]+),(-?[\d.]+)a4,4,0,1,0,8,0a4,4,0,1,0,-8,0Z/g)].map((m) => [Number(m[1]) + 4, Number(m[2])]) : []
    assert.equal(mineDots.length, dots.length, 'dots')
    const poly0 = nums(attr(polys[0], 'd')!)
    dots.forEach((e, i) => { assert.equal(attr(e, 'r'), '4'); assert.equal(attr(e, 'stroke'), undefined); close(mineDots[i], [Number(attr(e, 'cx')), Number(attr(e, 'cy'))], `dot ${i}`, 0.01); close([Number(attr(e, 'cx')), Number(attr(e, 'cy'))], poly0.slice(2 * i, 2 * i + 2), `dot ${i} on its vertex`, 0.01) })
    // the radius axis: each number at its point on the 60 degree spoke, turned 30 degrees about it
    const ticks = tags(svg, 'text', 'recharts-polar-radius-axis-tick-value')
    assert.equal(p.axis.length, ticks.length, 'radius axis ticks')
    ticks.forEach((e, i) => { close([p.axis[i].x, p.axis[i].y], [Number(attr(e, 'x')), Number(attr(e, 'y'))], `radius tick ${i}`, 0.002); assert.match(attr(e, 'transform')!, /^rotate\(30,/) })
    // shadcn's custom tick: where its first baseline is and which side it hangs from
    const customs = [...svg.matchAll(/<text[^>]*font-size="13"[^>]*>/g)].map((m) => m[0])
    assert.equal(p.custom.length, customs.length, 'custom labels')
    customs.forEach((e, i) => { close([p.custom[i].x, p.custom[i].y], [Number(attr(e, 'x')), Number(attr(e, 'y'))], `custom label ${i}`, 0.002); assert.equal(p.custom[i].anchor, attr(e, 'text-anchor')) })
    // the labels
    const labels = tags(svg, 'text', 'recharts-polar-angle-axis-tick-value')
    if (!o.customLabels && !o.noLabels) close(p.labels.map((t) => (t as { x: number }).x), labels.map((e) => Number(attr(e, 'x'))), 'label x')
  })
}
