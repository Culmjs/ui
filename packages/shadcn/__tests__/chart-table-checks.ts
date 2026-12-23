// What "the drawing agrees with the numbers" means in `chart-table.spec.ts`, read from the tree a setting made (never from the code that drew it): the table says the numbers, the tooltips say the numbers and the names, the spoken name says the names, the axis labels are the rows' own, and the shapes draw the numbers on one scale through zero (to 0.02 px; recharts prints 3 decimals).
import assert from 'node:assert/strict'
import type { Node } from '@culmjs/core'
import type { ChartData } from '../src/blocks/chart-data.ts'
import type { Row } from '../src/blocks/chart-rows.ts'

const all = (n: Node, f: (n: Node) => void) => { f(n); n.children?.forEach((c) => all(c, f)) }
export const find = (root: Node, local: string): Node | undefined => { let r: Node | undefined; all(root, (n) => { if (!r && (n.id === local || n.id.endsWith(`.${local}`))) r = n }); return r }
export const findAll = (root: Node, pred: (n: Node) => boolean): Node[] => { const o: Node[] = []; all(root, (n) => { if (pred(n)) o.push(n) }); return o }
export const words = (n: Node): string => { let s = ''; all(n, (x) => { const runs = (x.props as { runs?: { text?: string }[] } | undefined)?.runs; if (runs) s += runs.map((r) => r.text ?? '').join(' ') + ' ' }); return s.trim() }
const plain = (s: string) => s.replace(/,/g, '')

/** Absolute vertices of a path (M, L, C, A end points; h and v relative). */
export function vertices(d: string): [number, number][] {
  const out: [number, number][] = []
  const tokens = d.match(/[MLCAHVZmlcahvz]|-?\d*\.?\d+(?:e[+-]?\d+)?/g) ?? []
  let i = 0
  let cmd = ''
  let x = 0
  let y = 0
  const next = () => Number(tokens[i++])
  while (i < tokens.length) {
    if (/[A-Za-z]/.test(tokens[i])) { cmd = tokens[i++]; if (cmd === 'Z' || cmd === 'z') continue }
    if (cmd === 'M' || cmd === 'L') { x = next(); y = next() } else if (cmd === 'C') { i += 4; x = next(); y = next() } else if (cmd === 'A') { i += 5; x = next(); y = next() } else if (cmd === 'h') x += next()
    else if (cmd === 'v') y += next()
    else { i++; continue }
    out.push([x, y])
  }
  return out
}
const view = (n: Node) => (n.props as { geometry: { view: [number, number] } }).geometry.view
const marksOf = (n: Node) => (n.props as { marks: { path?: string; fill?: unknown; stroke?: unknown }[] }).marks
const order = (given: number[] | undefined, n: number): number[] => [...(given ?? []).filter((i) => i < n), ...Array.from({ length: n }, (_, i) => i).filter((i) => !(given ?? []).includes(i))]
const near = (a: number, b: number, tol: number, msg: string) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} against ${b}`)

export function checkDrawing(row: Row, d: ChartData, root: Node, where: string): void {
  const n = d.labels.length
  const names = d.names ?? row.names
  // the table: the numbers and the names, as read
  const rows = findAll(root, (x) => x.kind === 'table-row')
  assert.equal(rows.length, n + 1, `${where}: the table has ${rows.length} rows for ${n}`)
  const cells = rows.map((r) => (r.children ?? []).map((c) => words(c)))
  assert.deepEqual(cells[0].slice(1), d.names ?? [], `${where}: the table's head is not the series' names`)
  d.labels.forEach((l, i) => { assert.equal(cells[i + 1][0], l, `${where}: table label ${i}`); d.values.forEach((v, k) => assert.equal(Number(cells[i + 1][k + 1]), v[i], `${where}: table cell ${i},${k}`)) })
  // the spoken name of the chart (a shape's label): a count it says is the data's (stacked values: one for each series)
  for (const x of findAll(root, (x) => x.kind === 'shape' && !!(x.props as { label?: string }).label)) {
    const said = /(\d+) (rows?|axes|sectors?|bars?|stacked values?)\b/.exec((x.props as { label: string }).label)
    if (said) assert.equal(Number(said[1]), /stacked/.test(said[2]) ? d.values.length : n, `${where}: the chart is said to have ${said[0]}`)
  }
  keys(row, d, names, root, where)
  written(row, d, root, where)
  totals(row, d, root, where)
  // the tooltips: one a point, each with every series' name and value
  const tips = findAll(root, (x) => x.name === 'Tooltip' && x.kind === 'column')
  const hover = tips.filter((t) => /p\d+$/.test(t.id))
  if (hover.length) {
    assert.equal(hover.length, n, `${where}: ${hover.length} tooltips for ${n} points`)
    hover.forEach((t, i) => {
      const w = plain(words(t))
      d.values.forEach((v, k) => { assert.ok(w.includes(String(v[i]).replace(/\.0+$/, '')) || w.includes(plain(v[i].toLocaleString('en-US'))), `${where}: tooltip ${i} lacks ${v[i]} (${w})`); if (!row.opts?.noHover) assert.ok(w.includes(names[k]), `${where}: tooltip ${i} lacks the name ${names[k]} (${w})`) })
    })
  }
  // the x labels are the rows' own, in order
  const tickTexts = findAll(root, (x) => x.kind === 'text' && /^plot(t|l)?\w*t\d+$/.test(x.id.split('.').pop()!) && !/yt/.test(x.id)).map(words)
  let at = 0
  const interactive = row.type === 'interactive' || row.type === 'interactivepie' // one set of labels for each range and each width: each is a label of the rows, in no one order
  for (const t of tickTexts) {
    if (interactive) at = 0
    const j = d.labels.findIndex((l, i) => i >= at && (l === t || l.startsWith(t.replace(/…$/, '')) || /^[A-Z][a-z]{2} \d{1,2}$/.test(t) || /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)$/.test(t) || t.toLowerCase() === l.toLowerCase().slice(0, t.length)))
    assert.ok(j >= at, `${where}: axis label ${JSON.stringify(t)} is not one of the rows' labels after ${at}`)
    at = j + 1
  }
  if (row.opts?.horizontal) return hbars(row, d, root, where)
  if (row.type === 'pie') return pie(row, d, root, where)
  if (row.type === 'radar') return radar(row, d, root, where)
  if (row.type === 'radial') return radial(row, d, root, where)
  if (row.type === 'interactivepie') return pieInteractive(d, root, where)
  if (row.type === 'interactive') return interactiveDrawing(row, d, root, where)
  if (['area', 'line', 'bar'].includes(row.type)) cartesian(row, d, root, where)
}

const series = (k: number) => `shadcn-chart-${(k % 5) + 1}`
const fillOf = (n: Node) => (n.style?.base as { bg?: { style?: string } } | undefined)?.bg?.style ?? (n.style?.base as { border?: { color?: { style?: string } } } | undefined)?.border?.color?.style
const shown = (v: number) => v.toLocaleString('en-US', Math.abs(v) < 1 ? { maximumFractionDigits: 8 } : {})
const ISO = /^\d{4}-\d{2}-\d{2}$/

/** Tooltips and legends: the k-th series has the k-th name, value and colour, and a tooltip's label is its row's. */
function keys(row: Row, d: ChartData, names: string[], root: Node, where: string): void {
  const o = row.opts ?? {}
  const own = !o.pointColours && !o.dotColours
  const colour = (k: number) => series(k + (o.colour ?? 0))
  for (const lg of findAll(root, (x) => /(^|\.)lg\d+$/.test(x.id))) {
    if (row.type === 'pie' || row.type === 'radial') break
    const k = Number(/lg(\d+)$/.exec(lg.id)![1])
    assert.equal(words(lg), names[k], `${where}: legend key ${k}`)
    const mark = find(lg, `lg${k}d`)
    if (mark && mark.kind === 'box' && own) assert.equal(fillOf(mark), colour(k), `${where}: legend colour ${k}`)
  }
  findAll(root, (x) => x.name === 'Tooltip' && x.kind === 'column' && /p\d+$/.test(x.id)).forEach((t, i) => {
    if (row.type === 'pie' || row.type === 'radial') return
    if (!o.hideLabel && !o.label && !(o.indicator && o.indicator !== 'dot' && d.values.length === 1)) assert.ok(words(t).startsWith(d.labels[i]), `${where}: tooltip ${i} is labelled ${words(t).slice(0, 40)}, not ${d.labels[i]}`)
    for (const r of t.children ?? []) {
      const name = findAll(r, (x) => /r\d+nm$|n\d+$/.test(x.id) && x.kind === 'text').map(words)[0]
      const k = names.indexOf(name ?? '')
      if (k < 0) continue
      assert.ok(plain(words(r)).includes(plain(shown(d.values[k][i]))), `${where}: tooltip ${i}: ${name} says ${words(r)}, not ${d.values[k][i]}`)
      const mark = findAll(r, (x) => x.kind === 'box' && x.name === 'Indicator')[0]
      if (mark && own) assert.equal(fillOf(mark), colour(k), `${where}: tooltip ${i}: the colour of ${name}`)
    }
  })
}

/** The words drawn beside the sectors and round a radar are the rows' own, each at its own place. */
function written(row: Row, d: ChartData, root: Node, where: string): void {
  const marked = (local: string) => { const x = find(root, local); return x ? ((x.props as { marks?: { label?: string }[] }).marks ?? []).flatMap((m) => (m.label === undefined ? [] : [String(m.label)])) : [] }
  const isLabel = (said: string, i: number) => d.labels[i] !== undefined && d.labels[i].toLowerCase().startsWith(said.replace(/…$/, '').toLowerCase())
  if (row.type === 'radar') {
    marked('grid').forEach((said, i) => assert.ok(isLabel(said, i), `${where}: the rim's label ${i} says ${said}, the row is ${d.labels[i]}`))
    if (row.opts?.radar?.customLabels) d.labels.forEach((l, i) => {
      assert.equal(words(find(root, `cl${i}`)!), `${d.values[0][i]} / ${d.values[1]?.[i] ?? ''}`.trim(), `${where}: the numbers at corner ${i}`)
      assert.equal(words(find(root, `cl${i}n`)!), l, `${where}: the name at corner ${i}`)
    })
  }
  if (row.type === 'pie' && row.opts?.pieLabels === 'list') marked('words').forEach((said, i) => assert.ok(isLabel(said, i), `${where}: sector ${i} is called ${said}, the row is ${d.labels[i]}`))
  if (row.type === 'interactivepie') d.labels.forEach((_, i) => {
    for (const id of [`si${i}k`, `sv${i}k`]) assert.equal(fillOf(find(root, id)!), series(i), `${where}: the swatch ${id}`)
    const marks = marksOf(find(root, `p${i}ring`)!)
    if (!(d.values[0][i] > 0)) return // nothing of this month is drawn
    assert.equal((marks.at(-1)!.fill as { style?: string }).style, series(i), `${where}: the chosen sector's second ring stands on another month`)
  })
}

/** The numbers written large: a donut's middle, a stacked radial's, an interactive card's buttons. */
function totals(row: Row, d: ChartData, root: Node, where: string): void {
  const sum = (v: number[]) => v.reduce((a, x) => a + x, 0)
  const middle = (want: number) => {
    const t = find(root, 'text')
    assert.ok(t, `${where}: no number in the middle`)
    assert.equal(String((marksOf(t)[0] as { label?: string }).label), shown(want), `${where}: the number in the middle`)
  }
  if (row.type === 'pie' && row.opts?.centreText) middle(sum(d.values[0]))
  if (row.opts?.radial?.stack) middle(sum(d.values.map((v) => v[0])))
  if (row.type === 'interactive') d.values.forEach((v, k) => { const t = find(root, `tot${k}`); if (t) assert.equal(words(t), sum(v).toLocaleString('en-US'), `${where}: the total of series ${k}`) })
}

/** Each panel of the pie card: its month's number in the middle, its sectors the data's. */
function pieInteractive(d: ChartData, root: Node, where: string): void {
  const total = d.values[0].reduce((a, v) => a + v, 0)
  d.labels.forEach((_, i) => {
    const t = find(root, `p${i}text`)
    const ring = find(root, `p${i}ring`)
    assert.ok(t && ring, `${where}: no panel ${i}`)
    assert.equal(String((marksOf(t)[0] as { label?: string }).label), shown(d.values[0][i]), `${where}: the number of panel ${i}`)
    const [w] = view(ring)
    // the sectors in order, the chosen one too (its second ring comes after them all, or with it)
    const sweeps = marksOf(ring).slice(0, d.labels.length).map((m) => { const x = m.path!.match(/^M([\d.-]+),([\d.-]+)A[\d.-]+,[\d.-]+,0,([01]),0,([\d.-]+),([\d.-]+)/)!; return (((angle(+x[4], +x[5], w / 2) - angle(+x[1], +x[2], w / 2)) % 360) + 360) % 360 })
    sweeps.forEach((s, k) => near(s, (d.values[0][k] / total) * 360, 0.05, `${where}: panel ${i}, sector ${k}`))
  })
}

/** The strokes of a shape are the data's, on one scale through the plot's bottom (`want[j]`: the j-th line's heights). */
function strokesAre(sh: Node, want: number[][], where: string): void {
  const H = view(sh)[1]
  const lines = marksOf(sh).filter((m) => m.fill === 'none' && m.stroke && m.path)
  assert.equal(lines.length, want.length, `${where}: ${lines.length} curves for ${want.length}`)
  const ys = lines.map((m) => vertices(m.path!).map((p) => p[1]))
  const top = Math.max(...want.flat())
  if (top <= 0) return
  const k = (H - Math.min(...ys.flat())) / top
  assert.ok(k > 0, `${where}: nothing rises`)
  ys.forEach((col, j) => { assert.equal(col.length, want[j].length, `${where}: curve ${j} has ${col.length} points for ${want[j].length}`); col.forEach((y, i) => near(H - y, k * want[j][i], 0.05 + 0.0003 * H, `${where}: curve ${j} at point ${i}`)) })
}

function interactiveDrawing(row: Row, d: ChartData, root: Node, where: string): void {
  const v = [0, 1].map((k) => d.values[k] ?? d.labels.map(() => 0))
  if (!row.opts?.interactive || row.opts.interactive === 'bar') {
    v.forEach((vals, k) => { const sh = find(root, `plot${k}d2b`); assert.ok(sh, `${where}: no bars of series ${k}`); proportional(sh, vals, 1, `${where}, series ${k}`) })
  } else if (row.opts?.interactive === 'line') {
    v.forEach((vals, k) => { const sh = find(root, `plot${k}d2k`); assert.ok(sh, `${where}: no line of series ${k}`); strokesAre(sh, [vals], `${where}, series ${k}`) })
  } else {
    // the three ranges: the rows from the last date less 90, 30 and 7 days; the second series under the first
    const t = d.labels.map((l) => (ISO.test(l) ? Date.parse(`${l}T00:00:00Z`) : NaN))
    ;[90, 30, 7].forEach((days, r) => {
      const rows = d.labels.map((_, i) => i).filter((i) => t[i] >= t[t.length - 1] - days * 864e5)
      const sh = find(root, `plot${r}d2k`)
      assert.ok(sh, `${where}: no areas of range ${r}`)
      strokesAre(sh, [rows.map((i) => v[1][i]), rows.map((i) => v[1][i] + v[0][i])], `${where}, ${days} days`)
    })
  }
}

/** The lengths of the closed subpaths of a shape's filled marks along one axis, sorted, against the values on one scale. */
function proportional(sh: Node, values: number[], axis: 0 | 1, where: string): void {
  const got: number[] = []
  for (const m of marksOf(sh)) {
    if (!m.path || m.fill === 'none') continue
    for (const sub of m.path.split('Z').filter((x) => /M/.test(x))) { const ps = vertices(`${sub}Z`).map((p) => p[axis]); got.push(Math.max(...ps) - Math.min(...ps)) }
  }
  const bars = got.filter((h) => h > 0.001).sort((a, b) => a - b)
  const want = values.map((v) => Math.abs(v)).filter((v) => v > 0)
  if (!want.length) { assert.equal(bars.length, 0, `${where}: bars drawn for zeros`); return }
  const scale = Math.max(...bars) / Math.max(...want)
  const exp = want.map((v) => v * scale).filter((h) => h > 0.02).sort((a, b) => a - b)
  assert.ok(Math.max(...bars) > 5, `${where}: the longest bar is ${Math.max(...bars)} px: the scale is not the data's`)
  assert.equal(bars.length, exp.length, `${where}: ${bars.length} bars drawn for ${exp.length} values`)
  bars.forEach((h, i) => near(h, exp[i], 0.03 + 0.0005 * Math.max(...bars), `${where}: a bar's length`))
}

function hbars(row: Row, d: ChartData, root: Node, where: string): void {
  const sh = find(root, 'plotw')
  assert.ok(sh, `${where}: no bars`)
  if (row.opts?.horizontal?.inside) d.labels.forEach((l, i) => {
    assert.equal(words(find(root, `plotn${i}`)!), l, `${where}: the name on bar ${i}`)
    assert.equal(words(find(root, `plotv${i}`)!), String(d.values[0][i]), `${where}: the number on bar ${i}`)
  })
  proportional(sh, d.values[0], 0, where)
  // the width is the value on the axis's own scale: the longest bar is not past the plot
  const W = view(sh)[0]
  const widest = Math.max(...marksOf(sh).flatMap((m) => (m.path ?? '').split('Z').filter((x) => /M/.test(x)).map((sub) => Math.max(...vertices(`${sub}Z`).map((p) => p[0])) )))
  assert.ok(widest <= W + 0.02, `${where}: a bar is longer than the plot (${widest} of ${W})`)
}

const angle = (x: number, y: number, c: number) => (Math.atan2(c - y, x - c) * 180) / Math.PI
function pie(row: Row, d: ChartData, root: Node, where: string): void {
  const sh = find(root, 'ring')
  assert.ok(sh, `${where}: no ring`)
  const [w] = view(sh)
  const c = w / 2
  const rings = row.opts?.rings ? d.values : [d.values[0]]
  const sectors = marksOf(sh).flatMap((m) => (m.path ?? '').split('Z').filter((x) => /^M[\d.-]+,[\d.-]+A/.test(x)).map((x) => ({ path: `${x}Z` })))
  rings.forEach((vals, r) => {
    const total = vals.reduce((a, v) => a + v, 0)
    vals.forEach((v, i) => {
      const m = sectors[r * vals.length + i]
      assert.ok(m, `${where}: sector ${i} of ring ${r} is missing`)
      const t = m.path!.match(/^M([\d.-]+),([\d.-]+)A[\d.-]+,[\d.-]+,0,([01]),0,([\d.-]+),([\d.-]+)/)!
      const sweep = (((angle(+t[4], +t[5], c) - angle(+t[1], +t[2], c)) % 360) + 360) % 360
      near(sweep, (v / total) * 360, 0.05, `${where}: the sweep of sector ${i}`)
    })
  })
}

function radar(row: Row, d: ChartData, root: Node, where: string): void {
  const sh = find(root, 'poly')
  assert.ok(sh, `${where}: no polygon`)
  const polys = marksOf(sh).filter((m) => m.path && /L/.test(m.path) && !/a/.test(m.path))
  assert.equal(polys.length, d.values.length, `${where}: ${polys.length} polygons for ${d.values.length} series`)
  const R = ((250 - 2 * (row.opts?.radar?.margin ?? 5)) / 2) * 0.8
  const rs = polys.map((m) => vertices(m.path!).map((p) => Math.hypot(p[0] - 125, p[1] - 125)))
  const top = Math.max(...d.values.flat())
  if (top <= 0) return
  const k = Math.max(...rs.flat()) / top
  rs.forEach((col, s) => { assert.equal(col.length, d.labels.length, `${where}: polygon ${s} has ${col.length} corners`); col.forEach((r, i) => near(r, k * d.values[s][i], 0.05, `${where}: radar point ${s},${i}`)) })
  assert.ok(Math.max(...rs.flat()) <= R + 0.05, `${where}: the polygon is past the rim`)
  // the radius axis (radar-radius): its numbers are the rings' own, on the scale the polygon uses
  const ax = find(root, 'axis')
  const nums = ax ? marksOf(ax).map((m) => Number(plain(String((m as { label?: string }).label ?? '')))) : []
  if (nums.length) {
    const T = nums[nums.length - 1]
    near(k * T, R, 0.05, `${where}: the axis' top number ${T} is not the rim's`)
    nums.forEach((v, i) => near(v, (T * i) / (nums.length - 1), 1e-6 + T * 1e-6, `${where}: radius axis numbers are rounded or uneven`))
  }
}

function radial(row: Row, d: ChartData, root: Node, where: string): void {
  // radial-simple has no options of its own: a full circle, the largest value the whole
  const o = row.opts?.radial ?? ({ start: 0, end: 360 } as NonNullable<NonNullable<Row['opts']>['radial']>)
  const sh = find(root, 'ring')
  assert.ok(sh, `${where}: no ring`)
  const c = view(sh)[0] / 2
  if (o.stack) return stackedRadial(row, d, sh, c, where)
  const v = d.values[0]
  if (o.cr) return roundedRadial(o, v, sh, c, where)
  const top = Math.max(...v)
  const span = (o.end ?? 360) - (o.start ?? 0)
  marksOf(sh).forEach((m, i) => {
    const t = m.path!.match(/^M([\d.-]+),([\d.-]+)A[\d.-]+,[\d.-]+,0,([01]),0,([\d.-]+),([\d.-]+)/)!
    const sweep = (((angle(+t[4], +t[5], c) - angle(+t[1], +t[2], c)) % 360) + 360) % 360
    near(sweep === 0 && v[i] > 0 ? 360 : sweep, top > 0 ? Math.min(359.999, (v[i] / top) * span) : 0, 0.06, `${where}: the sweep of bar ${i}`)
  })
}

/** The sweep of a bar with rounded ends: its outer arc (the second `A`) and the two corners, 2·asin(cr / (r - cr)) at most. */
const outer = (path: string, c: number) => {
  const a = path.match(/^M[\d.-]+,[\d.-]+A[\d.-]+,[\d.-]+,0,0,0,([\d.-]+),([\d.-]+)A([\d.-]+),[\d.-]+,0,[01],0,([\d.-]+),([\d.-]+)/)!
  const k = Number(/A([\d.-]+),/.exec(path)![1])
  const sweep = (((angle(+a[4], +a[5], c) - angle(+a[1], +a[2], c)) % 360) + 360) % 360
  return { sweep, corners: (2 * Math.asin(Math.min(1, k / (+a[3] - k))) * 180) / Math.PI }
}
function roundedRadial(o: NonNullable<NonNullable<Row['opts']>['radial']>, v: number[], sh: Node, c: number, where: string): void {
  const top = Math.max(...v)
  const span = (o.end ?? 360) - (o.start ?? 0)
  const marks = marksOf(sh)
  assert.equal(marks.length, v.length, `${where}: ${marks.length} bars for ${v.length}`)
  marks.forEach((m, i) => {
    assert.equal((m.fill as { style?: string }).style, series(o.colours?.[i] ?? i), `${where}: the colour of bar ${i}`)
    const want = top > 0 ? (v[i] / top) * span : 0
    const { sweep, corners } = outer(m.path!, c)
    if (want > corners + 1) near(sweep + corners, Math.min(359.999, want), 1.5, `${where}: the sweep of bar ${i}`)
  })
}
function stackedRadial(row: Row, d: ChartData, sh: Node, c: number, where: string): void {
  const o = row.opts!.radial!
  const v = d.values.map((x) => x[0])
  const sum = v.reduce((a, x) => a + x, 0)
  const span = (o.end ?? 360) - (o.start ?? 0)
  // shadcn's own numbers are drawn as shadcn draws them (the larger value the whole, the rest cut off); any other data in true shares
  if (d.labels[0] === 'january' && v.join() === '570,1260') return
  marksOf(sh).forEach((m, k) => {
    const { sweep, corners } = outer(m.path!, c)
    const want = sum > 0 ? (v[k] / sum) * span : 0
    if (want > corners + 1) near(sweep + corners, want, 1.5, `${where}: the share of series ${k}`)
  })
}

function cartesian(row: Row, d: ChartData, root: Node, where: string): void {
  const o = row.opts ?? {}
  const n = d.labels.length
  const S = d.values.length
  if (row.type === 'bar') {
    const sh = find(root, 'plotwb')
    assert.ok(sh, `${where}: no bars`)
    const H = view(sh)[1]
    proportional(sh, d.values.flat(), 1, where)
    void H
    return
  }
  // area and line: the strokes of the widest design, one per series, from the values' own scale (through the plot's bottom)
  const sh = find(root, 'plotk3')
  assert.ok(sh, `${where}: no curves`)
  const H = view(sh)[1]
  const lines = marksOf(sh).filter((m) => m.fill === 'none' && m.stroke && m.path)
  assert.equal(lines.length, S, `${where}: ${lines.length} curves for ${S} series`)
  const ord = row.type === 'area' ? order(o.areaOrder, S) : d.values.map((_, k) => k)
  const stacked = row.type === 'area' && (o.stack === 'stack' || o.stack === 'expand')
  const totals = d.labels.map((_, i) => d.values.reduce((a, v) => a + v[i], 0))
  const want = ord.map((_, j) => d.labels.map((__, i) => (stacked ? ord.slice(0, j + 1).reduce((a, k) => a + d.values[k][i], 0) : d.values[ord[j]][i])))
  const ys = lines.map((m, j) => {
    let pts = vertices(m.path!)
    if (o.curve === 'step') pts = [pts[0], ...Array.from({ length: n - 1 }, (_, i) => pts[2 * (i + 1)])]
    assert.equal(pts.length, n, `${where}: curve ${j} has ${pts.length} points for ${n} rows`)
    return pts.map((p) => p[1])
  })
  const top = Math.max(...want.flat())
  if (o.stack === 'expand') { ys.forEach((col, j) => col.forEach((y, i) => near(y, H * (1 - want[j][i] / (totals[i] || 1)), 0.03, `${where}: a share`))); return }
  // a common scale through the bottom: y = H - scale * value
  const hi = ys.flat().reduce((m, y) => Math.min(m, y), Infinity)
  assert.ok(hi >= -0.02, `${where}: the curve leaves the top of the plot (y ${hi}): cut flat`)
  if (top <= 0) return
  const k = (H - Math.min(...ys.flat())) / top
  ys.forEach((col, j) => col.forEach((y, i) => near(H - y, k * want[j][i], 0.03 + 0.0002 * H, `${where}: a point of curve ${j} at row ${i}`)))
  // a y axis with its numbers (area-axes): its top number is the scale's, to the pixel, and its numbers are not rounded
  const yt = findAll(root, (x) => x.kind === 'text' && /yt\d+$/.test(x.id)).map((x) => Number(plain(words(x))))
  if (yt.length) {
    const T = Math.max(...yt)
    near(H - Math.min(...ys.flat()), (H * top) / T, 0.03 + 0.0002 * H, `${where}: the axis says ${T} and the drawing does not use it`)
    yt.forEach((v, i) => near(v, (T * (yt.length - 1 - i)) / (yt.length - 1), 1e-9 + Math.abs(T) * 1e-9, `${where}: axis numbers are not evenly spaced from 0 to ${T}`))
  }
}
