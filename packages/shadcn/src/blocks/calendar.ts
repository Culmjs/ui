import type { Color, Node } from '@culmjs/core'
import { alpha, c, ringOf } from '../palette.ts'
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
  /** ISO days: what lies before `min` or after `max` cannot be chosen */
  min?: string
  max?: string
  /** the calendar's padding where it is not the style's: top, left and right */
  pad?: { top: number; left: number; right: number }
  /** the words of the month buttons */
  words?: { prevLabel: string; nextLabel: string }
  /** `site`: the page itself is right to left, so only the arrows, the range's corners and the heads' digits are turned. `mirror` (on a left-to-right page): drawn mirrored too, so that nothing turns when the module starts: each row's children the other way round by css (`order`, and a flipped table), so the tree, and with it what is read out, stays first day first, a range's corners too */
  rtl?: 'mirror' | 'site'
  /** the weekday heads' line, a multiple of their size: a Nova or Rhea Card sets `text-sm` (20 / 14), which they inherit */
  weekdayLine?: number
}

/** Arabic weekday words are up to 35 px wide: shadcn's Arabic calendar has 36 px cells, and so has one here whose cell no setting gives. */
export const cellOf = (style: StyleName, o: { cell?: number; locale?: string }) => o.cell ?? (localeOf(o.locale)?.startsWith('ar') ? 36 : calendarValues[style].cell)
export const calOf = (o: Partial<Cal>): Cal => ({ calendar: o.calendar ?? 'gregory', locale: localeOf(o.locale) ?? (o.calendar === 'persian' ? 'fa-IR' : 'en-US'), weekStart: o.weekStart ?? (o.calendar === 'persian' ? 6 : 0) })

const text = (id: string, name: string, words: string, base: Decl, extra: Partial<Node['style']> = {}): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base: { margin: 0, ...base }, ...extra } })
// a row folds to a column on a phone unless its phone layer says row
const box = (id: string, name: string, base: Decl, children: Node[], extra: Partial<Node> = {}, kind: 'box' | 'row' | 'column' = 'box'): Node => ({ id, kind, name, slot: {}, style: { base, ...(kind === 'row' && { phone: { direction: 'row' as const } }) }, children, ...extra })

export function calendarPicture(style: StyleName, o: CalendarPicture): Node {
  const v = calendarValues[style]
  const { styleOf } = buttonKit(style)
  const cal = calOf(o)
  const cell = cellOf(style, o)
  const mode = o.mode ?? 'single'
  const picked = parsePicked(mode, o.selected)
  const booked = new Set(o.booked ?? [])
  const out = (d: Date) => (!!parseIso(o.min) && iso(d) < o.min!) || (!!parseIso(o.max) && iso(d) > o.max!)
  const today = parseIso(o.today)
  const soft = c(v.soft)
  const hoverDark = c(`${v.soft}-50`)
  const fg = c('foreground')
  const onSoft = c(v.soft === 'accent' ? 'accent-foreground' : 'foreground')
  const ring = { x: 0, y: 0, blur: 0, spread: 3, color: c(v.ring) }
  const r = v.cellRadius
  const R = (tl: number, tr: number, br: number, bl: number) => [tl, tr, br, bl] as [number, number, number, number]
  const flip = o.rtl === 'mirror'
  const way = (children: Node[], layers: Partial<Node['style']> = {}): Node[] => (flip ? children.map((n, i) => ({ ...n, style: { ...n.style, ...layers, base: { ...n.style?.base, order: -i } } })) : children)
  // core's table rows and cells take no `order`, so the table is flipped and what each cell holds flipped back
  const mirror = flip ? { flip: { x: true as const } } : {}
  // a word wider than its column (خميس in 28 px) runs over it, as live: a box of the cell's width keeps the table from widening that one
  // only where a word can be that long (the box is css a page pays for), and where the table is mirrored, to turn the word back
  const long = heads(cal).some((h) => h.short.length > 3)
  const headText = (id: string, child: Node): Node => (flip || long ? box(`${id}f`, 'Column', { direction: 'row', justify: 'center', width: px(cell), ...mirror }, [child], {}, 'row') : child)
  /** `۱ش` puts its digit and letter by the paragraph's direction */
  const rtlText = (n: Node): Node => (o.rtl ? { ...n, props: { ...n.props, dir: 'rtl' } } : n)
  /** the corners at the side a week starts and ends on; core turns a radius on a right-to-left page itself */
  const [startSide, endSide] = flip ? [R(0, r, r, 0), R(r, 0, 0, r)] : [R(r, 0, 0, r), R(0, r, r, 0)]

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
  const open = { bg: CLEAR, radius: corner }
  const hovers = { hover: { bg: soft, color: onSoft }, darkHover: { bg: hoverDark } }
  const picks = { hover: chosen, darkHover: { bg: hoverDark, color: onSoft } }
  // A day is two nodes: the box carries what differs from day to day (fill, corner, colour), and the button one of four styles. core writes one rule with every
  // declaration for each distinct style, about 450 bytes a button's and 100 a box's, and a page has 16,000.
  type Btn = { base: Decl; hover?: Decl; darkHover?: Decl }
  const plain: Btn = { base: open, ...hovers }
  const on: Btn = { base: { ...chosen, radius: corner }, ...picks }
  const end: Btn = { base: { ...chosen, radius: all }, ...picks }
  // forced colours drop the fill and repaint a clear border: a day in a range's middle keeps a mark there
  // shadcn's dark hover there is half the soft fill over the page; the box under it has the full one, so half the page over the box paints the same
  const mid: Btn = { base: { bg: CLEAR, radius: none }, hover: { bg: CLEAR, color: onSoft }, darkHover: { bg: alpha('background', 0.5) } }
  type Look = { box?: Decl; btn: Btn }
  const looks: Record<DayKind, Look> = {
    plain: { btn: plain },
    today: { box: { bg: soft, radius: all, color: onSoft }, btn: plain },
    outside: { box: { color: muted }, btn: plain },
    // shadcn halves the cell and the button both
    off: { box: { opacity: 0.25, color: muted }, btn: { base: open } },
    booked: { box: { color: muted }, btn: { base: { ...open, opacity: 0.5, strike: true } } },
    // no button at all: it takes no focus and is not read out; the box keeps the place. Drawn only for a `min` or `max`: the module hides it itself
    gone: { btn: { base: { ...open, hidden: true } } },
    on: { btn: on },
    ontoday: { box: { bg: soft, radius: none }, btn: on },
    from: { box: { bg: soft, radius: startSide }, btn: end },
    mid: { box: { bg: soft, radius: none, color: onSoft }, btn: mid },
    mids: { box: { bg: soft, radius: startSide, color: onSoft }, btn: mid },
    mide: { box: { bg: soft, radius: endSide, color: onSoft }, btn: mid },
    to: { box: { bg: soft, radius: endSide }, btn: end },
  }
  /** A day: its box paints today, a range and the colour, the button a chosen day. */
  const dayBox = (boxId: string, btnId: string, kind: DayKind, words: string, price?: { id: string; words: string }): Node => {
    const look = looks[kind]
    const button = square(btnId, 'Day', words, {}, {}, kind === 'gone' || kind === 'booked' || kind === 'off' ? { disabled: true } : {})
    // the custom-days price: text-xs gives it a 16px line under the number, so number, 4px, price
    const room = price && kind !== 'outside' && kind !== 'off' && kind !== 'gone' ? { padding: [0, 0, 20, 0] as [number, number, number, number] } : undefined
    const filled = look.btn === on || look.btn === end || look.btn === mid
    const base: Decl = { ...button.style!.base, border: { width: filled ? 1 : 0, color: CLEAR }, weight: 400, lineHeight: 1, ...look.btn.base, ...room }
    // the colour is the box's unless the button's own says otherwise, and a day holds no icon
    if (!look.btn.base.color) delete base.color
    delete base.gap
    delete base.bgClip
    // a day that cannot be chosen (off, booked, not drawn) has no hover: the ghost button's own layers go
    button.style = { ...button.style, base, focus: { outline: 'none', shadow: [ring] }, hover: look.btn.hover, darkHover: look.btn.darkHover }
    delete button.style.disabled
    if (!look.btn.hover) delete button.style.hover
    if (!look.btn.darkHover) delete button.style.darkHover
    const inner: Node[] = [button]
    // the price of the custom-days example, under the number and inside the fill (a button holds one label); a press on it is read from the cell
    if (price) {
      inner.push(text(price.id, 'Price', price.words, { position: 'absolute', inset: { bottom: px(Math.max(0, (cell - 30) / 2)), left: px(0) }, width: FULL, textAlign: 'center', size: 12, lineHeight: 1, opacity: 0.7, ...(look.btn.base.color === chosen.color && { color: chosen.color }) }))
    }
    return { id: boxId, kind: 'box', name: 'Day box', slot: {}, style: { base: { position: 'relative', width: px(cell), height: px(cell), ...mirror, ...look.box } }, children: inner }
  }
  const dayCell = (id: string, k: number, inner: Node): Node => ({ id: `${id}c${k}`, kind: 'table-cell', name: 'Cell', slot: {}, style: { base: { padding: [8, 0, 0, 0], width: px(cell) } }, children: [inner] })
  const priceOf = (kind: DayKind, d: Date) => (kind === 'outside' || kind === 'gone' ? ' ' : o.prices![d.getDay() % 6 === 0 ? 1 : 0])
  /** One of each look, hidden: the module copies their classes onto the days. */
  // a swatch is some 500 bytes of css and a page has 16,000: only the looks these settings can lead to. The module draws one it has none of as plain.
  const limited = o.caption === 'dropdown' || !!o.min || !!o.max
  const drawn = (k: DayKind) =>
    k === 'from' || k === 'mid' || k === 'mids' || k === 'mide' || k === 'to' ? mode === 'range' : k === 'booked' ? booked.size > 0 : k === 'off' ? limited : k !== 'gone'
  const swatches = box('sw', 'Day looks', { hidden: true }, DAY_KINDS.filter(drawn).map((k) => dayBox(`sw${k}x`, `sw${k}d`, k, '1', o.prices ? { id: `sw${k}p`, words: ' ' } : undefined)))

  const monthNodes = (i: number, start: Date, count: number): Node => {
    const p = `m${i}`
    const { weeks, used } = grid(start, cal)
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
        ...heads(cal).map((h, k): Node => ({ id: `${p}h${k}`, kind: 'table-cell', name: h.long, slot: {}, style: { base: { width: px(cell), padding: 0, textAlign: 'center', size: 12.8, weight: 400, lineHeight: o.weekdayLine ?? 1.5, color: c('muted-foreground') } }, children: [headText(`${p}h${k}`, rtlText(text(`${p}h${k}t`, 'Weekday', h.short, {})))] })),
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
            ? [{ id: `${id}n`, kind: 'table-cell' as const, name: 'Week number', slot: {}, style: { base: { width: px(cell), padding: [8, 0, 0, 0] as [number, number, number, number], ...hidden } }, children: [box(`${id}nb`, 'Number', { direction: 'row', align: 'center', justify: 'center', height: px(cell), ...mirror }, [text(`${id}nt`, 'Number', String(weekNumber(week[0], cal)).padStart(2, '0'), { size: 12.8, lineHeight: o.weekdayLine ?? 1.5, color: c('muted-foreground') })], {}, 'row')] }]
            : []),
          ...week.map((d, k) => {
            const outside = monthStart(d, cal).getTime() !== start.getTime()
            const kind = dayKind(mark(d, mode, picked), { column: k, today: same(d, today), outside, off: out(d), booked: booked.has(iso(d)), gone: outside && out(d) })
            const node = dayCell(id, k, dayBox(`${id}x${k}`, `${id}d${k}`, kind, label(d, cal), o.prices ? { id: `${id}p${k}`, words: priceOf(kind, d) } : undefined))
            if (gone) node.style!.base = { ...node.style!.base, ...hidden }
            return node
          }),
        ],
      }
    })
    return box(p, 'Month', { gap: 16 }, [
      box(`${p}nav`, 'Heading', { direction: 'row', align: 'center', justify: 'center', height: px(cell), width: px(cell * (o.weekNumbers ? 8 : 7)) }, [caption], {}, 'row'),
      { id: `${p}t`, kind: 'table', name: 'Days', slot: {}, props: { header: true }, style: { base: { width: px(cell * (o.weekNumbers ? 8 : 7)), color: fg, ...mirror } }, children: [head, ...rows] },
    ], {}, 'column')
  }

  const count = o.months ?? 1
  const first = monthStart(add(parseIso(o.month)!, 14), cal)
  const pad = o.pad ?? { top: v.pad, left: v.pad, right: v.pad }
  const unfit = (dir: 'prev' | 'next') => (dir === 'prev' ? !!parseIso(o.min) && iso(add(first, -1)) < o.min! : !!parseIso(o.max) && iso(addMonths(first, count, cal)) > o.max!)
  /** A month button, at its side in pixels and not at the line's start, so that a right-to-left page does not move it under its arrow. */
  const nav = (dir: 'prev' | 'next', i: number): Node => {
    const left = (dir === 'prev') !== !!o.rtl
    const name = dir === 'prev' ? 'Previous month' : 'Next month'
    const button = square(`m${i}${dir}`, name, (dir === 'prev' ? o.words?.prevLabel : o.words?.nextLabel) ?? `Go to the ${name.replace('month', 'Month')}`, { iconSize: 16, ...(unfit(dir) && { opacity: 0.5 }) }, { darkHover: { bg: hoverDark } }, { icon: left ? 'chevron-left' : 'chevron-right', iconOnly: true })
    // a right-to-left site swaps the sides the columns stand off
    const [onLeft, onRight] = o.rtl === 'site' ? [pad.right, pad.left] : [pad.left, pad.right]
    return box(`m${i}${dir}b`, name, { position: 'absolute', inset: { top: px(pad.top), ...(left ? { left: px(onLeft) } : { right: px(onRight) }) } }, [button])
  }
  const navs = [nav('prev', 0), nav('next', count - 1)]
  const around: Decl = { position: 'relative', width: 'fit', padding: [pad.top, pad.right, pad.top, pad.left] }
  /** shadcn's custom days are 40 px on a phone, not 48: every size that is a count of cells shrinks with them */
  const phone = (n: Node): Node => {
    const layer: Decl = {}
    for (const k of ['width', 'height', 'minHeight'] as const) {
      const v = n.style?.base?.[k] as { n: number } | undefined
      if (v?.n && v.n % cell === 0) layer[k] = px((v.n / cell) * 40)
    }
    if (n.name === 'Price') layer.inset = { bottom: px(5), left: px(0) }
    // a box's own line would push an inline button down
    if (n.name === 'Day box') layer.lineHeight = 0.8
    return { ...n, ...(Object.keys(layer).length && { style: { ...n.style, phone: { ...n.style?.phone, ...layer } } }), ...(n.children && { children: n.children.map(phone) }) }
  }
  const sized = (n: Node): Node => (cell > 40 ? phone(n) : n)
  // one month is the body itself: a level less, so that a form may hold the calendar (core takes 12)
  if (count === 1) {
    const month = monthNodes(0, first, 1)
    return sized({ ...month, id: 'body', style: { base: { ...month.style!.base, ...around } }, children: [...navs, ...month.children!, swatches] })
  }
  // on a phone the months are one column, first month on top either way. No column a month: the grid holds the headings and the tables itself (core takes 12 levels)
  const months = Array.from({ length: count }, (_, i) => monthNodes(i, addMonths(first, i, cal), count))
  const sheet: Node = {
    id: 'body',
    kind: 'grid',
    name: 'Months',
    slot: {},
    props: { cols: count, tabletCols: count, phoneCols: 1 },
    style: { base: { gap: 16, ...around } },
    // a table the grid stretched would share the height out to its rows: a month of five weeks beside one of six
    // the reading order is month by month; `order` puts the headings on the grid's first row and the tables on its second (and, mirrored, the later month first)
    children: [
      ...navs,
      ...months.flatMap((m, i) =>
        m.children!.map((n, part) => {
          const order = part * 2 - (flip ? i : 0)
          const table = n.kind === 'table' && { height: 'fit' as const }
          return { ...n, style: { ...n.style, base: { ...n.style?.base, ...table, ...(order && { order }) }, ...(order && { phone: { ...n.style?.phone, order: 0 } }) } }
        }),
      ),
      swatches,
    ],
  }
  return sized(sheet)
}

/** Where the calendar sits: its own bordered panel (`rounded-lg border`), a Card around it (`p-0`), or nothing (a popover is the frame). */
export function calendarFrame(style: StyleName, kind: 'border' | 'card' | 'none', [body, foot]: Node[], space = 0): Node {
  const v = cardValues[style]
  const ring = ringOf(style === 'rhea' ? 'card-ring-rhea' : 'card-ring')
  const sm = { style: 'shadcn-shadow-sm' }
  const line = (color: typeof ring.light) => ({ x: 0, y: 0, blur: 0, spread: 1, color })
  const base: Decl = { gap: 0, width: 'fit' }
  if (kind === 'border') Object.assign(base, { bg: c('background'), border: { width: 1, color: c('border') }, radius: 10, ...(style === 'new-york' && { radius: 8, shadow: [{ style: 'shadcn-shadow-sm' }] }) })
  if (kind === 'card')
    Object.assign(base, { bg: c('card'), color: c('card-foreground'), radius: v.radius, overflow: 'clip', ...(v.edge === 'border' ? { border: { width: 1, color: c('border') }, shadow: [{ style: 'shadcn-shadow-sm' }] } : { shadow: [line(ring.light), ...(v.shadow ? [sm] : [])] }) })
  // the frame becomes the island (calendar-block.ts), and one month's body is the frame itself: core takes 12 levels, and a page, a section, a box and a form are 4
  const one = body.kind !== 'grid'
  const { gap: below, ...around } = one ? body.style!.base! : ({} as Decl)
  Object.assign(base, around)
  delete base.gap
  // an island takes no colour: a Card's goes to what it holds
  const { color } = base
  delete base.color
  const inked = (n: Node): Node =>
    !color || n.style?.base?.hidden || n.style?.base?.color ? n : n.kind === 'grid' ? { ...n, children: n.children!.map(inked) } : { ...n, style: { ...n.style, base: { ...n.style?.base, color } } }
  if (foot) base.padding = [space, 0, style === 'nova' ? 0 : space, 0]
  const [, right, , left] = (around.padding ?? [0, 0, 0, 0]) as number[]
  const own = !one
    ? [body]
    : body.children!.map((n): Node => {
        const d = n.style?.base
        if (d?.hidden) return n
        // a month button is placed from the frame's edge, which the padding above a footer's calendar now lies inside
        if (d?.position === 'absolute') return foot ? { ...n, style: { ...n.style, base: { ...d, inset: { ...d.inset, top: { n: (d.inset!.top as { n: number }).n + space, unit: 'px' } } } } } : n
        const margin: [number, number, number, number] = [0, foot ? right : 0, n.kind === 'table' ? 0 : (below as number), foot ? left : 0]
        return margin.some(Boolean) ? { ...n, style: { ...n.style, base: { ...d, margin } } } : n
      })
  const after = foot && { ...foot, style: { ...foot.style, base: { ...foot.style!.base, margin: [space, 0, 0, 0] as [number, number, number, number] } } }
  return { id: 'frame', kind: 'box', name: 'Calendar', slot: {}, style: { base, ...(kind === 'card' && ring.dark && { dark: { shadow: [line(ring.dark), ...(v.shadow ? [sm] : [])] } }) }, children: (after ? [...own, after] : own).map(inked) }
}
