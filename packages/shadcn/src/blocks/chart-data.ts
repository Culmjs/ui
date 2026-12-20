// The one parser of a chart's `data` text (round 3, review C1). Whatever is typed, it answers data a chart can draw: it never throws and never returns less than the type needs. The rules, stated once:
//  - a line is `label,value[,value...]`; blank lines are dropped; cells are trimmed; a label is cut at 40 characters (an empty one is the row's number);
//  - a value that is not a number (`hello`, empty, `NaN`, `Infinity`) counts as 0; a negative value counts as 0 (these charts draw from 0; a chart that goes under it takes `signed`); a value over 1e12 is 1e12;
//  - a line with no numeric value at all (a header row, a stray word) is skipped, unless nothing else is left;
//  - a number has no thousands separator: `1,200` is two values, 1 and 200 (the setting's label says so);
//  - more rows than the type can draw are cut (`LIMITS`), more value columns than it has series (or colours) are ignored, a row with fewer values than the series is padded with 0;
//  - fewer rows than the type needs are padded with empty rows (an area needs 2, a radar 3);
//  - nothing usable at all: the block's own data.
// The setting reads back the text that was understood (`text`), so the editor shows what the chart was drawn from. A settings function cannot refuse (a throw would leave the document unchanged and tell no one), so the rule is total and the guide states it.

export type ChartType = 'area' | 'line' | 'bar' | 'pie' | 'radar' | 'radial' | 'interactive' | 'interactivepie'
export type ChartData = { labels: string[]; values: number[][] }

/** Rows and series a type draws: the marks (64 a shape), the path length (8,000) and the colours (5) bound them. */
export const LIMITS: Record<ChartType, { min: number; max: number; series: number }> = {
  area: { min: 2, max: 120, series: 5 },
  line: { min: 2, max: 120, series: 5 },
  bar: { min: 1, max: 40, series: 5 },
  pie: { min: 1, max: 12, series: 1 },
  radar: { min: 3, max: 12, series: 3 },
  radial: { min: 1, max: 8, series: 2 }, // two for the stacked bar of radial-stacked (one category, two values); the other radials draw the first
  interactive: { min: 2, max: 120, series: 2 },
  interactivepie: { min: 2, max: 6, series: 1 },
}
const MAX_VALUE = 1e12
const MAX_LABEL = 40

export const serialise = (d: ChartData): string => d.labels.map((l, i) => [l, ...d.values.map((v) => v[i])].join(',')).join('\n')

/** What the guide says of the setting, one sentence for every chart. */
export const DATA_RULE = 'One row per line: label, then a number per series, separated by commas (no thousands separator: `1,200` is two values). A value that is not a number, or is negative, counts as 0; a line with no number is skipped; rows and series over what the chart can draw are cut and missing ones padded with 0. The setting reads back what was understood.'

export function parseData(text: string, type: ChartType, fallback: ChartData, signed = false, seriesOf?: number): { data: ChartData; text: string; notes: string[] } {
  const lim = LIMITS[type]
  const notes: string[] = []
  const rows: { label: string; cells: number[]; numeric: number }[] = []
  for (const raw of String(text ?? '').slice(0, 200_000).split(/\r\n|\r|\n/)) {
    const cells = raw.split(',').map((c) => c.trim())
    if (cells.every((c) => c === '')) continue
    // eslint-disable-next-line no-control-regex
    const label = cells[0].replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, MAX_LABEL).trim()
    let numeric = 0
    const vals = cells.slice(1).map((c) => {
      const v = c === '' ? NaN : Number(c)
      if (!Number.isFinite(v)) return 0
      numeric++
      return v < 0 ? (signed ? Math.max(v, -MAX_VALUE) : 0) : Math.min(v, MAX_VALUE)
    })
    rows.push({ label, cells: vals, numeric })
  }
  let kept = rows.filter((r) => r.numeric > 0)
  if (kept.length < rows.length) notes.push(`${rows.length - kept.length} line(s) with no number skipped`)
  if (!kept.length) return { data: fallback, text: serialise(fallback), notes: ['nothing usable: the chart keeps its own data'] }
  if (kept.length > lim.max) { notes.push(`rows cut to ${lim.max}`); kept = kept.slice(0, lim.max) }
  const series = Math.min(seriesOf ?? lim.series, Math.max(...kept.map((r) => r.cells.length)))
  const labels = kept.map((r, i) => r.label || String(i + 1))
  const values = Array.from({ length: series }, (_, k) => kept.map((r) => r.cells[k] ?? 0))
  while (labels.length < lim.min) { labels.push(String(labels.length + 1)); values.forEach((v) => v.push(0)) } // numbered, so that what is read back is read again the same
  const data = { labels, values }
  return { data, text: serialise(data), notes }
}
