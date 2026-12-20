// The one reader of a chart's `data` text (review C1, I5, I6). What it takes, what it refuses, stated once:
//  - a line is `label`, then one number per series. Cells are separated by tabs (a spreadsheet), semicolons or commas (the first of these a line has outside quotes: tab, then semicolon, then comma); "quoted" cells may hold the separator; blank lines are dropped;
//  - a first line whose cells after the label are all words is the header: the series' names. Without one the chart's own names stand (`Series 3` for a third);
//  - a number may carry $ € £ ¥ or a % sign (the number as written, 12% is 12), a minus (or brackets), thousands as `1,200` (quoted, or with another separator between cells), `1 200`, `1'200` or `1.200,5`, and a decimal comma (`12,5`) where it is plain; `1,200` between semicolons could be 1.2 or 1200 and is refused;
//  - refused, with the line and the reason (nothing is replaced by the chart's own numbers, nothing is drawn from a guess): a cell that is not a number or is missing, a number under 0 on a chart that draws from 0, a value over 1e12, rows or series under or over what the chart draws, and (a pie) all zeros;
//  - a label is cut at 40 characters with an ellipsis; an empty one is the row's number.
// A settings function that throws refuses the change in plain words (core reports the message and leaves the document as it was); `readData` never throws and answers the reason.

export type ChartType = 'area' | 'line' | 'bar' | 'pie' | 'radar' | 'radial' | 'interactive' | 'interactivepie'
export type ChartData = { labels: string[]; values: number[][]; /** the series' names: the header row's, or the chart's own */ names?: string[] }
/** What a chart can draw: rows and series (inclusive), whether it draws under 0, whether the values must have a sum (a pie). */
export type Bounds = { rows: [number, number]; series: [number, number]; signed?: boolean; positive?: boolean }

/** Rows and series a type draws by default; a row of the table narrows them (`boundsOf`). The path length (8,000), the marks (64 a shape) and the text (5,000) bound what is drawn: `chart-fit.ts` measures the drawing and refuses what does not fit. */
export const LIMITS: Record<ChartType, { min: number; max: number; series: number }> = {
  area: { min: 2, max: 120, series: 5 },
  line: { min: 2, max: 120, series: 5 },
  bar: { min: 1, max: 40, series: 5 },
  pie: { min: 1, max: 12, series: 1 },
  radar: { min: 3, max: 12, series: 3 },
  radial: { min: 1, max: 8, series: 1 },
  interactive: { min: 2, max: 120, series: 2 },
  interactivepie: { min: 2, max: 6, series: 1 },
}
const MAX_VALUE = 1e12
const MAX_LABEL = 40
const MAX_TEXT = 200_000

const quote = (s: string) => (/[",;\t\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
/** The text a chart is drawn from, as it is read back: the header row of the series' names, then a line a row. */
export const serialise = (d: ChartData): string => [['label', ...d.values.map((_, k) => d.names?.[k] ?? `Series ${k + 1}`)].map(quote).join(','), ...d.labels.map((l, i) => [quote(l), ...d.values.map((v) => String(v[i]))].join(','))].join('\n')

/** What the guide says of the setting, one sentence for every chart. */
export const DATA_RULE = 'One row a line: a label, then a number per series; a first line of words names the series. Taken: commas, semicolons or tabs; "quoted" cells; $ € £ %; 1,200 or 1 200 or 1.200,5; 12,5. Refused with the line: a cell that is not a number or is missing, a negative on a chart from 0, too many or too few rows or series.'

/** A cell of a line: split at `sep`, outside double quotes (`""` is a quote inside). */
function cellsOf(line: string, sep: string): { text: string; quoted: boolean }[] {
  const out: { text: string; quoted: boolean }[] = []
  let cur = ''
  let quoted = false
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQ) {
      if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++ } else inQ = false } else cur += ch
    } else if (ch === '"' && cur.trim() === '') { inQ = true; quoted = true; cur = '' } else if (ch === sep) { out.push({ text: cur, quoted }); cur = ''; quoted = false } else cur += ch
  }
  out.push({ text: cur, quoted })
  return out
}

/** A number as it is written, or the reason it cannot be read. `comma`: the cells are separated by commas, so a comma inside one (quoted) is a thousands separator. */
export function readNumber(raw: string, comma: boolean): { v: number } | { why: string } {
  let s = raw.replace(/[\u00a0\u2009\u202f]/g, ' ').trim()
  let neg = false
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1).trim() }
  s = s.replace(/[−–—]/g, '-').replace(/[$€£¥₹%]/g, '').trim()
  if (s.startsWith('-')) { neg = !neg; s = s.slice(1).trim() } else if (s.startsWith('+')) s = s.slice(1).trim()
  if (/^\d{1,3}( \d{3})+([.,]\d+)?$/.test(s) || /^\d{1,3}('\d{3})+([.,]\d+)?$/.test(s)) s = s.replace(/[ ']/g, '')
  if (!/^(\d[\d.,]*|[.,]\d+)(e[+-]?\d+)?$/i.test(s)) return { why: 'is not a number' }
  const [mant, exp = ''] = s.split(/(?=e)/i)
  let m = mant
  const dots = (m.match(/\./g) ?? []).length
  const commas = (m.match(/,/g) ?? []).length
  const groups = (sep: string) => new RegExp(`^\\d{1,3}(${sep}\\d{3})+`).test(m)
  if (dots && commas) {
    const decimalComma = m.lastIndexOf(',') > m.lastIndexOf('.')
    const th = decimalComma ? '\\.' : ','
    if (!new RegExp(`^\\d{1,3}(${th}\\d{3})+([${decimalComma ? ',' : '.'}]\\d+)?$`).test(m)) return { why: 'mixes thousands separators and decimals in a way that cannot be read' }
    m = decimalComma ? m.replace(/\./g, '').replace(',', '.') : m.replace(/,/g, '')
  } else if (commas > 1) {
    if (!/^\d{1,3}(,\d{3})+$/.test(m)) return { why: 'has commas that are not thousands separators' }
    m = m.replace(/,/g, '')
  } else if (commas === 1) {
    if (/^\d{1,3},\d{3}$/.test(m)) {
      if (!comma) return { why: 'could be a decimal (1.2) or a thousand (1200): write one of them' }
      m = m.replace(',', '')
    } else m = m.replace(',', '.')
  } else if (dots > 1) {
    if (!groups('\\.') || !/^\d{1,3}(\.\d{3})+$/.test(m)) return { why: 'has dots that are not thousands separators' }
    m = m.replace(/\./g, '')
  }
  const v = Number(m + exp) * (neg ? -1 : 1)
  if (!Number.isFinite(v)) return { why: 'is not a finite number' }
  if (Math.abs(v) > MAX_VALUE) return { why: `is over ${MAX_VALUE.toLocaleString('en-US')}` }
  return { v }
}

type Cell = { text: string; quoted: boolean }
const stripEnd = (cs: Cell[]) => { const o = cs.slice(); while (o.length > 1 && o[o.length - 1].text.trim() === '') o.pop(); return o }
const LOOKS_NUMERIC = /^[\s$€£¥₹+\-−(]*[\d.,\s']+(e[+-]?\d+)?[%)]*\s*$/i
const noQuotes = (line: string) => line.replace(/"(?:[^"]|"")*"/g, '')
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
// eslint-disable-next-line no-control-regex
const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()
const plural = (n: number, w: string) => (w === 'series' ? `${n} series` : `${n} ${w}${n === 1 ? '' : 's'}`)

/** Reads `text` for a chart that draws `b`. `names`: the chart's own series names, used where the text has no header row. */
export function readData(text: string, b: Bounds, names: string[]): { ok: true; data: ChartData; text: string } | { ok: false; error: string } {
  const bad = (error: string) => ({ ok: false as const, error })
  const src = String(text ?? '')
  if (src.length > MAX_TEXT) return bad(`The data is ${src.length.toLocaleString('en-US')} characters; at most ${MAX_TEXT.toLocaleString('en-US')} are read. Send fewer rows.`)
  const lines = src.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).map((raw, i) => ({ raw, n: i + 1 })).filter((l) => l.raw.trim() !== '' && !/^[\s,;\t]*$/.test(l.raw))
  if (!lines.length) return bad(`There is no data. Write one row a line: a label, then a number for each series (${plural(b.rows[0], 'row')} at least).`)
  const probe = lines.map((l) => noQuotes(l.raw)).join('\n')
  const sep = probe.includes('\t') ? '\t' : probe.includes(';') ? ';' : ','
  const comma = sep === ','
  const table = lines.map((l) => ({ n: l.n, cells: cellsOf(l.raw, sep) }))
  // a header row: the first line, when none of its cells after the label is a number and there is another line after it
  const isNum = (c: { text: string; quoted: boolean }) => 'v' in readNumber(c.text, comma || c.quoted)
  const head = table.length > 1 && stripEnd(table[0].cells).length > 1 && stripEnd(table[0].cells).slice(1).every((c) => /\p{L}/u.test(c.text) && !LOOKS_NUMERIC.test(c.text)) ? table[0] : undefined
  const rows = head ? table.slice(1) : table
  // a line of one cell, a number, is a value with the row's number for its label (values pasted alone)
  const lone = rows.every((r) => r.cells.length === 1 && isNum(r.cells[0]))
  let width = head ? stripEnd(head.cells).length - 1 : lone ? 1 : stripEnd(rows[0].cells).length - 1
  if (width < 1) return bad(`Line ${rows[0].n} has no number: write the label, then a number for each series (for example "January,186").`)
  const labels: string[] = []
  const values: number[][] = Array.from({ length: width }, () => [])
  const seriesName = (k: number) => head?.cells[k + 1]?.text.trim() || names[k] || `Series ${k + 1}`
  for (const [i, r] of rows.entries()) {
    const cs = stripEnd(r.cells)
    const vals = lone ? cs : cs.slice(1)
    if (vals.length !== width) return bad(`Line ${r.n} has ${plural(vals.length, 'value')} where ${head ? `the header names ${plural(width, 'series')}` : `the first row has ${width}`}. ${vals.length < width ? 'Fill the missing cell (write 0 for none).' : 'Take the extra cell out, or add a series name to the header.'}`)
    for (const [k, c] of vals.entries()) {
      if (c.text.trim() === '') return bad(`Line ${r.n}, ${head ? `"${seriesName(k)}"` : `value ${k + 1}`} is empty. Write 0 for none.`)
      const n = readNumber(c.text, comma || c.quoted)
      if ('why' in n) return bad(`Line ${r.n}: "${cut(c.text.trim(), 30)}" ${n.why}.`)
      if (n.v < 0 && !b.signed) return bad(`Line ${r.n}: ${c.text.trim()} is under 0, and this chart draws from 0.`)
      values[k].push(n.v)
    }
    labels.push(lone ? String(i + 1) : cut(clean(cs[0].text), MAX_LABEL) || String(i + 1))
  }
  if (width < b.series[0] || width > b.series[1]) {
    const want = b.series[0] === b.series[1] ? `exactly ${plural(b.series[0], 'series')}` : `${b.series[0]} to ${b.series[1]} series`
    return bad(`The data has ${plural(width, 'series')}; this chart draws ${want}.${width > b.series[1] ? ' Take the extra columns out.' : ' Add a column.'}`)
  }
  if (labels.length < b.rows[0] || labels.length > b.rows[1]) {
    const want = b.rows[0] === b.rows[1] ? `exactly ${plural(b.rows[0], 'row')}` : `${b.rows[0]} to ${b.rows[1]} rows`
    return bad(`The data has ${plural(labels.length, 'row')}; this chart draws ${want}.`)
  }
  if (b.positive && !values[0].some((v) => v > 0)) return bad('Every value is 0: there is nothing to share out. Give at least one a number above 0.')
  width = values.length
  const data: ChartData = { labels, values, names: Array.from({ length: width }, (_, k) => cut(clean(seriesName(k)), MAX_LABEL)) }
  return { ok: true, data, text: serialise(data) }
}

/** The demos' own data (headerless, valid; any rows and up to 5 series): a refusal here is a bug of the row. */
export function parseData(text: string, _type: ChartType, _fallback: ChartData, signed = false, _seriesOf?: number): { data: ChartData; text: string; notes: string[] } {
  const r = readData(text, { rows: [1, 1e6], series: [1, 5], signed }, [])
  if (!r.ok) throw new Error(r.error)
  return { data: r.data, text: r.text, notes: [] }
}
