// What ui.shadcn.com drew for a radar demo (the live capture, `reference/charts/live-capture.json`, the 448 px card: the chart is 250 px square at every width from 250 px of content up), and the DOM probe that reads the kit's radar. Shared by chart-radar-widths.spec.ts (Chromium) and webkit-chart-motion.mts (WebKit): the probe is plain JS.
import { readFileSync } from 'node:fs'

const capture = JSON.parse(readFileSync(new URL('../../base/gate/reference/charts/live-capture.json', import.meta.url), 'utf8')).charts as Record<string, { card: string }>
const nums = (s: string): number[] => (s.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number)
const els = (svg: string, tag: string, cls: string) => [...svg.matchAll(new RegExp(`<${tag}\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>`, 'g'))].map((m) => m[0])
const at = (e: string, a: string) => e.match(new RegExp(`\\s${a}="([^"]*)"`))?.[1]
export type Box = [number, number, number, number] // left, top, right, bottom in the 250 square
const bbox = (pts: number[]): Box => { const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2 === 1); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
const key = (b: Box) => (b[2] - b[0]) * 1000 + (b[3] - b[1])

/** The box of an svg path of lines and circular arcs (`M`, `L`, `A`, `Z`, absolute): the arcs' own extremes, not only their ends (the centre of each arc from its ends, radius and flags, as the svg spec gives it). */
export function arcBox(d: string): Box {
  const toks = d.match(/[MLAZ]|-?\d+(?:\.\d+)?(?:e-?\d+)?/gi) ?? []
  let i = 0, cx = 0, cy = 0
  const pts: number[] = []
  const take = () => Number(toks[i++])
  while (i < toks.length) {
    const cmd = toks[i++].toUpperCase()
    if (cmd === 'M' || cmd === 'L') { cx = take(); cy = take(); pts.push(cx, cy) } else if (cmd === 'A') {
      const rx = take(); take(); take()
      const large = take(), sweep = take(), x = take(), y = take()
      const xp = (cx - x) / 2, yp = (cy - y) / 2, h2 = xp * xp + yp * yp || 1
      const coef = (large !== sweep ? 1 : -1) * Math.sqrt(Math.max(0, (rx * rx - h2) / h2))
      const ox = coef * yp + (cx + x) / 2, oy = -coef * xp + (cy + y) / 2
      const a0 = Math.atan2(cy - oy, cx - ox), a1 = Math.atan2(y - oy, x - ox), TAU = 2 * Math.PI
      const fwd = (((a1 - a0) % TAU) + TAU) % TAU // the angle covered going clockwise on screen (sweep 1)
      for (const q of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
        const t = (((q - a0) % TAU) + TAU) % TAU
        if (sweep ? t <= fwd : (TAU - t) % TAU <= (TAU - fwd) % TAU) pts.push(ox + rx * Math.cos(q), oy + rx * Math.sin(q))
      }
      cx = x; cy = y; pts.push(cx, cy)
    }
  }
  return bbox(pts)
}

export type Want = { boxes: Box[]; texts: { x: number; anchor: string }[]; customs: { x: number; anchor: string }[] }
/** The boxes of the rings, the polygons and the dots (one box over them all), and the label anchors, in the 250 square. */
/** The boxes of a radial demo: every bar and track sector, the grid's circles and the discs. */
export function expectedRadial(name: string): Want {
  const svg = capture[`${name}-448`].card.match(/<svg [^>]*recharts-surface.*?<\/svg>/s)![0]
  const boxes: Box[] = []
  for (const e of els(svg, 'path', 'recharts-radial-bar-sector')) boxes.push(arcBox(at(e, 'd')!))
  // the tracks are one colour in a row: the kit joins them into one path mark, whose box is their union
  const tracks = els(svg, 'path', 'recharts-radial-bar-background-sector').map((e) => arcBox(at(e, 'd')!))
  if (tracks.length) boxes.push([Math.min(...tracks.map((b) => b[0])), Math.min(...tracks.map((b) => b[1])), Math.max(...tracks.map((b) => b[2])), Math.max(...tracks.map((b) => b[3]))])
  for (const e of els(svg, 'circle', 'recharts-polar-grid-concentric-circle')) { const r = Number(at(e, 'r')); boxes.push([125 - r, 125 - r, 125 + r, 125 + r]) }
  return { boxes, texts: [], customs: [] }
}

/** The boxes of a radar demo: its rings, polygons and the dots, and the label anchors. */
export function expected(name: string): Want {
  const svg = capture[`${name}-448`].card.match(/<svg [^>]*recharts-surface.*?<\/svg>/s)![0]
  const boxes: Box[] = []
  for (const e of els(svg, 'path', 'recharts-polar-grid-concentric-polygon')) if (!/^M 125,125L 125,125/.test(at(e, 'd')!)) boxes.push(bbox(nums(at(e, 'd')!)))
  for (const e of els(svg, 'circle', 'recharts-polar-grid-concentric-circle')) { const r = Number(at(e, 'r')); if (r > 0) boxes.push([125 - r, 125 - r, 125 + r, 125 + r]) }
  for (const e of els(svg, 'path', 'recharts-polygon')) if (at(e, 'id')?.startsWith('recharts-radar')) boxes.push(bbox(nums(at(e, 'd')!)))
  const dots = els(svg, 'circle', 'recharts-radar-dot').map((e) => [Number(at(e, 'cx')), Number(at(e, 'cy'))])
  if (dots.length) boxes.push([Math.min(...dots.map((d) => d[0])) - 4, Math.min(...dots.map((d) => d[1])) - 4, Math.max(...dots.map((d) => d[0])) + 4, Math.max(...dots.map((d) => d[1])) + 4])
  const texts = els(svg, 'text', 'recharts-polar-angle-axis-tick-value').map((e) => ({ x: Number(at(e, 'x')), anchor: at(e, 'text-anchor')! }))
  const customs = [...svg.matchAll(/<text[^>]*font-size="13"[^>]*>/g)].map((m) => ({ x: Number(at(m[0], 'x')), anchor: at(m[0], 'text-anchor')! }))
  return { boxes, texts, customs }
}

/** Plain JS (Chromium and WebKit): the card's column, the chart's square, the boxes of its paths and its labels, relative to the square. Call after the animations are finished. */
export const RADAR_PROBE = `(() => {
  const card = document.querySelector('main > div > :nth-child(1)'), cr = card.getBoundingClientRect()
  const sv = [...card.querySelectorAll('svg')].filter((s) => s.getBoundingClientRect().width > 200)
  const q = sv[0].getBoundingClientRect()
  const hidden = (e) => { for (let a = e; a && a !== card; a = a.parentElement) if (parseFloat(getComputedStyle(a).opacity) < 0.001) return true; return false }
  const box = (e) => { const r = e.getBoundingClientRect(); return [r.left - q.left, r.top - q.top, r.right - q.left, r.bottom - q.top] }
  const texts = [...sv[0].querySelectorAll('text')].map((t) => { const r = t.getBoundingClientRect(); return { l: r.left - q.left, r: r.right - q.left, size: parseFloat(getComputedStyle(t).fontSize) * t.getScreenCTM().a } })
  const customs = [...card.querySelectorAll('p')].filter((e) => getComputedStyle(e).fontSize === '13px' && e.getBoundingClientRect().width > 0 && e.closest('details') === null && !e.closest('[class*=foot]')).filter((e) => e.getBoundingClientRect().top - q.top > -20 && e.getBoundingClientRect().top - q.top < 270).map((e) => { const r = e.getBoundingClientRect(); return { l: r.left - q.left, r: r.right - q.left } })
  return JSON.stringify({ customs, cl: cr.left + 25, cw: cr.width - 50, sq: [q.left, q.top, q.width, q.height], boxes: sv.flatMap((s) => [...s.querySelectorAll('path, circle, ellipse')].filter((p) => (p.tagName !== 'path' || (!p.getAttribute('d').startsWith('M125,125L') && p.getAttribute('d').length > 0)) && !hidden(p)).map(box)), texts })
})()`

export type Got = { customs: { l: number; r: number }[]; cl: number; cw: number; sq: Box; boxes: Box[]; texts: { l: number; r: number; size: number }[] }
/** What is wrong with the kit's radar at one card width, against the capture. */
export function problems(want: Want, got: Got, tag: string): string[] {
  const wrong: string[] = []
  if (Math.abs(got.sq[2] - 250) > 0.6 || Math.abs(got.sq[3] - 250) > 0.6) wrong.push(`${tag}: the square is ${got.sq[2]} x ${got.sq[3]}, not 250`)
  if (Math.abs(got.sq[0] - (got.cl + (got.cw - 250) / 2)) > 0.6) wrong.push(`${tag}: not centred (${got.sq[0]} in ${got.cl} + ${got.cw})`)
  const a = [...got.boxes].sort((x, y) => key(x) - key(y)), b = [...want.boxes].sort((x, y) => key(x) - key(y))
  if (a.length !== b.length) wrong.push(`${tag}: ${a.length} rings and polygons, the capture has ${b.length}`)
  else a.forEach((x, i) => { if (x.some((v, k) => Math.abs(v - b[i][k]) > 0.75)) wrong.push(`${tag}: a shape is at ${x.map((v) => v.toFixed(1))}, the capture has ${b[i].map((v) => v.toFixed(1))}`) })
  if (got.texts.length !== want.texts.length) wrong.push(`${tag}: ${got.texts.length} labels, the capture has ${want.texts.length}`)
  got.texts.forEach((t, i) => {
    const e = want.texts[i]
    if (!e) return
    const edge = e.anchor === 'start' ? t.l : e.anchor === 'end' ? t.r : (t.l + t.r) / 2
    if (Math.abs(edge - e.x) > 2.5) wrong.push(`${tag}: label ${i} anchors at ${edge.toFixed(1)}, the capture has ${e.x.toFixed(1)}`) // glyph side bearings
    if (Math.abs(t.size - 12) > 0.1) wrong.push(`${tag}: label ${i} is ${t.size}px`)
  })
  if (got.customs.length !== want.customs.length) wrong.push(`${tag}: ${got.customs.length} custom labels, the capture has ${want.customs.length}`)
  got.customs.forEach((t, i) => {
    const e = want.customs[i]
    if (!e) return
    const edge = e.anchor === 'start' ? t.l : e.anchor === 'end' ? t.r : (t.l + t.r) / 2
    if (Math.abs(edge - e.x) > 2.5) wrong.push(`${tag}: custom label ${i} hangs from ${edge.toFixed(1)}, the capture has ${e.x.toFixed(1)}`)
  })
  return wrong
}
