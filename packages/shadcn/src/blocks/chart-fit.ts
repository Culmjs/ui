import type { Node } from '@culmjs/core'

// What a chart may draw (review C1): core refuses a page whose shape has more than 64 marks, whose path is over 8,000 characters or whose text is over 5,000, and a page of over 2,000 nodes. A setting that answers `ok` and then breaks the page is the fault; the limit is on what is drawn (rows times series), so the drawing is measured and the setting refuses, in words, what does not fit. The numbers below are core's own (`SHAPE_LIMITS.path`, the marks list, the text's `maxLength`, `MAX_NODES`); `__tests__/chart-table.spec.ts` compiles the largest accepted data of every chart to prove the measure is not under core's.

export const CAPS = { path: 8000, marks: 64, text: 5000, nodes: 1500 }
export type Size = { path: number; marks: number; text: number; nodes: number }

export function sizeOf(root: Node): Size {
  const s: Size = { path: 0, marks: 0, text: 0, nodes: 0 }
  const walk = (n: Node) => {
    s.nodes++
    const p = n.props as { marks?: { path?: string }[]; runs?: { text?: string }[] } | undefined
    if (p?.marks) {
      s.marks = Math.max(s.marks, p.marks.length)
      for (const m of p.marks) if (m.path) s.path = Math.max(s.path, m.path.length)
    }
    if (p?.runs) s.text = Math.max(s.text, p.runs.reduce((a, r) => a + (r.text?.length ?? 0), 0))
    n.children?.forEach(walk)
  }
  walk(root)
  return s
}

const n = (x: number) => x.toLocaleString('en-US')
/** What is over, in words (empty: it fits). */
export function overBy(s: Size): string[] {
  return [
    ...(s.path > CAPS.path ? [`a line of its drawing would be ${n(s.path)} characters long, and ${n(CAPS.path)} is the most`] : []),
    ...(s.marks > CAPS.marks ? [`one of its drawings would need ${s.marks} marks, and ${CAPS.marks} is the most`] : []),
    ...(s.text > CAPS.text ? [`its data text would be ${n(s.text)} characters long, and ${n(CAPS.text)} is the most`] : []),
    ...(s.nodes > CAPS.nodes ? [`it would be ${n(s.nodes)} parts, and ${n(CAPS.nodes)} is the most`] : []),
  ]
}

/** Measures what `build` draws for `rows` rows of the data and, when it does not fit, says what is too much and how many rows would (the same series). */
export function fitReport(rows: number, series: number, min: number, build: (rows: number) => Node): string | undefined {
  const over = overBy(sizeOf(build(rows)))
  if (!over.length) return undefined
  let fits = -1
  // the largest count that fits, found downward from the one that does not (a drawing grows with its rows)
  let lo = min - 1
  let hi = rows - 1
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (mid >= min && !overBy(sizeOf(build(mid))).length) lo = mid
    else hi = mid - 1
  }
  fits = lo
  const what = `${rows} rows of ${series === 1 ? '1 series' : `${series} series`}`
  return `${what} is too much for this chart: ${over.join('; ')}. ${fits >= min ? `Up to ${fits} rows of ${series === 1 ? '1 series' : `${series} series`} fit (shorter labels and fewer digits fit more).` : `Not even ${min} rows of ${series === 1 ? '1 series' : `${series} series`} fit: shorten the labels or give fewer series.`}`
}
