// chart-geometry.ts against the svg ui.shadcn.com drew (recharts, read live; packages/base/gate/reference/charts/live-capture.json). Every number of every pilot chart, at the two widths the kit draws (a 448 px and a 342 px card).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { area, bars, donut, lineDots, radar, radial, type Prim } from '../src/blocks/chart-geometry.ts'

const capture = JSON.parse(readFileSync(new URL('../../base/gate/reference/charts/live-capture.json', import.meta.url), 'utf8')).charts as Record<string, { card: string }>
// the recharts <svg> of each demo card
const live = Object.fromEntries(Object.entries(capture).map(([k, v]) => [k, { svg: v.card.match(/<svg .*?<\/svg>/s)![0] }]))
const nums = (s: string): number[] => (s.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number)
const close = (a: number[], b: number[], what: string, tol = 0.002) => {
  assert.equal(a.length, b.length, `${what}: ${a.length} numbers, live has ${b.length}`)
  a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) <= tol, `${what} [${i}]: ${x} vs live ${b[i]}`))
}
const attr = (svg: string, tag: string, cls: string, a: string): string[] => [...svg.matchAll(new RegExp(`<${tag}[^>]*class="[^"]*${cls}[^"]*"[^>]*>`, 'g'))].map((m) => m[0].match(new RegExp(`\\b${a}="([^"]*)"`))![1])
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']
const desktop = [186, 305, 237, 73, 209, 214]
const mobile = [80, 200, 120, 190, 130, 140]

const gridOf = (p: Prim[]) => p.filter((x) => x.t === 'line').map((x) => (x as { y1: number }).y1)
const texts = (p: Prim[]) => p.filter((x) => x.t === 'text') as Extract<Prim, { t: 'text' }>[]

for (const [w, h, key] of [[398, 224, '448'], [292, 164, '342']] as const) {
  test(`area at ${w} x ${h} is recharts' (chart-area-default, ${key})`, () => {
    const svg = live[`chart-area-default-${key}`].svg
    const p = area({ w, h, margin: { t: 0, r: 12, b: 0, l: 12 } }, { labels: months, values: [desktop] })
    const paths = p.filter((x) => x.t === 'path') as Extract<Prim, { t: 'path' }>[]
    close(nums(paths[1].d), nums(attr(svg, 'path', 'recharts-area-curve', 'd')[0]), 'curve')
    close(gridOf(p), [...svg.matchAll(/<line [^>]*y1="([^"]+)"/g)].map((m) => Number(m[1])), 'grid') // the grid lines are the only <line>s
    close(texts(p).map((t) => t.x), attr(svg, 'text', 'recharts-cartesian-axis-tick-value', 'x').map(Number), 'label x')
    close(texts(p).map((t) => t.y), attr(svg, 'text', 'recharts-cartesian-axis-tick-value', 'y').map((y) => Number(y) + 0.71 * 12), 'label baseline (recharts y + dy 0.71em)', 0.01)
  })
  test(`line with dots at ${w} x ${h} is recharts' (chart-line-dots, ${key})`, () => {
    const svg = live[`chart-line-dots-${key}`].svg
    const p = lineDots({ w, h, margin: { t: 0, r: 12, b: 0, l: 12 } }, { labels: months, values: [desktop] })
    const path = p.find((x) => x.t === 'path') as Extract<Prim, { t: 'path' }>
    close(nums(path.d), nums(attr(svg, 'path', 'recharts-line-curve', 'd')[0]), 'curve')
    const dots = p.filter((x) => x.t === 'circle') as Extract<Prim, { t: 'circle' }>[]
    close(dots.map((d) => d.cx), attr(svg, 'circle', 'recharts-line-dot', 'cx').map(Number), 'dot cx')
    close(dots.map((d) => d.cy), attr(svg, 'circle', 'recharts-line-dot', 'cy').map(Number), 'dot cy', 0.01)
  })
  test(`multiple bars at ${w} x ${h} are recharts' (chart-bar-multiple, ${key})`, () => {
    const svg = live[`chart-bar-multiple-${key}`].svg
    const p = bars({ w, h, margin: { t: 5, r: 5, b: 5, l: 5 } }, { labels: months, values: [desktop, mobile] })
    assert.deepEqual(gridOf(p), [...svg.matchAll(/<line [^>]*y1="([^"]+)"/g)].map((m) => Number(m[1])))
    // the live order too: the desktop bars, then the mobile ones
    const ours = (p.filter((x) => x.t === 'path') as Extract<Prim, { t: 'path' }>[]).map((x) => nums(x.d))
    const order = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
    const rects = [...svg.matchAll(/<path fill="var\(--color-(?:desktop|mobile)\)"[^>]*? x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)]
    assert.equal(rects.length, 12)
    rects.forEach((m, i) => {
      const o = ours[order[i]] // M x,y+4 A ... : x is the first number, the top is y
      assert.ok(Math.abs(o[0] - Number(m[1])) < 0.001, `bar ${i} x ${o[0]} vs ${m[1]}`)
      assert.ok(Math.abs(o[1] - 4 - Number(m[2])) < 0.002, `bar ${i} y ${o[1] - 4} vs ${m[2]}`)
    })
  })
}

test('stacked bars are recharts\' (chart-tooltip-default, 448)', () => {
  const svg = live['chart-tooltip-default-448'].svg
  const running = [450, 380, 520, 140, 600, 480]
  const swimming = [300, 420, 120, 550, 350, 400]
  const p = bars({ w: 398, h: 224, margin: { t: 5, r: 5, b: 5, l: 5 } }, { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], values: [running, swimming] }, { stacked: true, grid: false })
  const rects = [...svg.matchAll(/<path fill="var\(--color-(?:running|swimming)\)"[^>]*? x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)]
  assert.equal(rects.length, 12)
  const order = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
  rects.forEach((m, i) => {
    const pts = [...p.filter((x) => x.t === 'path')[order[i]].d.matchAll(/[ML]([\d.]+),([\d.]+)/g)].map((q) => [Number(q[1]), Number(q[2])])
    assert.ok(Math.abs(Math.min(...pts.map((q) => q[0])) - Number(m[1])) < 0.001, `bar ${i} x`)
    assert.ok(Math.abs(Math.min(...pts.map((q) => q[1])) - Number(m[2])) < 0.004, `bar ${i} y`)
  })
})

test('donut sectors are recharts\' (chart-pie-donut-text, 448)', () => {
  const svg = live['chart-pie-donut-text-448'].svg
  const p = donut(250, [275, 200, 287, 173, 190]) as Extract<Prim, { t: 'path' }>[]
  const theirs = attr(svg, 'path', 'recharts-sector', 'd')
  assert.equal(theirs.length, 5)
  p.forEach((x, i) => close(nums(x.d), nums(theirs[i]), `sector ${i}`, 0.002))
})

test('radar is recharts\' (chart-radar-default, 448)', () => {
  const svg = live['chart-radar-default-448'].svg
  const labels = ['January', 'February', 'March', 'April', 'May', 'June']
  const p = radar(250, { labels, values: [186, 305, 237, 273, 209, 214] })
  const poly = p.find((x) => x.t === 'path' && x.fill) as Extract<Prim, { t: 'path' }>
  close(nums(poly.d), nums(attr(svg, 'path', 'recharts-polygon', 'd').find((d) => /^M125,69/.test(d))!).slice(0, 12), 'polygon', 0.002) // live repeats the first point to close
  const ts = texts(p)
  close(ts.map((t) => t.x), attr(svg, 'text', 'recharts-polar-angle-axis-tick-value', 'x').map(Number), 'label x', 0.002)
})

test('radial bars are recharts\' (chart-radial-simple, 448)', () => {
  const svg = live['chart-radial-simple-448'].svg
  const p = radial(250, [275, 200, 187, 173, 90]) as Extract<Prim, { t: 'path' }>[]
  const theirs = attr(svg, 'path', 'recharts-radial-bar-sector', 'd').filter((_, i) => i >= 5 || false)
  const bars = [...svg.matchAll(/<path fill="var\(--color-[a-z]+\)"[^>]*class="recharts-sector recharts-radial-bar-sector[^"]*" d="([^"]+)"/g)].map((m) => m[1])
  assert.equal(bars.length, 5, String(theirs.length))
  p.slice(5).forEach((x, i) => close(nums(x.d), nums(bars[i]), `bar ${i}`, 0.01))
})
