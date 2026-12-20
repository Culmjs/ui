// The geometry of recharts' charts (the version shadcn's New York charts render on the site, read live on 2026-12-19), computed here so the kit can draw a chart from data it is given. recharts is not installed and never imported: every rule below was fitted to the numbers the live site draws, and `__tests__/chart-geometry.spec.ts` checks each against the captured svg (`packages/base/gate/reference/charts/live-capture.json`).
// Each function returns primitives in the chart's own pixel space; chart.ts turns them into core shape marks. Numbers are rounded to 3 decimals (recharts prints 3 or 4).

export type Prim =
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number; ink: Ink }
  | { t: 'path'; d: string; fill?: Ink; fillOpacity?: number; gradient?: boolean; stroke?: Ink; sw?: number; dash?: number }
  | { t: 'circle'; cx: number; cy: number; r: number; fill: Ink; stroke: Ink; sw: number }
  | { t: 'text'; x: number; y: number; s: string; anchor: 'start' | 'middle' | 'end'; size: number; ink: Ink; weight?: number }
/** What a primitive is painted with: a series (0 based), the grid's border at 50% (`stroke-border/50`, a cartesian grid) or at full strength (`stroke-border`, a polar one), the axis text, the radar's grey, the muted fill of a radial track, or the page's foreground. */
export type Ink = { series: number } | 'grid' | 'border' | 'axis' | 'grey' | 'track' | 'foreground' | 'muted-foreground'

export const n3 = (n: number): number => +n.toFixed(3)
const f = (n: number): string => String(n3(n))

/** The top of recharts' y domain for data from 0 (getNiceTickValues with 5 ticks): the rough step max/4 rounded up to a multiple of 0.05 of its power of ten (0.1 when that is 10^1), and the max rounded up to a step. `shortcut`: recharts adds ticks when that gives fewer than 4 steps (a rough step just above 0.1 x 10^k); not read, no pilot chart does. */
/** recharts' nice step: the rough step rounded up to a multiple of 0.05 of its power of ten (0.1 when that power is 10^1). `niceMax`, `signedDomain` and the radial grid's `tickStep` all use it. */
export function niceStep(rough: number): number {
  const digits = Math.floor(Math.log10(rough)) + 1
  const pow = 10 ** digits
  const scale = digits !== 1 ? 0.05 : 0.1
  return Math.ceil(+(rough / pow / scale).toFixed(9)) * scale * pow
}
export function niceMax(max: number, ticks = 5): number {
  if (!(max > 0) || !Number.isFinite(max)) return 1 // no data above 0: a domain of 0 to 1 (recharts' own is 0 to 0 and draws nothing)
  const step = niceStep(max / (ticks - 1))
  return +(Math.ceil(+(max / step).toFixed(9)) * step).toPrecision(12)
}

/** d3's curveNatural as the cubic segments recharts prints (`type="natural"`). */
export function natural(pts: [number, number][]): string {
  const n = pts.length - 1
  const solve = (v: number[]): [number[], number[]] => {
    const a: number[] = []
    const b: number[] = []
    const r: number[] = []
    a[0] = 0
    b[0] = 2
    r[0] = v[0] + 2 * v[1]
    for (let i = 1; i < n - 1; i++) { a[i] = 1; b[i] = 4; r[i] = 4 * v[i] + 2 * v[i + 1] }
    a[n - 1] = 2
    b[n - 1] = 7
    r[n - 1] = 8 * v[n - 1] + v[n]
    for (let i = 1; i < n; i++) { const m = a[i] / b[i - 1]; b[i] -= m; r[i] -= m * r[i - 1] }
    a[n - 1] = r[n - 1] / b[n - 1]
    for (let i = n - 2; i >= 0; i--) a[i] = (r[i] - a[i + 1]) / b[i]
    b[n - 1] = (v[n] + a[n - 1]) / 2
    for (let i = 0; i < n - 1; i++) b[i] = 2 * v[i + 1] - a[i + 1]
    return [a, b]
  }
  if (n < 2) return `M${f(pts[0][0])},${f(pts[0][1])}` + pts.slice(1).map((p) => `L${f(p[0])},${f(p[1])}`).join('')
  const [ax, bx] = solve(pts.map((p) => p[0]))
  const [ay, by] = solve(pts.map((p) => p[1]))
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`
  for (let i = 0; i < n; i++) d += `C${f(ax[i])},${f(ay[i])},${f(bx[i])},${f(by[i])},${f(pts[i + 1][0])},${f(pts[i + 1][1])}`
  return d
}

export type Curve = 'natural' | 'linear' | 'step' | 'monotone'
/** d3's curveLinear, curveStep (a step at the middle of each interval) and curveMonotoneX, as recharts prints them. */
export function curvePath(curve: Curve, pts: [number, number][]): string {
  if (curve === 'natural') return natural(pts)
  const m = (p: [number, number]) => `${f(p[0])},${f(p[1])}`
  if (curve === 'linear' || pts.length < 2) return `M${m(pts[0])}` + pts.slice(1).map((p) => `L${m(p)}`).join('')
  if (curve === 'step') {
    let d = `M${m(pts[0])}`
    for (let i = 1; i < pts.length; i++) { const xm = (pts[i - 1][0] + pts[i][0]) / 2; d += `L${f(xm)},${f(pts[i - 1][1])}L${f(xm)},${f(pts[i][1])}` }
    return d + `L${m(pts[pts.length - 1])}`
  }
  // monotone: Fritsch-Carlson tangents as d3 computes them
  const n = pts.length
  const sgn = (x: number) => (x < 0 ? -1 : 1)
  const dxs = pts.slice(1).map((p, i) => p[0] - pts[i][0])
  const sl = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / dxs[i])
  const t: number[] = new Array(n)
  for (let i = 1; i < n - 1; i++) {
    const [s0, s1, h0, h1] = [sl[i - 1], sl[i], dxs[i - 1], dxs[i]]
    const p = (s0 * h1 + s1 * h0) / (h0 + h1)
    t[i] = (sgn(s0) + sgn(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0
  }
  t[0] = n > 2 ? (3 * sl[0] - t[1]) / 2 : sl[0]
  t[n - 1] = n > 2 ? (3 * sl[n - 2] - t[n - 2]) / 2 : sl[n - 2]
  let d = `M${m(pts[0])}`
  for (let i = 1; i < n; i++) { const dx = dxs[i - 1] / 3; d += `C${f(pts[i - 1][0] + dx)},${f(pts[i - 1][1] + dx * t[i - 1])},${f(pts[i][0] - dx)},${f(pts[i][1] - dx * t[i])},${m(pts[i])}` }
  return d
}

export type Cartesian = { w: number; h: number; margin: { t: number; r: number; b: number; l: number } }
/** A category chart's plot box: the margin, and the 30 px of the x axis under it. */
const plot = (c: Cartesian) => ({ x0: c.margin.l, x1: c.w - c.margin.r, y0: c.margin.t, y1: c.h - c.margin.b - 30 })

/** The horizontal grid: one line per y tick (5, from the top), and recharts drops the tick second from the top when the plot is under 150 px high (two widths measured: 134 and 124 drop it, 194 and 184 do not; the rule between is not read, `shortcut`). */
/** The ticks recharts keeps for a plot of this height and top margin (see gridCuts in chart-cartesian.ts): 5, or 4 without the one next to the last, or 3. */
export const keptTicks = (h: number, top: number): number[] => (h < 4 * 29 ? [0, 2, 4] : h < 4 * Math.max(29, 41 - top) ? [0, 1, 2, 4] : [0, 1, 2, 3, 4])

export function grid(c: Cartesian, keep?: number[]): Prim[] {
  const { x0, x1, y0, y1 } = plot(c)
  keep ??= keptTicks(y1 - y0, c.margin.t)
  const out: Prim[] = []
  for (const k of keep) {
    const y = y1 - (k * (y1 - y0)) / 4
    out.push({ t: 'line', x1: x0, y1: n3(y), x2: x1, y2: n3(y), ink: 'grid' })
  }
  return out
}

/** x axis labels: `y` is where recharts puts the text box (plot bottom + tick margin + tick size 6); the baseline is 0.71em below it (the tspan's dy). */
const axisText = (labels: string[], xs: number[], y: number): Prim[] => {
  // recharts drops labels that would touch (`minTickGap` 5): every k-th is kept so that the widest (about 6.7 px a character at 12 px) clears its neighbour. `shortcut`: an estimate of recharts' own measure, exact only when no label is dropped (the pilot's six).
  const gap = xs.length > 1 ? Math.abs(xs[1] - xs[0]) : Infinity
  const k = Math.max(1, Math.ceil((Math.max(...labels.map((l) => l.length)) * 6.7 + 5) / gap))
  return labels.flatMap((s, i): Prim[] => (i % k ? [] : [{ t: 'text', x: n3(xs[i]), y: n3(y + 0.71 * 12), s, anchor: 'middle', size: 12, ink: 'axis' }]))
}

export type SeriesData = { labels: string[]; values: number[][] }

/** The top of the y domain of values drawn from 0, the one number the drawing, its grid, its axis numbers and its value labels all use (review C2): the largest value (the largest sum of a stack) rounded up to recharts' nice step for `ticks` ticks. */
export const topOf = (d: SeriesData, stacked = false, ticks = 5): number => niceMax(Math.max(...(stacked ? d.labels.map((_, i) => d.values.reduce((a, v) => a + v[i], 0)) : d.values.flat())), ticks)
/** The numbers of a y axis of `n` ticks over 0 to `top`, from the top down, written as they are (a top of 1.5 is not "2"). */
export const numText = (v: number): string => (+v.toFixed(6)).toLocaleString('en-US', { maximumFractionDigits: 6 })
export const axisNumbers = (top: number, n: number): string[] => Array.from({ length: n }, (_, k) => numText(((n - 1 - k) * top) / (n - 1)))

/** AreaChart with one natural area: a linear x axis from the left to the right edge of the plot (n points), a y axis from 0 to the nice maximum; `margin` left and right 12 and no top margin as in chart-area-default. */
export function area(c: Cartesian, d: SeriesData, tickMargin = 8, o: { curve?: Curve; stack?: 'none' | 'stack' | 'expand'; opacity?: number[]; gradient?: boolean; colour?: number[]; order?: number[]; sw?: number; /** the y axis's ticks (area-axes: 3): the domain is the one for that many */ ticks?: number } = {}): Prim[] {
  const { x0, x1, y0, y1 } = plot(c)
  const stacked = o.stack === 'stack' || o.stack === 'expand'
  const curve = o.curve ?? 'natural'
  const n = d.labels.length
  const totals = d.labels.map((_, i) => d.values.reduce((a, v) => a + v[i], 0))
  const max = o.stack === 'expand' ? 1 : topOf(d, stacked, o.ticks)
  const xs = d.labels.map((_, i) => x0 + (i * (x1 - x0)) / (n - 1))
  const yOf = (v: number, i: number) => n3(y1 - ((o.stack === 'expand' ? v / (totals[i] || 1) : v) / max) * (y1 - y0))
  const out: Prim[] = grid(c)
  // the areas are drawn in `order` (the stack's bottom one first)
  const order = o.order ?? d.values.map((_, s) => s)
  const cumTo = (rank: number) => d.labels.map((_, i) => order.slice(0, rank + 1).reduce((a, s) => a + d.values[s][i], 0))
  order.forEach((s, rank) => {
    const top = (stacked ? cumTo(rank) : d.values[s]).map((v, i) => [n3(xs[i]), yOf(v, i)] as [number, number])
    const base = stacked && rank > 0 ? cumTo(rank - 1).map((v, i) => [n3(xs[i]), yOf(v, i)] as [number, number]) : undefined
    const line = curvePath(curve, top)
    const closing = base ? `${curvePath(curve, base.slice().reverse()).replace(/^M/, 'L')}Z` : `L${f(x1)},${f(y1)}L${f(x0)},${f(y1)}Z`
    const ink = { series: (o.colour ?? [])[s] ?? s }
    // a path mark is cut at 8,000 characters and ninety rows of two stacked series write 8,400: past 7,900 the numbers are written with 2 decimals (0.005 px)
    const whole = line + closing
    out.push({ t: 'path', d: whole.length > 7900 ? whole.replace(/-?\d+\.\d+/g, (x) => String(+(+x).toFixed(2))) : whole, fill: ink, fillOpacity: (o.opacity ?? [])[s] ?? 0.4, ...(o.gradient ? { gradient: true } : {}) })
    out.push({ t: 'path', d: line, stroke: ink, sw: o.sw ?? 1 })
    void rank
  })
  return [...out, ...axisText(d.labels, xs, y1 + tickMargin + 6)]
}

/** LineChart, natural lines with a 3 px dot per point (stroke 2, filled with the series colour). */
export function lineDots(c: Cartesian, d: SeriesData, tickMargin = 8, o: { curve?: Curve; dots?: boolean } = {}): Prim[] {
  const { x0, x1, y0, y1 } = plot(c)
  const max = topOf(d)
  const n = d.labels.length
  const xs = d.labels.map((_, i) => x0 + (i * (x1 - x0)) / (n - 1))
  const out: Prim[] = grid(c)
  d.values.forEach((vs, s) => {
    const pts = vs.map((v, i) => [n3(xs[i]), n3(y1 - (v / max) * (y1 - y0))] as [number, number])
    out.push({ t: 'path', d: curvePath(o.curve ?? 'natural', pts), stroke: { series: s }, sw: 2 })
    // the dots keep 4 decimals (recharts passes them unrounded)
    if (o.dots !== false) vs.forEach((v, i) => out.push({ t: 'circle', cx: +xs[i].toFixed(4), cy: +(y1 - (v / max) * (y1 - y0)).toFixed(4), r: 3, fill: { series: s }, stroke: { series: s }, sw: 2 }))
  })
  return [...out, ...axisText(d.labels, xs, y1 + tickMargin + 6)]
}

export const roundRect = (x: number, y: number, w: number, h: number, corners: [number, number, number, number]): string => {
  const lim = Math.max(0, Math.min(w, h) / 2) // a corner is at most half the bar: a short bar is a pill, a bar of 0 is nothing
  const [tl, tr, br, bl] = corners.map((r) => Math.min(r, lim)) as [number, number, number, number]
  const a = (r: number, ex: number, ey: number) => (r ? `A${r},${r},0,0,1,${f(ex)},${f(ey)}` : '')
  return `M${f(x)},${f(y + tl)}${a(tl, x + tl, y)}L${f(x + w - tr)},${f(y)}${a(tr, x + w, y + tr)}L${f(x + w)},${f(y + h - br)}${a(br, x + w - br, y + h)}L${f(x + bl)},${f(y + h)}${a(bl, x, y + h - bl)}Z`
}

/** BarChart: one band per label, a 10% category gap on each side of it, bars of floor((band - 2 gap - (n - 1) 4) / n) px, 4 px apart. `stacked` puts the series on top of each other (one bar the width of the band less the gaps), the first with its bottom corners rounded and the last its top corners (radius [0,0,4,4] and [4,4,0,0] in chart-tooltip-default). `margin` 5 all round as recharts defaults. */
/** The ticks recharts' nice scale gives data that crosses zero (5 ticks: bar-negative's -300 to 300 for -209 to 214): a step of the range over 4 rounded up to 50, from the tick under the minimum to the one over the maximum. */
export function signedDomain(min: number, max: number): [number, number] {
  if (!(max - min > 0)) return [0, 1]
  const step = niceStep((max - min) / 4)
  const lo = +(Math.floor(+(min / step).toFixed(9)) * step).toPrecision(12)
  const hi = +(Math.ceil(+(max / step).toFixed(9)) * step).toPrecision(12)
  return [lo, hi > lo ? hi : lo + step]
}

export function bars(c: Cartesian, d: SeriesData, o: { stacked?: boolean; radius?: number; grid?: boolean; tickMargin?: number; /** the series of each point's bar (a single series: bar-active, bar-negative, bar-mixed) */ pointSeries?: number[]; /** the bar drawn dashed and at 0.8 (bar-active) */ active?: number; /** bars on both sides of zero */ signed?: boolean; noAxis?: boolean } = {}): Prim[] {
  const { x0, x1, y0, y1 } = plot(c)
  const r = o.radius ?? 4
  const nSeries = d.values.length
  const [lo, hi] = o.signed ? signedDomain(Math.min(0, ...d.values.flat()), Math.max(0, ...d.values.flat())) : [0, topOf(d, !!o.stacked)]
  const scale = (y1 - y0) / (hi - lo)
  const zero = y1 + lo * scale
  const band = (x1 - x0) / d.labels.length
  const gap = band * 0.1
  const per = o.stacked ? 1 : nSeries
  // recharts drops the gaps when the bars would not fit (a chart of many groups): at least 1 px a bar
  let size = Math.floor((band - 2 * gap - (per - 1) * 4) / per)
  const inner = size >= 1 ? 4 : 0
  if (size < 1) size = Math.max(1, Math.floor(band / per))
  const out: Prim[] = o.grid === false ? [] : grid(c)
  // series by series (the live svg's order, and one run of one ink for the merge into a single path mark)
  const base = d.labels.map(() => zero)
  d.values.forEach((vs, s) => {
    d.labels.forEach((_, i) => {
      const v = vs[i] * scale
      const x = x0 + band * i + (size >= 1 && inner ? gap : Math.max(0, (band - size * per) / 2)) + (o.stacked ? 0 : s * (size + inner))
      const corners: [number, number, number, number] = o.stacked ? (s === 0 ? [0, 0, r, r] : s === nSeries - 1 ? [r, r, 0, 0] : [0, 0, 0, 0]) : [r, r, r, r]
      const ink = { series: o.signed && nSeries === 1 ? (vs[i] < 0 ? 1 : 0) : o.pointSeries ? o.pointSeries[i] ?? s : s }
      const act = o.active === i
      if (Math.abs(v) > 0.01) out.push({ t: 'path', d: v > 0 ? roundRect(n3(x), n3(base[i] - v), size, n3(v), corners) : `M${f(x)},${f(base[i])}h${size}v${f(-v)}h${-size}Z`, fill: ink, ...(act ? { fillOpacity: 0.8, stroke: ink, sw: 2, dash: 4 } : {}) })
      if (o.stacked) base[i] -= v
    })
  })
  const centres = d.labels.map((_, i) => x0 + band * (i + 0.5))
  return [...out, ...(o.noAxis ? [] : axisText(d.labels, centres, y1 + (o.tickMargin ?? 10) + 6))]
}

const pt = (cx: number, cy: number, r: number, deg: number): [number, number] => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)]
/** A ring sector as recharts' Sector prints it: outer arc from `a0` to `a1` degrees (counter-clockwise on screen, from east), the inner arc back. */
export function sector(cx: number, cy: number, inner: number, outer: number, a0: number, a1: number): string {
  const [ox0, oy0] = pt(cx, cy, outer, a0)
  const [ox1, oy1] = pt(cx, cy, outer, a1)
  const [ix1, iy1] = pt(cx, cy, inner, a1)
  const [ix0, iy0] = pt(cx, cy, inner, a0)
  const big = a1 - a0 > 180 ? 1 : 0
  return `M${f(ox0)},${f(oy0)}A${outer},${outer},0,${big},0,${f(ox1)},${f(oy1)}L${f(ix1)},${f(iy1)}A${inner},${inner},0,${big},1,${f(ix0)},${f(iy0)}Z`
}

/** PieChart with a donut: `size` square with a 5 px margin, outer radius 80% of the half that is left (96 at 250), inner `inner`; the sectors share 360 degrees by value; a full-circle sector is drawn 0.0001 short as recharts does. */
/** `active`: the sector drawn 10 px out (a `Sector` with `outerRadius + 10`). recharts' `stroke="#fff"` between the sectors is made transparent by ui/chart.tsx (`[&_.recharts-sector[stroke='#fff']]:stroke-transparent`), so there is none. */
export function donut(size: number, values: number[], inner = 60, outerOverride?: number, o: { active?: number; /** pie-interactive: the active sector has a second ring over it, 12 to 25 px past the rim */ ring?: boolean } = {}): Prim[] {
  const c = size / 2
  const outer = outerOverride ?? ((size - 10) / 2) * 0.8
  const vs = values.reduce((a, b) => a + b, 0) > 0 ? values : values.map(() => 1) // no data above 0: equal sectors
  const total = vs.reduce((a, b) => a + b, 0)
  let a = 0
  return vs.map((v, s): Prim => {
    const a1 = a + (v / total) * 360
    // a sector of the whole circle is drawn 0.001 degree short, as recharts does (an arc from a point to itself draws nothing)
    const p: Prim = { t: 'path', d: sector(c, c, inner, outer + (o.active === s ? 10 : 0), a, Math.min(a1, a + 359.999)), fill: { series: s } }
    a = a1
    return p
  }).concat(o.ring && o.active !== undefined ? [(() => { const k = o.active!; const a0 = (vs.slice(0, k).reduce((x, y) => x + y, 0) / total) * 360; const a1 = a0 + (vs[k] / total) * 360; return { t: 'path', d: sector(c, c, outer + 12, outer + 25, a0, Math.min(a1, a0 + 359.999)), fill: { series: k } } as Prim })()] : [])
}

/** RadarChart, one polygon: 5 concentric polygons (radius 0 to 96 in 4 steps), a spoke per label, the polygon at value / nice max of 96, and the labels 8 px past the rim (anchor, and the baseline shift, by side). */
export function radar(size: number, d: { labels: string[]; values: number[] }): Prim[] {
  const c = size / 2
  const R = ((size - 10) / 2) * 0.8
  const n = d.labels.length
  const max = niceMax(Math.max(...d.values))
  const ang = (i: number) => 90 - (i * 360) / n
  const out: Prim[] = []
  for (let k = 1; k <= 4; k++) {
    const r = (R * k) / 4
    out.push({ t: 'path', d: d.labels.map((_, i) => { const [x, y] = pt(c, c, r, ang(i)); return `${i ? 'L' : 'M'}${f(x)},${f(y)}` }).join('') + 'Z', stroke: 'border', sw: 1 })
  }
  d.labels.forEach((_, i) => { const [x, y] = pt(c, c, R, ang(i)); out.push({ t: 'line', x1: c, y1: c, x2: n3(x), y2: n3(y), ink: 'border' }) })
  out.push({ t: 'path', d: d.values.map((v, i) => { const [x, y] = pt(c, c, (R * v) / max, ang(i)); return `${i ? 'L' : 'M'}${f(x)},${f(y)}` }).join('') + 'Z', fill: { series: 0 }, fillOpacity: 0.6 })
  d.labels.forEach((s, i) => {
    const [x, y] = pt(c, c, R + 8, ang(i))
    const cos = Math.cos((ang(i) * Math.PI) / 180)
    const sin = Math.sin((ang(i) * Math.PI) / 180)
    const anchor = Math.abs(cos) < 1e-6 ? 'middle' : cos > 0 ? 'start' : 'end'
    // dy: 0 for the top, 0.355em for the sides, 0.71em for the bottom (recharts' text baseline), written into y as em of the 12 px font
    const dy = Math.abs(cos) < 1e-6 ? (sin > 0 ? 0 : 0.71) : 0.355
    out.push({ t: 'text', x: n3(x), y: n3(y + dy * 12), s, anchor, size: 12, ink: 'grey' })
  })
  return out
}

/** RadialBarChart (innerRadius 30, outerRadius 110, `background`): one track per bar, `n` bars of equal width with a 4 px gap, the largest value a full circle; the bars start at the top-right (angle 0) and go counter-clockwise like a pie. */
export function radial(size: number, values: number[], inner = 30, outer = 110): Prim[] {
  const c = size / 2
  const n = values.length
  const band = (outer - inner) / n // 16 at 5 bars
  const gap = band * 0.1 // barCategoryGap 10%, as in a bar chart: the bar starts one gap into its band, floor((band - 2 gap)) wide
  const bar = Math.floor(band - 2 * gap)
  const max = Math.max(...values) > 0 ? Math.max(...values) : 1 // the angle axis domain, 0 to the largest value: it is the full circle
  const track: Prim[] = []
  const fill: Prim[] = []
  values.forEach((v, i) => {
    const r0 = inner + band * i + gap
    const r1 = r0 + bar
    const full = 359.999
    track.push({ t: 'path', d: sector(c, c, r0, r1, 0, full), fill: 'track' })
    fill.push({ t: 'path', d: sector(c, c, r0, r1, 0, Math.min(full, (v / max) * 360)), fill: { series: i } })
  })
  return [...track, ...fill]
}

/** `radial`'s tracks cut at the bars' ends: the part of each track the bar does not cover (a bar sweeps in over a wipe cover that would hide a whole track, so only what is left of it is drawn above). */
export function radialRest(size: number, values: number[], inner = 30, outer = 110): Prim[] {
  const c = size / 2
  const band = (outer - inner) / values.length
  const gap = band * 0.1
  const bar = Math.floor(band - 2 * gap)
  const max = Math.max(...values) > 0 ? Math.max(...values) : 1
  return values.flatMap((v, i): Prim[] => {
    const r0 = inner + band * i + gap
    const a = Math.min(359.999, (v / max) * 360)
    return a >= 359.999 ? [] : [{ t: 'path', d: sector(c, c, r0, r0 + bar, a, 359.999), fill: 'track' }]
  })
}

/** Every k-th label is kept so that the widest (about 6.7 px a character at 12 px) clears its neighbour at the narrowest plot the chart is drawn at (`plotW` px), as recharts' `minTickGap` 5 does at the width it is given. `mode` is how the x axis spaces them: points (first to last edge) or bands. */
export function thinStep(labels: string[], plotW: number, mode: 'points' | 'bands'): number {
  const gap = mode === 'points' ? plotW / Math.max(1, labels.length - 1) : plotW / labels.length
  return Math.max(1, Math.ceil((Math.max(1, ...labels.map((l) => l.length)) * 6.7 + 5) / gap))
}

/** The angles (degrees, counter-clockwise from east) each pie sector spans, and the radius of the ring (`outer` is 80% of the half that is left of a `size` square). */
export function pieSpans(values: number[]): { s: number; e: number }[] {
  const vs = values.reduce((a, b) => a + b, 0) > 0 ? values : values.map(() => 1)
  const total = vs.reduce((a, b) => a + b, 0)
  let a = 0
  return vs.map((v) => { const s = a; a += (v / total) * 360; return { s, e: Math.min(a, s + 359.999) } })
}
export const pieOuter = (size: number): number => ((size - 10) / 2) * 0.8
/** The labels of a pie (recharts' `label` props, read on the captures): `line` (pie-label) a leader line from the rim to 20 px past it and the value at its end, anchored away from the pie, the text centred on the point; `custom` the same text with no line and its baseline on the point; `list` the name at half the rim, centred, 12 px. */
export function pieLabels(values: number[], size: number, kind: 'line' | 'custom' | 'list', texts: string[], outerRim?: number): { lines: Prim[]; texts: { s: string; x: number; y: number; anchor: 'start' | 'middle' | 'end'; shift: number }[] } {
  const c = size / 2
  const outer = outerRim ?? pieOuter(size)
  const spans = pieSpans(values)
  const lines: Prim[] = []
  const out: { s: string; x: number; y: number; anchor: 'start' | 'middle' | 'end'; shift: number }[] = []
  spans.forEach((sp, k) => {
    const mid = (sp.s + sp.e) / 2
    if (kind === 'list') { const [x, y] = pt(c, c, outer / 2, mid); out.push({ s: texts[k], x: n3(x), y: n3(y), anchor: 'middle', shift: 0.355 * 12 }); return }
    const [x0, y0] = pt(c, c, outer, mid)
    const [x1, y1] = pt(c, c, outer + 20, mid)
    if (kind === 'line') lines.push({ t: 'path', d: `M${f(x0)},${f(y0)}L${f(x1)},${f(y1)}`, stroke: { series: k }, sw: 1 })
    out.push({ s: texts[k], x: n3(x1), y: n3(y1), anchor: x1 > c ? 'start' : 'end', shift: kind === 'line' ? 0 : 0 })
  })
  return { lines, texts: out }
}

/** The ring each radial bar lies in (radii) and the angle it ends at: the largest value is the full circle. */
export function radialBars(values: number[], inner = 30, outer = 110): { r0: number; r1: number; e: number }[] {
  const band = (outer - inner) / values.length
  const gap = band * 0.1
  const bar = Math.floor(band - 2 * gap)
  const max = Math.max(...values) > 0 ? Math.max(...values) : 1
  return values.map((v, i) => ({ r0: inner + band * i + gap, r1: inner + band * i + gap + bar, e: Math.min(359.999, (v / max) * 360) }))
}
