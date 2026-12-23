// The one reader of a chart's `data` text (review C1, C2, I5, I6). What it takes, what it refuses, stated once (README and the guides carry the same table; `READER_RULES` below is its text):
//  - a line is `label`, then one number per series. Cells are separated by tabs (a spreadsheet), semicolons or commas (the first of these that splits every line the same way); "quoted" cells may hold the separator; blank lines are dropped;
//  - the names of the series are not data: they live in a place of their own (the `names` setting, and a first line of names). A first line is names only when it cannot be anything else: every cell after its label is a word. If some of its cells are numbers and some are words, or they are years, or numbers above a label such as "Month", it is refused (put the names in `names`, or take the line out);
//  - a number is taken only when it has one reading. `1.200` or `1,200` is a thousand only when another cell of the sheet proves it (`1.234.567`, `1.234,5`, `12,5`...), a decimal only when another cell proves that; otherwise it is refused with both readings. A cell that does not read (`1.2k`, `n/a`, `CHF 1200`, `=A1+B1`) is refused in every row, the first too;
//  - columns must agree from line to line; a column of three-digit numbers after a column of small whole numbers (`1,200` split in two) is refused;
//  - refused with the line, the cell and the reason (nothing is replaced by the chart's own numbers, nothing is drawn from a guess): a number under 0 on a chart that draws from 0, a value over 1e12, rows or series under or over what the chart draws, and (a pie) all zeros;
//  - a label is cut at 40 characters with an ellipsis; an empty one is the row's number.
// `readData` never throws and answers the reason; a settings function that throws it refuses the change (over MCP and `applySetting` the document stays as it was; a page file's unreadable `data` stops the project from opening, see SOURCE.md).

export type ChartType = 'area' | 'line' | 'bar' | 'pie' | 'radar' | 'radial' | 'interactive' | 'interactivepie'
/** `names`: the names shown (the author's `names`, else the first line's, else the chart's own); `set` and `head` are the two places they come from (chart-rows.ts keeps them in a node of their own, never in the data text). */
export type ChartData = { labels: string[]; values: number[][]; names?: string[]; set?: string[]; head?: string[] }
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
/** The text a chart is drawn from, as it is read back: a line a row, and no names (they are kept apart). It must be read again without a doubt, so a number that has two readings or looks like a name takes a zero after its point: `1.2340`, `1950.0`, `120.0`. */
export function serialise(d: ChartData): string {
  const rows = d.values.length ? d.labels.map((_, i) => d.values.map((v) => (AMBIG_DOT.test(String(Math.abs(v[i]))) ? `${v[i]}0` : String(v[i])))) : []
  const point = (i: number, k: number) => { if (/^-?\d+$/.test(rows[i][k])) rows[i][k] += '.0' }
  if (rows.length && yearsOrHead(d.labels[0], rows[0])) rows[0].forEach((_, k) => point(0, k))
  for (const k of splitColumns(rows)) point(0, k + 1)
  return d.labels.map((l, i) => [quote(l), ...rows[i]].join(',')).join('\n')
}

/** The rules of the reader in one table: README and the guides print it (a test compares them). */
export const READER_RULES: [rule: string, taken: string, refused: string][] = [
  ['Lines', 'a label, then a number per series; commas, semicolons or tabs; "quoted" cells; blank lines dropped', 'columns that differ from line to line; `1,200` split in two cells'],
  ['Names of the series', 'the `names` setting, or a first line whose cells after the label are all words', 'a first line of words and numbers mixed, of years, of numbers over a label such as "Month", or of words beside a label like the rows’ own (`Jan,pending`): put the names in `names`, or take the line out'],
  ['Numbers', '12, -5, (5), 12.5, 12,5, 1 200, 1\'200, 1,20,000, $ € £ % signs; `1.200` or `1,200` only when another cell proves it is a thousand (`1.234.567`, `1.234,5`)', '`1.200` or `1,200` with no proof (both readings are named), from a spreadsheet too; `1.2k`, `n/a`, `CHF 1200`, `=A1+B1`, `0x10`: in every row, the first too; JSON'],
  ['Dates', 'ISO dates as typed; the year is shown when the rows span years', 'a date with a comma unquoted (`Jan 5, 2024`)'],
  ['Size', '1 to 5 series and the rows each chart draws; values up to 1e12; labels up to 40 characters (cut with …)', 'a negative on a chart that draws from 0, an all-zero pie, more than the chart draws'],
]
/** What the setting's guide says, short; the table is in README. */
export const DATA_RULE = 'One row a line: a label, then a number per series. Series names: `names`, or a first line of words. Commas, semicolons or tabs, "quoted" cells, $ € £ %, 12,5, 1 200. Refused with line and cell: not one number (`1.2k`, `n/a`), `1.200` or `1,200` unless another cell proves it a thousand, uneven columns, too many or too few.'

const isYear = (t: string) => /^\d{4}$/.test(t.trim()) && +t >= 1900 && +t <= 2100
const HEAD_WORDS = /^(month|months|date|dates|day|days|week|year|years|quarter|period|region|country|name|names|label|labels|category|categories|item|items|product|products|city|time|browser|id|key)$/i
/** A first line of numbers that could as well be names: several years, or numbers over a label such as "Month". */
const yearsOrHead = (label: string, vals: string[]) => (vals.length > 1 && vals.every(isYear)) || HEAD_WORDS.test(label.trim())
/** The columns that look like the first half of a number split at its comma: every row has 1 to 3 digits, then exactly 3, and either the first is under 100 throughout or the second starts with a 0 (no series is written so). */
function splitColumns(rows: string[][]): number[] {
  const out: number[] = []
  for (let k = 0; rows.length >= 2 && k + 1 < rows[0].length; k++) {
    const a = rows.map((r) => strip(r[k]).s)
    const z = rows.map((r) => r[k + 1].trim())
    if (z.every((t) => /^\d{3}$/.test(t)) && a.every((t) => /^\d{1,3}$/.test(t)) && (a.every((t) => t.length < 3) || z.some((t) => t.startsWith('0')))) out.push(k)
  }
  return out
}
/** What kind of label a row has, where it says one: a month, a weekday, or a word with a number (`Q1`, `Product 2`). */
const labelKind = (t: string): string | undefined => {
  const x = t.trim().toLowerCase()
  if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)([a-z]*)\.?(\s+\d+)?$/.test(x)) return 'month'
  if (/^(mon|tue|wed|thu|fri|sat|sun)([a-z]*day)?\.?$/.test(x)) return 'day'
  return /\d/.test(x) ? x.replace(/\d+/g, '9') : undefined
}

/** A cell of a line: split at `sep`, outside double quotes (`""` is a quote inside). */
export function cellsOf(line: string, sep: string): { text: string; quoted: boolean; /** the line ends inside quotes */ open?: boolean }[] {
  const out: { text: string; quoted: boolean; open?: boolean }[] = []
  let cur = ''
  let quoted = false
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQ) {
      if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++ } else inQ = false } else cur += ch
    } else if (ch === '"' && cur.trim() === '') { inQ = true; quoted = true; cur = '' } else if (ch === sep) { out.push({ text: cur, quoted }); cur = ''; quoted = false } else cur += ch
  }
  out.push({ text: cur, quoted, ...(inQ ? { open: true } : {}) })
  return out
}
/** The names of a `names` setting: tabs, semicolons or commas, a name with the separator in quotes. */
export const splitNames = (v: string): string[] => cellsOf(v, v.includes('\t') ? '\t' : /;/.test(v.replace(/"(?:[^"]|"")*"/g, '')) ? ';' : ',').map((c) => c.text.trim())
export const joinNames = (n: string[]): string => n.map((x) => (/[",;\t]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x)).join(', ')

type Ctx = { dot?: 'thousand' | 'decimal'; comma?: 'thousand' | 'decimal' }
const strip = (raw: string) => {
  let s = raw.replace(/[\u00a0\u2009\u202f]/g, ' ').trim()
  let neg = false
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1).trim() }
  s = s.replace(/[−–—]/g, '-').replace(/[$€£¥₹%]/g, '').trim()
  if (s.startsWith('-')) { neg = !neg; s = s.slice(1).trim() } else if (s.startsWith('+')) s = s.slice(1).trim()
  s = s.replace(/^(\d{1,3})(?:[ '’](\d{3}))+(?=[.,]\d+$|$)/, (m) => m.replace(/[ '’]/g, ''))
  return { s, neg }
}
const AMBIG_DOT = /^[1-9]\d{0,2}\.\d{3}$/
const AMBIG_COMMA = /^[1-9]\d{0,2},\d{3}$/
/** What a cell says about the sheet's own convention: which mark is a thousands separator and which a decimal point. */
function evidence(raw: string): { dotThousand?: true; dotDecimal?: true; commaThousand?: true; commaDecimal?: true } {
  const { s } = strip(raw)
  if (/^\d{1,3}(\.\d{3}){2,}(,\d+)?$/.test(s) || /^\d{1,3}(\.\d{3})+,\d+$/.test(s)) return { dotThousand: true, commaDecimal: true }
  if (/^\d{1,3}(,\d{3}){2,}(\.\d+)?$/.test(s) || /^\d{1,3}(,\d{3})+\.\d+$/.test(s) || /^\d{1,2}(,\d{2})+,\d{3}(\.\d+)?$/.test(s)) return { commaThousand: true, dotDecimal: true }
  if (/^\d*\.\d+$/.test(s) && !AMBIG_DOT.test(s)) return { dotDecimal: true }
  if (/^\d+,\d+$/.test(s) && !AMBIG_COMMA.test(s)) return { commaDecimal: true }
  return {}
}
/** The convention a sheet's cells prove, if they prove one (a cell with both readings settles by the others, never by a guess). */
export function conventionOf(cells: string[]): Ctx {
  const e = cells.map(evidence)
  const any = (k: 'dotThousand' | 'dotDecimal' | 'commaThousand' | 'commaDecimal') => e.some((x) => x[k])
  const dotT = any('dotThousand') || any('commaDecimal')
  const dotD = any('dotDecimal') || any('commaThousand')
  const comT = any('commaThousand') || any('dotDecimal')
  const comD = any('commaDecimal') || any('dotThousand')
  return { ...(dotT !== dotD ? { dot: dotT ? 'thousand' as const : 'decimal' as const } : {}), ...(comT !== comD ? { comma: comT ? 'thousand' as const : 'decimal' as const } : {}) }
}

/** A number as it is written, or the reason it cannot be read: one reading only (`ctx`: what the other cells of the sheet prove). */
export function readNumber(raw: string, ctx: Ctx = {}): { v: number } | { why: string } {
  const { s: s0, neg } = strip(raw)
  const s = s0
  if (!/^(\d[\d.,]*|[.,]\d+)(e[+-]?\d+)?$/i.test(s)) return { why: 'is not a number' }
  const [mant, exp = ''] = s.split(/(?=e)/i)
  let m = mant
  const dots = (m.match(/\./g) ?? []).length
  const commas = (m.match(/,/g) ?? []).length
  if (dots && commas) {
    const decimalComma = m.lastIndexOf(',') > m.lastIndexOf('.')
    const th = decimalComma ? '\\.' : ','
    if (!new RegExp(`^\\d{1,3}(${th}\\d{3})+([${decimalComma ? ',' : '.'}]\\d+)?$`).test(m) && !/^\d{1,2}(,\d{2})+,\d{3}(\.\d+)?$/.test(m)) return { why: 'mixes thousands separators and decimals in a way that cannot be read' }
    m = decimalComma ? m.replace(/\./g, '').replace(',', '.') : m.replace(/,/g, '')
  } else if (commas > 1) {
    if (!/^\d{1,3}(,\d{3})+$/.test(m) && !/^\d{1,2}(,\d{2})+,\d{3}$/.test(m)) return { why: 'has commas that are not thousands separators' }
    m = m.replace(/,/g, '')
  } else if (commas === 1) {
    if (AMBIG_COMMA.test(m)) {
      if (ctx.comma === 'thousand') m = m.replace(',', '')
      else if (ctx.comma === 'decimal') m = m.replace(',', '.')
      else return { why: `has two readings, ${Number(m.replace(',', '.'))} or ${Number(m.replace(',', '')).toLocaleString('en-US')}: write ${m.replace(',', '')} or ${Number(m.replace(',', '.'))} (or add a cell that settles it, such as 1,234,567)` }
    } else m = m.replace(',', '.')
  } else if (dots > 1) {
    if (!/^\d{1,3}(\.\d{3})+$/.test(m)) return { why: 'has dots that are not thousands separators' }
    m = m.replace(/\./g, '')
  } else if (dots === 1 && AMBIG_DOT.test(m)) {
    if (ctx.dot === 'thousand') m = m.replace('.', '')
    else if (ctx.dot !== 'decimal') return { why: `has two readings, ${Number(m)} or ${Number(m.replace('.', '')).toLocaleString('en-US')}: write ${m.replace('.', '')} or ${Number(m)} (or add a cell that settles it, such as 1.234.567)` }
  }
  const v = Number(m + exp) * (neg ? -1 : 1)
  if (!Number.isFinite(v)) return { why: 'is not a finite number' }
  if (Math.abs(v) > MAX_VALUE) return { why: `is over ${MAX_VALUE.toLocaleString('en-US')}` }
  return { v }
}

type Cell = { text: string; quoted: boolean; open?: boolean }
const stripEnd = (cs: Cell[]) => { const o = cs.slice(); while (o.length > 1 && o[o.length - 1].text.trim() === '') o.pop(); return o }
const noQuotes = (line: string) => line.replace(/"(?:[^"]|"")*"/g, '')
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
// eslint-disable-next-line no-control-regex
const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()
const plural = (n: number, w: string) => (w === 'series' ? `${n} series` : `${n} ${w}${n === 1 ? '' : 's'}`)
const MARKERS = /^(n\/?a|nan|null|nil|none|empty|tbd|tba|tbc|pending|unknown|missing|na|#n\/a|#value!?|#ref!?|#div\/0!?|-+|\?+)$/i
/** A cell that is a name and nothing else: it has a letter, and starts like a word (not with a digit, a sign, `=`, a currency sign or a bracket), and is not a currency code with an amount or a marker for "no value". */
const nameLike = (t: string) => { const x = t.trim(); return x !== '' && /\p{L}/u.test(x) && !/^[\d+\-−–—=.,$€£¥₹(%@#]/.test(x) && !MARKERS.test(x) && !/^[A-Z]{3}\s?[\d.,]+$/.test(x) && !/^0x[0-9a-f]+$/i.test(x) }
const MONTHDAY = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{1,2}$/i

export type Reading = { ok: true; data: ChartData; text: string; /** the first line's names, when the first line is names */ head?: string[] } | { ok: false; error: string }

/** Reads `text` for a chart that draws `b`. `names`: the chart's own series names, used where nothing names a series. `headless`: the text is what a chart stored (no first line of names, never guessed). */
export function readData(text: string, b: Bounds, names: string[], headless = false): Reading {
  const bad = (error: string) => ({ ok: false as const, error })
  const src = String(text ?? '')
  if (src.length > MAX_TEXT) return bad(`The data is ${src.length.toLocaleString('en-US')} characters; at most ${MAX_TEXT.toLocaleString('en-US')} are read. Send fewer rows.`)
  const lines = src.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).map((raw, i) => ({ raw, n: i + 1 })).filter((l) => l.raw.trim() !== '' && !/^[\s,;\t]*$/.test(l.raw))
  if (/^\s*[[{]/.test(src)) return bad('This looks like JSON. Write one row a line instead: a label, then a number for each series (for example "January,186").')
  if (!lines.length) return bad(`There is no data. Write one row a line: a label, then a number for each series (${plural(b.rows[0], 'row')} at least).`)
  // the separator: the first of tab, semicolon, comma that splits every line the same way (a `;` inside a label does not decide)
  const probe = lines.map((l) => noQuotes(l.raw))
  const SEPS = ['\t', ';', ',']
  const counts = (sep: string) => lines.map((l) => stripEnd(cellsOf(l.raw, sep)).length)
  const sep = SEPS.find((s) => probe.some((p) => p.includes(s)) && new Set(counts(s)).size === 1 && counts(s)[0] > 1) ?? SEPS.find((s) => probe.some((p) => p.includes(s))) ?? ','
  const table = lines.map((l) => ({ n: l.n, cells: cellsOf(l.raw, sep) }))
  const open = table.find((l) => l.cells[l.cells.length - 1].open)
  if (open) return bad(`Line ${open.n} opens a quote that does not close on that line: a cell cannot hold a line break. Put the whole row on one line.`)
  // a first line is the series' names only when it cannot be anything else
  let head: typeof table[number] | undefined
  const first = stripEnd(table[0].cells)
  if (!headless && table.length > 1 && first.length > 1) {
    const vals = first.slice(1)
    const words = vals.filter((c) => nameLike(c.text)).length
    const isNum = (c: Cell) => 'v' in readNumber(c.text, { dot: 'decimal', comma: 'decimal' }) || 'v' in readNumber(c.text, { dot: 'thousand', comma: 'thousand' })
    const nums = vals.filter(isNum).length
    const label = first[0].text.trim()
    const kind = labelKind(label)
    if (words === vals.length && kind && kind === labelKind(table[1].cells[0].text)) return bad(`Line ${table[0].n} (${[label, ...vals.map((c) => c.text.trim())].map((x) => `"${cut(x, 20)}"`).join(', ')}) has a label like the rows under it, and no number: it cannot be told whether it names the series or is a row with its value missing. If it is names, put them in the \`names\` setting and take the line out; if it is data, write its numbers.`)
    else if (words === vals.length) head = table[0]
    else if (words > 0) return bad(`Line ${table[0].n} mixes words and numbers (${vals.map((c) => `"${cut(c.text.trim(), 20)}"`).join(', ')}): it cannot be told whether it names the series or is a row of data. Put the names in the \`names\` setting, or take the line out.`)
    else if (nums === vals.length && yearsOrHead(label, vals.map((c) => c.text.trim()))) return bad(`Line ${table[0].n} (${[label, ...vals.map((c) => c.text.trim())].map((x) => `"${cut(x, 20)}"`).join(', ')}) looks like names that are numbers or years over a label: it cannot be told from a row of data. If they are the names of the series, put them in the \`names\` setting and take the line out; if they are numbers of a row, write them with a point (${vals[0].text.trim()}.0).`)
  }
  const rows = head ? table.slice(1) : table
  // a line of one cell, a number, is a value with the row's number for its label (values pasted alone)
  const anyNumber = (t: string) => 'v' in readNumber(t, { dot: 'decimal', comma: 'decimal' }) || 'v' in readNumber(t, { dot: 'thousand', comma: 'thousand' })
  const lone = rows.every((r) => stripEnd(r.cells).length === 1 && anyNumber(r.cells[0].text))
  let width = head ? stripEnd(head.cells).length - 1 : lone ? 1 : stripEnd(rows[0].cells).length - 1
  if (width < 1) return bad(`Line ${rows[0].n} has no number: write the label, then a number for each series (for example "January,186").`)
  // what the sheet's own cells prove about its thousands separators and decimal marks
  const body = rows.flatMap((r) => { const cs = stripEnd(r.cells); return lone ? cs : cs.slice(1) }).map((c) => c.text)
  const ctx = conventionOf(body)
  const labels: string[] = []
  const values: number[][] = Array.from({ length: width }, () => [])
  const seriesName = (k: number) => (head?.cells[k + 1]?.text.trim() || names[k] || `Series ${k + 1}`)
  for (const [i, r] of rows.entries()) {
    const cs = stripEnd(r.cells)
    const vals = lone ? cs : cs.slice(1)
    if (vals.length !== width) return bad(`Line ${r.n} has ${plural(vals.length, 'value')} where ${head ? `the first line names ${plural(width, 'series')}` : `the first row has ${width}`}. ${vals.length < width ? 'Fill the missing cell (write 0 for none).' : 'Take the extra cell out, or add a series name to the first line.'}`)
    if (!lone && MONTHDAY.test(cs[0].text.trim()) && vals.length > 0 && isYear(vals[0].text) && !cs[0].quoted) return bad(`Line ${r.n}: "${cut(cs[0].text.trim(), 20)}" and "${vals[0].text.trim()}" look like a date with a comma in it ("${cs[0].text.trim()}, ${vals[0].text.trim()}"): put the label in quotes.`)
    for (const [k, c] of vals.entries()) {
      if (c.text.trim() === '') return bad(`Line ${r.n}, column ${k + 2}${head ? ` ("${seriesName(k)}")` : ''} is empty. Write 0 for none.`)
      const n = readNumber(c.text, ctx)
      if ('why' in n) return bad(`Line ${r.n}, column ${lone ? 1 : k + 2}: "${cut(c.text.trim(), 30)}" ${n.why}.`)
      if (n.v < 0 && !b.signed) return bad(`Line ${r.n}, column ${lone ? 1 : k + 2}: ${c.text.trim()} is under 0, and this chart draws from 0.`)
      values[k].push(n.v)
    }
    labels.push(lone ? String(i + 1) : cut(clean(cs[0].text), MAX_LABEL) || String(i + 1))
  }
  // a thousand split at its comma ("1,200" in a comma sheet is two cells), where nothing names the series. One row has no second row to compare: a chart of one series takes three more digits for the rest of the number
  if (!head && !headless && sep === ',') {
    const cells = rows.map((r) => stripEnd(r.cells).slice(1).map((c) => c.text.trim()))
    const k = rows.length === 1 && names.length === 1 && width === 2 && /^\d{1,3}$/.test(cells[0][0]) && /^\d{3}$/.test(cells[0][1]) ? 0 : splitColumns(cells)[0]
    if (k !== undefined) return bad(`Columns ${k + 2} and ${k + 3} look like one number split at its comma (${cells[0][k]},${cells[0][k + 1]} is ${cells[0][k]}${cells[0][k + 1]}?). If so, write it without the comma or in quotes; if they are two series, name them: add a first line of words.`)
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
  const headNames = head ? Array.from({ length: width }, (_, k) => cut(clean(head!.cells[k + 1]?.text ?? ''), MAX_LABEL)) : undefined
  const data: ChartData = { labels, values, names: Array.from({ length: width }, (_, k) => cut(clean(seriesName(k)), MAX_LABEL)) }
  return { ok: true, data, text: serialise(data), ...(headNames ? { head: headNames } : {}) }
}
