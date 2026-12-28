import type { Color, Node } from '@culmjs/core'
import { c, ringOf } from '../palette.ts'
import { add, DAY_KINDS, dayKind, type DayKind, grid, heads, iso, label, mark, localeOf, monthName, monthStart, parseIso, parsePicked, addMonths, title, weekNumber, yearName, same, type Cal, type Mode } from '../islands/lib/dates.ts'
import { calendarValues } from '../styles/calendar.ts'
import { cardValues } from '../styles/card.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import type { Decl } from './style.ts'

// The picture of shadcn.calendar and of the calendar in shadcn.date-picker's popover: real nodes for one fixed month, which is what shows without script.
// The module (islands/calendar.ts) finds them by id and writes text, `display` and classes: a hidden row of swatches draws each of the looks a day can take (DAY_KINDS), and the module gives a cell the classes of the swatch.
// Classes and not `state` and `when`: a `when` layer per look costs 23 KB of css a month (core writes two long selectors a value), a class per look about 450 B. Ids: `m<month>`, `w<week>`, then `c` cell, `x` box, `d` day button, `p` price and the column; `n` the week number; `sw<kind>` a swatch.
const px = (n: number) => ({ n, unit: 'px' as const })
const FULL = { n: 100, unit: '%' } as const
const CLEAR: Color = '#00000000'
export type CalendarPicture = {
  /** `2026-01`: the month drawn */
  month: string
  months?: 1 | 2
  mode?: Mode
  /** as parsePicked reads it */
  selected?: string
  /** ISO days that cannot be chosen, struck through */
  booked?: string[]
  today?: string
  caption?: 'label' | 'dropdown'
  /** `December` in the month dropdown, not `Dec` */
  longMonth?: boolean
  weekNumbers?: boolean
  /** six weeks, whatever the month needs */
  fixedWeeks?: boolean
  /** the custom-days example: a price under each day, `[weekday, weekend]` */
  prices?: [string, string]
  cell?: number
  calendar?: 'gregory' | 'persian'
  locale?: string
  weekStart?: number
  /** drawn mirrored, so that nothing turns when the module starts: each row's children the other way round by css (`order`, and a flipped table), so the tree, and with it what is read out, stays first day first, a range's corners too */
  rtl?: boolean
  /** the weekday heads' line, a multiple of their size: a Nova or Rhea Card sets `text-sm` (20 / 14), which they inherit */
  weekdayLine?: number
}

export const calOf = (o: Partial<Cal>): Cal => ({ calendar: o.calendar ?? 'gregory', locale: localeOf(o.locale) ?? (o.calendar === 'persian' ? 'fa-IR' : 'en-US'), weekStart: o.weekStart ?? (o.calendar === 'persian' ? 6 : 0) })

const text = (id: string, name: string, words: string, base: Decl, extra: Partial<Node['style']> = {}): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base: { margin: 0, ...base }, ...extra } })
// a row folds to a column on a phone unless its phone layer says row
const box = (id: string, name: string, base: Decl, children: Node[], extra: Partial<Node> = {}, kind: 'box' | 'row' | 'column' = 'box'): Node => ({ id, kind, name, slot: {}, style: { base, ...(kind === 'row' && { phone: { direction: 'row' as const } }) }, children, ...extra })

export function calendarPicture(style: StyleName, o: CalendarPicture): Node {
  const v = calendarValues[style]
  const { styleOf } = buttonKit(style)
  const cal = calOf(o)
  const cell = o.cell ?? v.cell
  const mode = o.mode ?? 'single'
  const picked = parsePicked(mode, o.selected)
  const booked = new Set(o.booked ?? [])
  const today = parseIso(o.today)
  const soft = c(v.soft)
  const hoverDark = c(`${v.soft}-50`)
  const fg = c('foreground')
  const onSoft = c(v.soft === 'accent' ? 'accent-foreground' : 'foreground')
  const ring = { x: 0, y: 0, blur: 0, spread: 3, color: c(v.ring) }
  const r = v.cellRadius
  const R = (tl: number, tr: number, br: number, bl: number) => [tl, tr, br, bl] as [number, number, number, number]
  const way = (children: Node[], layers: Partial<Node['style']> = {}): Node[] => (o.rtl ? children.map((n, i) => ({ ...n, style: { ...n.style, ...layers, base: { ...n.style?.base, order: -i } } })) : children)
  // core's table rows and cells take no `order`, so the table is flipped and what each cell holds flipped back
  const mirror = o.rtl ? { flip: { x: true as const } } : {}
  const flipped = (id: string, child: Node): Node => (o.rtl ? box(id, 'Flip', mirror, [child]) : child)
  /** `۱ش` puts its digit and letter by the paragraph's direction */
  const rtlText = (n: Node): Node => (o.rtl ? { ...n, props: { ...n.props, dir: 'rtl' } } : n)
  /** the corners at the side a week starts and ends on */
  const [startSide, endSide] = o.rtl ? [R(0, r, r, 0), R(r, 0, 0, r)] : [R(r, 0, 0, r), R(0, r, r, 0)]

  const ghost = styleOf('ghost')
  const square = (id: string, name: string, words: string, base: Decl, extra: Partial<Node['style']>, props: Record<string, unknown> = {}): Node => ({
    id,
    kind: 'button',
    name,
    slot: {},
    // core submits the form around any button that does not say otherwise
    props: { label: words, type: 'button', ...props },
    style: { ...structuredClone(ghost), base: { ...ghost.base, width: px(cell), height: px(cell), minHeight: px(cell), padding: 0, justify: 'center', ...base }, ...extra },
  })

  const all = R(r, r, r, r)
  const none = R(0, 0, 0, 0)
  const corner = R(v.dayRadius, v.dayRadius, v.dayRadius, v.dayRadius)
  const muted = c('muted-foreground')
  const chosen = { bg: c('primary'), color: c('primary-foreground') }
  const open = { bg: CLEAR, color: fg, radius: corner }
  const hovers = { hover: { bg: soft, color: onSoft }, darkHover: { bg: hoverDark } }
  const picks = { hover: chosen, darkHover: { bg: hoverDark, color: onSoft } }
  type Look = { box?: Decl; btn: Decl; hover?: Decl; darkHover?: Decl }
  const looks: Record<DayKind, Look> = {
    plain: { btn: open, ...hovers },
    today: { box: { bg: soft, radius: all }, btn: { ...open, color: onSoft }, ...hovers },
    outside: { btn: { ...open, color: muted }, ...hovers },
    // shadcn halves the cell and the button both
    off: { box: { opacity: 0.5 }, btn: { ...open, color: muted, opacity: 0.5 } },
    booked: { btn: { ...open, color: muted, opacity: 0.5, strike: true } },
    // no button at all: it takes no focus and is not read out; the box keeps the place
    gone: { btn: { ...open, hidden: true } },
    on: { btn: { ...chosen, radius: corner }, ...picks },
    ontoday: { box: { bg: soft, radius: none }, btn: { ...chosen, radius: corner }, ...picks },
    from: { box: { bg: soft, radius: startSide }, btn: { ...chosen, radius: all }, ...picks },
    mid: { btn: { bg: soft, color: onSoft, radius: none }, hover: { bg: soft, color: onSoft }, darkHover: { bg: hoverDark } },
    mids: { btn: { bg: soft, color: onSoft, radius: startSide }, hover: { bg: soft, color: onSoft }, darkHover: { bg: hoverDark } },
    mide: { btn: { bg: soft, color: onSoft, radius: endSide }, hover: { bg: soft, color: onSoft }, darkHover: { bg: hoverDark } },
    to: { box: { bg: soft, radius: endSide }, btn: { ...chosen, radius: all }, ...picks },
  }
  /** A day: its box paints today and the ends of a range, the button the day itself. */
  const dayBox = (boxId: string, btnId: string, kind: DayKind, words: string, price?: { id: string; words: string }): Node => {
    const look = looks[kind]
    const button = square(btnId, 'Day', words, {}, {}, kind === 'gone' || kind === 'booked' ? { disabled: true } : {})
    // the custom-days price: text-xs gives it a 16px line under the number, so number, 4px, price
    const room = price && kind !== 'outside' && kind !== 'off' && kind !== 'gone' ? { padding: [0, 0, 20, 0] as [number, number, number, number] } : undefined
    // forced colours drop the fill and repaint a clear border: a chosen day keeps a mark there, and nothing else changes
    const filled = !!look.btn.bg && look.btn.bg !== CLEAR
    button.style = {
      ...button.style,
      base: { ...button.style!.base, border: { width: filled ? 1 : 0, color: CLEAR }, weight: 400, lineHeight: 1, ...look.btn, ...room },
      // a day that cannot be chosen (off, booked, not drawn) has no hover: the ghost button's own layers go
      hover: look.hover,
      darkHover: look.darkHover,
      focus: { outline: 'none', shadow: [ring] },
    }
    delete button.style.disabled
    // the edge is not to inset the fill (Nova's ghost button clips its fill to the padding box)
    if (filled) delete button.style.base!.bgClip
    if (!look.hover) delete button.style.hover
    if (!look.darkHover) delete button.style.darkHover
    const inner: Node[] = [button]
    // the price of the custom-days example, under the number and inside the fill (a button holds one label); a press on it is read from the cell
    if (price) {
      inner.push(text(price.id, 'Price', price.words, { position: 'absolute', inset: { bottom: px(Math.max(0, (cell - 30) / 2)), left: px(0) }, width: FULL, textAlign: 'center', size: 12, lineHeight: 1, opacity: 0.7, color: look.btn.color ?? fg }))
    }
    return { id: boxId, kind: 'box', name: 'Day box', slot: {}, style: { base: { position: 'relative', width: px(cell), height: px(cell), ...mirror, ...look.box } }, children: inner }
  }
  const dayCell = (id: string, k: number, inner: Node): Node => ({ id: `${id}c${k}`, kind: 'table-cell', name: 'Cell', slot: {}, style: { base: { padding: [8, 0, 0, 0], width: px(cell) } }, children: [inner] })
  const priceOf = (kind: DayKind, d: Date) => (kind === 'outside' || kind === 'gone' ? ' ' : o.prices![d.getDay() % 6 === 0 ? 1 : 0])
  /** One of each look, hidden: the module copies their classes onto the days. */
  // a swatch is some 500 bytes of css and a page has 16,000: only the looks these settings can lead to. The module draws one it has none of as plain.
  const out = o.caption === 'dropdown'
  const drawn = (k: DayKind) =>
    k === 'from' || k === 'mid' || k === 'mids' || k === 'mide' || k === 'to' ? mode === 'range' : k === 'booked' ? booked.size > 0 : k === 'off' ? out : k === 'gone' ? out || o.months === 2 : true
  const swatches = box('sw', 'Day looks', { hidden: true }, DAY_KINDS.filter(drawn).map((k) => dayBox(`sw${k}x`, `sw${k}d`, k, '1', o.prices ? { id: `sw${k}p`, words: ' ' } : undefined)))

  const monthNodes = (i: number, start: Date, count: number): Node => {
    const p = `m${i}`
    const { weeks, used } = grid(start, cal)
    const nav = (dir: 'prev' | 'next'): Node => {
      const shown = dir === 'prev' ? i === 0 : i === count - 1
      if (!shown) return box(`${p}${dir}`, 'Space', { width: px(cell), height: px(cell) }, [])
      const icon = (dir === 'prev') !== !!o.rtl ? 'chevron-left' : 'chevron-right'
      return square(`${p}${dir}`, dir === 'prev' ? 'Previous month' : 'Next month', dir === 'prev' ? 'Go to the Previous Month' : 'Go to the Next Month', { iconSize: 16 }, { darkHover: { bg: hoverDark } }, { icon, iconOnly: true })
    }
    const pill = (id: string, name: string, words: string): Node =>
      box(id, name, {
        direction: 'row', align: 'center', gap: 4, position: 'relative', height: px(v.dropdown.height), padding: [0, v.dropdown.right, 0, v.dropdown.left], radius: r,
        ...(v.dropdown.border && { border: { width: 1, color: v.dropdown.border === 'clear' ? CLEAR : c(v.dropdown.border) } }),
        ...(v.dropdown.shadow && { shadow: [{ style: 'shadcn-shadow-xs' }] }),
      }, way([
        text(`${id}t`, 'Value', words, { size: 14, weight: 500, lineHeight: 20 / 14, nowrap: true }),
        { id: `${id}i`, kind: 'icon', name: 'Chevron', slot: {}, props: { name: 'chevron-down' }, style: { base: { size: 14, color: c('muted-foreground') } } },
      ]), {}, 'row')
    const caption: Node =
      o.caption === 'dropdown'
        ? box(`${p}cap`, 'Caption', { direction: 'row', justify: 'center', align: 'center', gap: 6, width: px(cell * 5 + (o.weekNumbers ? cell : 0)) }, way([pill(`${p}mm`, 'Month', monthName(start, cal, o.longMonth ? 'long' : 'short')), pill(`${p}yy`, 'Year', yearName(start, cal))]), {}, 'row')
        : box(`${p}cap`, 'Caption', { direction: 'row', justify: 'center', align: 'center', width: px(cell * 5 + (o.weekNumbers ? cell : 0)) }, [text(`${p}capt`, 'Month and year', title(start, cal), { size: 14, weight: 500, lineHeight: 20 / 14, nowrap: true })], {}, 'row')
    const head: Node = {
      id: `${p}r`,
      kind: 'table-row',
      name: 'Weekdays',
      slot: {},
      children: [
        ...(o.weekNumbers ? [{ id: `${p}hn`, kind: 'table-cell' as const, name: 'Week', slot: {}, style: { base: { width: px(cell), padding: 0 } }, children: [] }] : []),
        ...heads(cal).map((h, k): Node => ({ id: `${p}h${k}`, kind: 'table-cell', name: h.long, slot: {}, style: { base: { width: px(cell), padding: 0, textAlign: 'center', size: 12.8, weight: 400, lineHeight: o.weekdayLine ?? 1.5, color: c('muted-foreground') } }, children: [flipped(`${p}h${k}f`, rtlText(text(`${p}h${k}t`, 'Weekday', h.short, {})))] })),
      ],
    }
    const rows = weeks.map((week, w): Node => {
      const gone = w >= used && !o.fixedWeeks
      const id = `${p}w${w}`
      const hidden = gone ? { hidden: true } : {}
      return {
        id,
        kind: 'table-row',
        name: `Week ${w + 1}`,
        slot: {},
        children: [
          ...(o.weekNumbers
            ? [{ id: `${id}n`, kind: 'table-cell' as const, name: 'Week number', slot: {}, style: { base: { width: px(cell), padding: [8, 0, 0, 0] as [number, number, number, number], ...hidden } }, children: [box(`${id}nb`, 'Number', { direction: 'row', align: 'center', justify: 'center', height: px(cell), ...mirror }, [text(`${id}nt`, 'Number', String(weekNumber(week[0], cal)), { size: 12.8, lineHeight: o.weekdayLine ?? 1.5, color: c('muted-foreground') })], {}, 'row')] }]
            : []),
          ...week.map((d, k) => {
            const outside = monthStart(d, cal).getTime() !== start.getTime()
            const kind = dayKind(mark(d, mode, picked), { column: k, today: same(d, today), outside, off: false, booked: booked.has(iso(d)), gone: outside && count > 1 })
            const node = dayCell(id, k, dayBox(`${id}x${k}`, `${id}d${k}`, kind, label(d, cal), o.prices ? { id: `${id}p${k}`, words: priceOf(kind, d) } : undefined))
            if (gone) node.style!.base = { ...node.style!.base, ...hidden }
            return node
          }),
        ],
      }
    })
    return box(p, 'Month', { gap: 16 }, [
      box(`${p}nav`, 'Heading', { direction: 'row', align: 'center', justify: 'between', height: px(cell) }, way([nav('prev'), caption, nav('next')]), {}, 'row'),
      { id: `${p}t`, kind: 'table', name: 'Days', slot: {}, props: { header: true }, style: { base: { width: px(cell * (o.weekNumbers ? 8 : 7)), color: fg, ...mirror } }, children: [head, ...rows] },
    ], {}, 'column')
  }

  const count = o.months ?? 1
  const first = monthStart(add(parseIso(o.month)!, 14), cal)
  return {
    id: 'body',
    kind: 'row',
    name: 'Months',
    slot: {},
    style: { base: { gap: 16, padding: v.pad, align: 'start', width: 'fit' }, phone: { direction: 'column' } },
    // on a phone the months are a column, first month on top either way
    children: [...way(Array.from({ length: count }, (_, i) => monthNodes(i, addMonths(first, i, cal), count)), o.rtl ? { phone: { order: 0 } } : {}), swatches],
  }
}

/** Where the calendar sits: its own bordered panel (`rounded-lg border`), a Card around it (`p-0`), or nothing (a popover is the frame). */
export function calendarFrame(style: StyleName, kind: 'border' | 'card' | 'none', children: Node[]): Node {
  const v = cardValues[style]
  const ring = ringOf(style === 'rhea' ? 'card-ring-rhea' : 'card-ring')
  const sm = { style: 'shadcn-shadow-sm' }
  const line = (color: typeof ring.light) => ({ x: 0, y: 0, blur: 0, spread: 1, color })
  const base: Decl = { gap: 0, width: 'fit' }
  if (kind === 'border') Object.assign(base, { bg: c('background'), border: { width: 1, color: c('border') }, radius: 10, ...(style === 'new-york' && { radius: 8, shadow: [{ style: 'shadcn-shadow-sm' }] }) })
  if (kind === 'card')
    Object.assign(base, { bg: c('card'), color: c('card-foreground'), radius: v.radius, overflow: 'clip', ...(v.edge === 'border' ? { border: { width: 1, color: c('border') }, shadow: [{ style: 'shadcn-shadow-sm' }] } : { shadow: [line(ring.light), ...(v.shadow ? [sm] : [])] }) })
  return { id: 'root', kind: 'column', name: 'Calendar', slot: {}, style: { base, ...(kind === 'card' && ring.dark && { dark: { shadow: [line(ring.dark), ...(v.shadow ? [sm] : [])] } }) }, children }
}
