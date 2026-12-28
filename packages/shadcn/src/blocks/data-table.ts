import type { BlockDef, Node, Setting, StateDecl } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { tableValues } from '../styles/table.ts'
import { checkboxValues } from '../styles/tick.ts'
import { buttonKit } from './button.ts'
import { menuParts, type MenuRow } from './dropdown-menu.ts'
import { inputKit } from './input.ts'
import { capsules } from './icon-shape.ts'
import { lucideShape } from './lucide.ts'
import { anchoredPlace, type Decl } from './popup.ts'

// shadcn.data-table: data-table-demo.tsx at c666d3cf (TanStack table) over the kit's table, checkbox, input, dropdown-menu and button.
// Core states do what css can: a row's box fills it, and a Columns item hides its column. Sorting, filtering, "select all", the count and the pages are the module's (islands/data-table.ts).
const px = (n: number) => ({ n, unit: 'px' as const })

export type Payment = { id: string; status: string; email: string; amount: string }
export type Words = { filter: string; columns: string; status: string; email: string; amount: string; previous: string; next: string; count: string; empty: string; actions: string; copy: string; customer: string; details: string; open: string; selectAll: string; selectRow: string }
const EN: Words = { filter: 'Filter emails...', columns: 'Columns', status: 'Status', email: 'Email', amount: 'Amount', previous: 'Previous', next: 'Next', count: '0 of 5 row(s) selected.', empty: 'No results.', actions: 'Actions', copy: 'Copy payment ID', customer: 'View customer', details: 'View payment details', open: 'Open menu', selectAll: 'Select all', selectRow: 'Select row' }
// data-table-rtl.tsx's Arabic strings
const AR: Words = { filter: 'تصفية البريد الإلكتروني...', columns: 'الأعمدة', status: 'الحالة', email: 'البريد الإلكتروني', amount: 'المبلغ', previous: 'السابق', next: 'التالي', count: '0 من 5 صف(وف) محدد.', empty: 'لا توجد نتائج.', actions: 'الإجراءات', copy: 'نسخ معرف الدفع', customer: 'عرض العميل', details: 'عرض تفاصيل الدفع', open: 'فتح القائمة', selectAll: 'تحديد الكل', selectRow: 'تحديد الصف' }
const DATA: Payment[] = [
  { id: 'm5gr84i9', status: 'Success', email: 'ken99@example.com', amount: '$316.00' },
  { id: '3u1reuv4', status: 'Success', email: 'abe45@example.com', amount: '$242.00' },
  { id: 'derv1ws0', status: 'Processing', email: 'monserrat44@example.com', amount: '$837.00' },
  { id: '5kma53ae', status: 'Success', email: 'silas22@example.com', amount: '$874.00' },
  { id: 'bhqecj4p', status: 'Failed', email: 'carmella@example.com', amount: '$721.00' },
]
const AR_STATUS: Record<string, string> = { Success: 'ناجح', Processing: 'قيد المعالجة', Failed: 'فشل' }
const COLUMNS = ['status', 'email', 'amount'] as const

// filled outlines of the round-capped strokes: a shape's own stroke has butt caps (gap shape-stroke-caps)
const UP_DOWN = capsules([[[21, 16], [17, 20], [13, 16]], [[17, 20], [17, 4]], [[3, 8], [7, 4], [11, 8]], [[7, 4], [7, 20]]], 2)
const CHEVRON = capsules([[[6, 9], [12, 15], [18, 9]]], 2)
const filled = (id: string, d: string): Node => ({ id, kind: 'shape', name: 'Icon', slot: {}, placement: { mode: 'behind', x: 0, y: 0 }, props: { geometry: { type: 'path', d, view: [24, 24] }, fill: 'currentColor' }, style: { base: { width: px(16), height: px(16) } } })
const text = (id: string, name: string, words: string, base: Decl = {}): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base: { margin: 0, ...base } } })

/** The parts of a style's data table. */
function dataTableParts(style: StyleName) {
  const t = tableValues[style]
  const box = checkboxValues[style]
  const { styleOf } = buttonKit(style)
  const menu = menuParts(style)
  const line = { width: 1, color: c('border') }
  const transition = { what: 'colour', ms: t.rowMs, ease: 'smooth' } as const
  // a button with an icon after its words, measured on each style's reference page: the side paddings and the widths of Columns and Email, English then Arabic
  const after = {
    'new-york': { pl: 12, pr: 12, columns: [108, 89], sort: [83.5, 136] },
    nova: { pl: 10, pr: 8, columns: [100, 83], sort: [77.5, 130] },
    rhea: { pl: 12, pr: 10, columns: [104, 87], sort: [81.5, 134] },
  }[style]
  /** A button in a cell sits in a column: an inline button alone would add the line's descent under it. */
  const boxed = (id: string, ...children: Node[]): Node => ({ id, kind: 'column', name: 'Holder', slot: {}, style: { base: { align: 'start' } }, children })

  /** A 16 px tick box as a button: `state` (declared on the table) is off or on. A core `field` needs a form, and a static form takes one box per posted name. */
  const tick = (id: string, label: string, state: string): Node => ({
    id,
    kind: 'button',
    name: label,
    slot: {},
    props: { label, icon: 'check', iconOnly: true },
    on: [{ on: 'click', do: { step: state, by: 1, over: ['off', 'on'] } }],
    style: {
      base: { width: px(16), height: px(16), minHeight: px(16), padding: 0, radius: box.radius, border: { width: 1, color: box.border }, bg: box.fill.light, color: TRANSPARENT, iconSize: 14, position: 'relative', ...(box.xs ? { shadow: { style: 'shadcn-shadow-xs' } } : {}) },
      // dark:bg-input/30 as an image: a dark `bg` would paint over the ticked fill (gap dark-after-state), as tick.ts does
      ...(box.fill.dark ? { dark: { gradient: { angle: 0, stops: [{ color: box.fill.dark, at: 0 }, { color: box.fill.dark, at: 100 }] } } } : {}),
      focus: { outline: 'none', borderColor: c('ring'), shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: box.ring }] },
      // shadcn's header box when only some rows are ticked (`indeterminate`, the script's state): the check on the unfilled box
      when: [{ state, is: 'on', decl: { bg: c('primary'), borderColor: c('primary'), color: c('primary-foreground') } }, ...(state === 'all' ? [{ state: 'some', is: 'on', decl: { color: c('foreground') } }] : [])],
    } as never,
  })

  const cell = (id: string, name: string, children: Node[], base: Decl, col?: string): Node => ({
    id,
    kind: 'table-cell',
    name,
    slot: {},
    style: { base, ...(col ? { when: [{ state: col, is: 'off', decl: { hidden: true } }] } : {}) },
    children,
  })
  const headBase: Decl = { padding: [0, t.headPx, 0, t.headPx], height: px(t.headHeight), weight: t.weight, textAlign: 'start' }
  const bodyBase: Decl = { padding: t.cellPad }
  // `[&:has([role=checkbox])]:pr-0`
  const boxPad = (base: Decl, top: number): Decl => ({ ...base, padding: [top, 0, top, t.cellPad] })

  /** A button with a shape after its label, `width` wide: core draws a button's own icon before the label only, and a placed shape needs a fixed x. */
  const trailing = (s: NonNullable<Node['style']>, width: number, icon: Node): { style: NonNullable<Node['style']>; children: Node[] } => {
    const border = (s.base as { border?: unknown }).border ? 2 : 0
    const h = (s.base as { height: { n: number } }).height.n
    return { style: { ...s, base: { ...s.base, width: px(width), justify: 'start', position: 'relative', padding: [0, after.pr, 0, after.pl] } } as never, children: [{ ...icon, placement: { mode: 'behind', x: width - border - 16 - after.pr, y: (h - border - 16) / 2 } }] }
  }

  /** One body row of payment `n` (1 up). Its real cells move when the script sorts. */
  const row = (n: number, p: Payment, w: Words, last: boolean): Node => {
    const at = anchoredPlace('bottom', 'end', 4)
    const rows: MenuRow[] = [{ t: 'label', text: EN.actions }, { t: 'item', text: EN.copy }, { t: 'sep' }, { t: 'item', text: EN.customer }, { t: 'item', text: EN.details }]
    const words: Record<string, string> = { [EN.actions]: w.actions, [EN.copy]: w.copy, [EN.customer]: w.customer, [EN.details]: w.details }
    const pid = `menu${n}`
    // the menu's parts are named by their English words: give each row's its own ids, then write the look's words
    const own = (node: Node): Node => {
      const out: Node = { ...node, id: node.id === pid ? pid : `${node.id.slice(0, 19)}${n}` }
      const props = node.props as { label?: string; runs?: { text: string }[] } | undefined
      if (props?.label && words[props.label]) out.props = { ...props, label: words[props.label] } as never
      if (props?.runs) out.props = { ...props, runs: props.runs.map((r) => ({ ...r, text: words[r.text] ?? r.text })) } as never
      if (props?.label === EN.copy) out.on = [{ on: 'click', do: { copy: `pid${n}` } }]
      if (node.children) out.children = node.children.map(own)
      return out
    }
    // New York's `h-8 w-8`; nova's and rhea's demo draws the 24 px icon button
    const side = style === 'new-york' ? 32 : 24
    // icon-xs draws a 12 px svg (size-3)
    const icon = style === 'new-york' ? 16 : 12
    const trigger = styleOf('ghost', style === 'new-york' ? 'icon' : 'icon-xs')
    // a placed shape counts from inside the 1 px border nova's and rhea's buttons have
    const at0 = (side - icon) / 2 - ((trigger.base as { border?: unknown }).border ? 1 : 0)
    return {
      id: `r${n}`,
      kind: 'table-row',
      name: `Row ${n}`,
      slot: {},
      style: { base: { ...(last ? {} : { borderBottom: line }), transition }, hover: { bg: c('muted-50') }, when: [{ state: `s${n}`, is: 'on', decl: { bg: c('muted') } }] },
      children: [
        cell(`r${n}c0`, 'Select', [boxed(`hold${n}`, tick(`box${n}`, w.selectRow, `s${n}`))], boxPad(bodyBase, t.cellPad)),
        cell(`r${n}c1`, 'Status cell', [text(`r${n}status`, 'Status', p.status)], bodyBase, 'cstatus'),
        cell(`r${n}c2`, 'Email cell', [text(`r${n}email`, 'Email', p.email)], bodyBase, 'cemail'),
        cell(`r${n}c3`, 'Amount cell', [text(`r${n}amount`, 'Amount', p.amount, { weight: 500, textAlign: 'end' })], bodyBase, 'camount'),
        cell(`r${n}c4`, 'Actions', [boxed(`acts${n}`,
          {
            id: `more${n}`,
            kind: 'button',
            name: w.open,
            slot: {},
            props: { label: '', command: 'toggle-popover', opens: pid },
            style: { ...trigger, base: { ...trigger.base, width: px(side), height: px(side), position: 'relative' } } as never,
            children: [lucideShape(`more${n}i`, 'ellipsis', at0, at0, icon, w.open)],
          },
          own(menu.panel(rows, at.base, at.open, true, [], { id: pid, width: 190 })),
          text(`pid${n}`, 'Payment ID', p.id, { hidden: true }),
        )], bodyBase),
      ],
    }
  }
  return { after, t, tick, boxed, cell, headBase, bodyBase, boxPad, trailing, row, styleOf, menu, line, transition }
}

/** One body row, for `dashboard-01` to reuse: its tick's state `s<n>` and the column states have to be declared above it. */
export const dataTableRow = (style: StyleName, n: number, p: Payment, w: Words = EN, last = false): Node => dataTableParts(style).row(n, p, w, last)

function tree(style: StyleName, w: Words, data: Payment[]): Node {
  const { after, t, tick, boxed, cell, headBase, boxPad, trailing, row, styleOf, menu, line, transition } = dataTableParts(style)
  const at = anchoredPlace('bottom', 'end', 4)

  const input = structuredClone(inputKit(style).looks[0].tree)
  input.id = 'filter'
  input.name = 'Filter'
  // no label of its own, so its words are the input's: the field's label weight and leading would reach them
  input.style = { ...input.style, base: { ...input.style!.base, weight: 400, lineHeight: 20 / 14, height: input.style!.base!.minHeight } }
  input.props = { name: 'name', input: 'search', post: 'search', placeholder: w.filter }

  // the columns menu: built with the English ids, then relabelled
  const names: Record<string, string> = { status: w.status, email: w.email, amount: w.amount }
  const colPanel = menu.panel(COLUMNS.map((k) => ({ t: 'check' as const, text: k, on: true })), at.base, at.open, true, [], { id: 'colpanel', width: 150 })
  const relabel = (node: Node) => {
    const p = node.props as { label?: string; runs?: { text: string }[] } | undefined
    if (p?.label && p.label in names) node.props = { ...p, label: names[p.label] } as never
    node.children?.forEach(relabel)
  }
  relabel(colPanel)

  const outline = styleOf('outline')
  const columns: Node = {
    id: 'cols',
    kind: 'column',
    name: 'Columns menu',
    slot: {},
    style: { base: { width: 'fit' } },
    children: [
      { id: 'colsbtn', kind: 'button', name: 'Columns', slot: {}, props: { label: w.columns, command: 'toggle-popover', opens: 'colpanel' }, ...trailing(outline, after.columns[w === EN ? 0 : 1], filled('colsicon', CHEVRON)) },
      colPanel,
    ],
  }

  const sortBtn: Node = { id: 'sort', kind: 'button', name: 'Sort by email', slot: {}, props: { label: w.email }, ...trailing(styleOf('ghost'), after.sort[w === EN ? 0 : 1], filled('sorticon', UP_DOWN)) }

  const head: Node = {
    id: 'head',
    kind: 'table-row',
    name: 'Header row',
    slot: {},
    style: { base: { borderBottom: line, transition }, hover: { bg: c('muted-50') } },
    children: [
      cell('h0', 'Select all', [boxed('holdall', tick('boxall', w.selectAll, 'all'))], boxPad(headBase, 0)),
      cell('h1', 'Status head', [text('h1t', 'Status', w.status)], headBase, 'cstatus'),
      cell('h2', 'Email head', [boxed('holdsort', sortBtn)], headBase, 'cemail'),
      cell('h3', 'Amount head', [text('h3t', 'Amount', w.amount, { textAlign: 'end' })], headBase, 'camount'),
      cell('h4', 'Actions head', [], headBase),
    ],
  }
  const none: Node = {
    id: 'none',
    kind: 'table-row',
    name: 'No results',
    slot: {},
    style: { base: {} },
    // the script shows this cell when a filter leaves no row
    children: [{ ...cell('nonec', 'Empty cell', [text('nonet', 'Empty', w.empty, { textAlign: 'center' })], { hidden: true, height: px(96) }), props: { span: 5 } }],
  }

  const pager = (id: string, label: string): Node => {
    const s = styleOf('outline', 'sm')
    return { id, kind: 'button', name: id === 'prev' ? 'Previous' : 'Next', slot: {}, props: { label, disabled: true }, style: { ...s, base: { ...s.base, opacity: 0.5 } } as never }
  }

  // at most 8 states a node: the columns' on the root (the menu and every cell read them), the ticks' on the frame
  const states = (names: string[], initial: string): StateDecl[] => names.map((name) => ({ name, values: ['off', 'on'], initial }))
  const picture: Node = {
    id: 'wrap',
    kind: 'column',
    name: 'Data table',
    slot: {},
    state: states(COLUMNS.map((k) => `c${k}`), 'on'),
    style: { base: { width: 'fill' } },
    children: [
      {
        id: 'bar',
        kind: 'row',
        name: 'Toolbar',
        slot: {},
        style: { base: { justify: 'between', align: 'center', gap: 0, padding: [16, 0, 16, 0] }, phone: { direction: 'row' } } as never,
        children: [
          { id: 'fform', kind: 'form', name: 'Filter form', slot: { grow: 1 }, required: false, style: { base: { maxWidth: px(384) } }, children: [input] } as Node,
          columns,
        ],
      },
      {
        id: 'frame',
        kind: 'column',
        name: 'Frame',
        slot: {},
        state: states(['all', 'some', ...data.map((_, i) => `s${i + 1}`)], 'off'),
        style: { base: { width: 'fill', border: { width: 1, color: c('border') }, radius: 8, overflow: 'scroll-x' } },
        children: [{ id: 'tbl', kind: 'table', name: 'Grid', slot: {}, props: { header: true }, style: { base: { width: 'fill', size: t.font, lineHeight: t.line / t.font, color: c('foreground'), nowrap: true } }, children: [head, ...data.map((p, i) => row(i + 1, p, w, i === data.length - 1)), none] }],
      },
      {
        id: 'foot',
        kind: 'row',
        name: 'Footer',
        slot: {},
        style: { base: { align: 'center', justify: 'end', gap: 8, padding: [16, 0, 16, 0] }, phone: { direction: 'row' } } as never,
        children: [
          { ...text('count', 'Selected count', w.count, { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') }), slot: { grow: 1 } },
          pager('prev', w.previous),
          pager('next', w.next),
        ],
      },
    ],
  }
  return { id: 'root', kind: 'island', name: 'Data table', slot: {}, props: { island: 'shadcn-data-table' }, style: { base: { width: 'fill' } }, children: [picture] }
}

/** shadcn.data-table in a style. */
export function dataTableKit(style: StyleName): BlockDef {
  const set = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.data-table',
    version: 1,
    name: 'Data table',
    category: 'content',
    guide:
      'A payments table with a filter box, a Columns menu, a tick box per row, a menu per row and Previous and Next. Five rows, each a status, an email, an amount and a payment id (r1status, r1email, r1amount, r1id and so on). Sorting by email, filtering, select all, the count and pages of 10 come from the kit\'s script; a tick and the Columns menu work without it. Looks: default, rtl. Site only.',
    looks: [
      { id: 'default', name: 'Default', tree: tree(style, EN, DATA) },
      { id: 'rtl', name: 'Right to left', tree: tree(style, AR, DATA.map((p) => ({ ...p, status: AR_STATUS[p.status], amount: `\u200f${p.amount.slice(1).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]).replace('.', '٫')}\u00a0US$` }))) },
    ],
    settings: [
      set('placeholder', 'Filter placeholder', 'filter.props.placeholder'),
      ...DATA.flatMap((_, i) => [
        set(`r${i + 1}status`, `Row ${i + 1} status`, `r${i + 1}status.props.runs`),
        set(`r${i + 1}email`, `Row ${i + 1} email`, `r${i + 1}email.props.runs`),
        set(`r${i + 1}amount`, `Row ${i + 1} amount`, `r${i + 1}amount.props.runs`),
        set(`r${i + 1}id`, `Row ${i + 1} payment id`, `pid${i + 1}.props.runs`),
      ]),
    ],
  }
}

export const dataTableBlock: BlockDef = dataTableKit('new-york')
