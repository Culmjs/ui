import type { BlockDef, Node, PropValue, Setting, SettingFn, StateDecl } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { tableValues } from '../styles/table.ts'
import { checkboxValues } from '../styles/tick.ts'
import { buttonKit } from './button.ts'
import { menuParts, type MenuRow } from './dropdown-menu.ts'
import { inputKit } from './input.ts'
import { capsules } from './icon-shape.ts'
import { lucideShape } from './lucide.ts'
import { anchoredPlace, expandedFill, type Decl } from './popup.ts'

// shadcn.data-table: data-table-demo.tsx at c666d3cf (TanStack table) over the kit's table, checkbox, input, dropdown-menu and button.
// Core states do what css can: a row's box fills it, and a Columns item hides its column. Sorting, filtering, "select all", the count and the pages are the module's (islands/data-table.ts).
const px = (n: number) => ({ n, unit: 'px' as const })

export type Payment = { id: string; status: string; email: string; amount: string }
export type Words = { filter: string; columns: string; status: string; email: string; amount: string; previous: string; next: string; count: string; empty: string; actions: string; copy: string; customer: string; details: string; open: string; selectAll: string; selectRow: string }
const EN: Words = { filter: 'Filter emails...', columns: 'Columns', status: 'Status', email: 'Email', amount: 'Amount', previous: 'Previous', next: 'Next', count: '{selected} of {total} row(s) selected.', empty: 'No results.', actions: 'Actions', copy: 'Copy payment ID', customer: 'View customer', details: 'View payment details', open: 'Open menu', selectAll: 'Select all', selectRow: 'Select row' }
// data-table-rtl.tsx's Arabic strings
const AR: Words = { filter: 'تصفية البريد الإلكتروني...', columns: 'الأعمدة', status: 'الحالة', email: 'البريد الإلكتروني', amount: 'المبلغ', previous: 'السابق', next: 'التالي', count: '{selected} من {total} صف(وف) محدد.', empty: 'لا توجد نتائج.', actions: 'الإجراءات', copy: 'نسخ معرف الدفع', customer: 'عرض العميل', details: 'عرض تفاصيل الدفع', open: 'فتح القائمة', selectAll: 'تحديد الكل', selectRow: 'تحديد الصف' }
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
const CHECK = capsules([[[20, 6], [9, 17], [4, 12]]], 3)
const filled = (id: string, d: string): Node => ({ id, kind: 'shape', name: 'Icon', slot: {}, placement: { mode: 'behind', x: 0, y: 0 }, props: { geometry: { type: 'path', d, view: [24, 24] }, fill: 'currentColor' }, style: { base: { width: px(16), height: px(16) } } })
const text = (id: string, name: string, words: string, base: Decl = {}): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base: { margin: 0, ...base } } })

const states = (names: string[], initial: string): StateDecl[] => names.map((name) => ({ name, values: ['off', 'on'], initial }))

/** The parts of a style's data table. */
function dataTableParts(style: StyleName) {
  const t = tableValues[style]
  const box = checkboxValues[style]
  const { styleOf } = buttonKit(style)
  const menu = menuParts(style)
  const line = { width: 1, color: c('border') }
  const transition = { what: 'colour', ms: t.rowMs, ease: 'smooth' } as const
  // a button with an icon after its words: its side paddings and the gap before the icon, so its width follows the words (measured on each style's reference page)
  const after = { 'new-york': { pl: 12, pr: 12, gap: 8 }, nova: { pl: 10, pr: 8, gap: 6 }, rhea: { pl: 12, pr: 10, gap: 6 } }[style]
  /** New York's own page sets no width (shadcn's `min-w-32`); Nova's and Rhea's preview `w-44`, `w-40` right to left. Wider where a language's words need it. */
  const fitted = (p: Node, w: Words): Node => ({ ...p, style: { ...p.style, base: { ...(p.style!.base as object), width: 'fit', minWidth: px(style === 'new-york' ? 128 : w === AR ? 160 : 176) } } as never })
  /** A button in a cell sits in a column: an inline button alone would add the line's descent under it. */
  const boxed = (id: string, ...children: Node[]): Node => ({ id, kind: 'column', name: 'Holder', slot: {}, style: { base: { align: 'start' } }, children })

  /** A 16 px tick box as a button: `state` (declared on the row, or on the frame for the header's) is off or on. A core `field` needs a form, and a static form takes one box per posted name.
   * The check is a shape that also names the button; it is not painted while the box is empty (opacity, which forced colours leave alone; a clear colour they replace). */
  const tick = (id: string, label: string, state: string): Node => ({
    id,
    kind: 'button',
    name: label,
    slot: {},
    // every control the module or the states script answers for is off until the module runs
    props: { label: '', disabled: true },
    on: [{ on: 'click', do: { step: state, by: 1, over: ['off', 'on'] } }],
    style: {
      base: { width: px(16), height: px(16), minHeight: px(16), padding: 0, radius: box.radius, border: { width: 1, color: box.border }, bg: box.fill.light, color: c('primary-foreground'), position: 'relative', ...(box.xs ? { shadow: { style: 'shadcn-shadow-xs' } } : {}) },
      // dark:bg-input/30 as an image: a dark `bg` would paint over the ticked fill (gap dark-after-state), as tick.ts does
      ...(box.fill.dark ? { dark: { gradient: { angle: 0, stops: [{ color: box.fill.dark, at: 0 }, { color: box.fill.dark, at: 100 }] } } } : {}),
      focus: { outline: 'none', borderColor: c('ring'), shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: box.ring }] },
      // shadcn's header box when only some rows are ticked (`indeterminate`, the script's state): the check on the unfilled box
      when: [{ state, is: 'on', decl: { bg: c('primary'), borderColor: c('primary') } }, ...(state === 'all' ? [{ state: 'some', is: 'on', decl: { color: c('foreground') } }] : [])],
    } as never,
    children: [{ id: `${id}i`, kind: 'shape', name: 'Check', slot: {}, placement: { mode: 'behind', x: 0, y: 0 }, props: { geometry: { type: 'path', d: CHECK, view: [24, 24] }, fill: 'currentColor', label }, style: { base: { width: px(14), height: px(14), opacity: 0 }, when: [{ state, is: 'on', decl: { opacity: 1 } }, ...(state === 'all' ? [{ state: 'some', is: 'on', decl: { opacity: 1 } }] : [])] } } as Node],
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

  /** A button with a shape after its label: the shape stands in the button's own end padding, counted from the end, so the width follows the words. */
  const trailing = (s: NonNullable<Node['style']>, icon: Node): { style: NonNullable<Node['style']>; children: Node[] } => {
    const border = (s.base as { border?: unknown }).border ? 2 : 0
    const h = (s.base as { height: { n: number } }).height.n
    const pad = after.pr + 16 + after.gap
    return { style: { ...s, base: { ...s.base, position: 'relative', padding: [0, pad, 0, after.pl] } } as never, children: [{ ...icon, placement: { mode: 'behind', from: 'end', x: after.pr, y: (h - border - 16) / 2 } } as Node] }
  }

  /** The one row menu of the table, shared by every row so a row adds no css: it has no anchor (core takes one button for an anchored layer), the kit's script places it at the pressed button and writes that row's payment ID into `pid` for Copy. */
  const rowMenu = (w: Words): Node => {
    const at = anchoredPlace('bottom', 'end', 4)
    const rows: MenuRow[] = [{ t: 'label', text: EN.actions }, { t: 'item', text: EN.copy }, { t: 'sep' }, { t: 'item', text: EN.customer }, { t: 'item', text: EN.details }]
    const words: Record<string, string> = { [EN.actions]: w.actions, [EN.copy]: w.copy, [EN.customer]: w.customer, [EN.details]: w.details }
    // the menu's parts are named by their English words; write the look's words
    const own = (node: Node): Node => {
      const out: Node = { ...node }
      const props = node.props as { label?: string; runs?: { text: string }[] } | undefined
      if (props?.label && words[props.label]) out.props = { ...props, label: words[props.label] } as never
      if (props?.runs) out.props = { ...props, runs: props.runs.map((r) => ({ ...r, text: words[r.text] ?? r.text })) } as never
      if (props?.label === EN.copy) out.on = [{ on: 'click', do: { copy: 'pid' } }]
      // the kit's menu keeps room for a shortcut after each item; these have none
      const pad = (node.style?.base as { padding?: number[] } | undefined)?.padding
      if (node.kind === 'button' && pad) out.style = { ...node.style, base: { ...node.style!.base, padding: [pad[0], pad[3], pad[2], pad[3]] } } as never
      if (node.children) out.children = node.children.map(own)
      return out
    }
    const panel = own(fitted(menu.panel(rows, at.base, at.open, true, [], { id: 'rowmenu' }), w))
    delete (panel.style!.base as { anchor?: unknown }).anchor
    return panel
  }

  /** One body row of payment `n` (1 up). Its real cells move when the script sorts. */
  const row = (n: number, p: Payment, w: Words, last: boolean): Node => {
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
      // its own states, so a row can be moved, deleted or added: ticked, and the last one shown (which draws no line under it)
      state: states(['sel', 'menued'], 'off').concat(states(['last'], last ? 'on' : 'off')),
      style: { base: { borderBottom: line, transition }, hover: { bg: c('muted-50') }, when: [{ state: 'menued', is: 'on', decl: { bg: c('muted-50') } }, { state: 'sel', is: 'on', decl: { bg: c('muted') } }, { state: 'last', is: 'on', decl: { borderBottom: { width: 0, color: c('border') } } }] },
      children: [
        // forced colours drop the chosen row's fill: a clear border, which they paint, marks it there
        cell(`r${n}c0`, 'Select', [{ id: `hold${n}`, kind: 'column', name: 'Holder', slot: {}, style: { base: { align: 'start', position: 'relative' } }, children: [tick(`box${n}`, w.selectRow, 'sel'), { id: `mark${n}`, kind: 'column', name: 'Chosen mark', slot: {}, style: { base: { position: 'absolute', inset: { left: px(-6), top: px(0), bottom: px(0) }, border: { width: 2, color: TRANSPARENT }, hidden: true }, when: [{ state: 'sel', is: 'on', decl: { hidden: false } }] } } as Node] } as Node], boxPad(bodyBase, t.cellPad)),
        cell(`r${n}c1`, 'Status cell', [text(`r${n}status`, 'Status', p.status)], bodyBase, 'cstatus'),
        cell(`r${n}c2`, 'Email cell', [text(`r${n}email`, 'Email', p.email)], bodyBase, 'cemail'),
        cell(`r${n}c3`, 'Amount cell', [text(`r${n}amount`, 'Amount', p.amount, { weight: 500, textAlign: w === AR ? 'start' : 'end' })], bodyBase, 'camount'),
        cell(`r${n}c4`, 'Actions', [boxed(`acts${n}`,
          {
            id: `more${n}`,
            kind: 'button',
            name: w.open,
            slot: {},
            // off until the kit's script runs: without it the menu cannot tell whose row it was opened from
            props: { label: '', disabled: true, command: 'toggle-popover', opens: 'rowmenu' },
            // core's `expanded` layer would fill every row's button, which all open one menu: the row's `menued` state fills this one (New York's has no fill)
            style: { ...trigger, base: { ...trigger.base, width: px(side), height: px(side), position: 'relative' }, ...(style === 'new-york' ? {} : { when: [{ state: 'menued', is: 'on', decl: { bg: c('muted') } }] }) } as never,
            children: [lucideShape(`more${n}i`, 'ellipsis', at0, at0, icon, w.open)],
          },
          text(`pid${n}`, 'Payment ID', p.id, { hidden: true }),
        )], bodyBase),
      ],
    }
  }
  return { after, t, fitted, tick, boxed, cell, headBase, bodyBase, boxPad, trailing, row, rowMenu, styleOf, menu, line, transition }
}

/** One body row, for `dashboard-01` to reuse, for any `n`: it holds its own tick state; the column states have to be declared above it. */
export const dataTableRow = (style: StyleName, n: number, p: Payment, w: Words = EN, last = false): Node => dataTableParts(style).row(n, p, w, last)

function tree(style: StyleName, w: Words, data: Payment[]): Node {
  const { t, fitted, tick, boxed, cell, headBase, boxPad, trailing, row, rowMenu, styleOf, menu, line, transition } = dataTableParts(style)
  const at = anchoredPlace('bottom', 'end', 4)

  const input = structuredClone(inputKit(style).looks[0].tree)
  input.id = 'filter'
  input.name = 'Filter'
  // no label of its own, so its words are the input's: the field's label weight and leading would reach them
  input.style = { ...input.style, base: { ...input.style!.base, weight: 400, lineHeight: 20 / 14, height: input.style!.base!.minHeight } }
  input.props = { name: 'name', input: 'search', post: 'search', placeholder: w.filter, disabled: true }

  // the columns menu: built with the English ids, then relabelled
  const names: Record<string, string> = { status: w.status, email: w.email, amount: w.amount }
  const colPanel = fitted(menu.panel(COLUMNS.map((k) => ({ t: 'check' as const, text: k, on: true })), at.base, at.open, true, [], { id: 'colpanel', logical: true }), w)
  const relabel = (node: Node) => {
    const p = node.props as { label?: string; runs?: { text: string }[] } | undefined
    if (p?.label && p.label in names) node.props = { ...p, label: names[p.label] } as never
    if (node.kind === 'button') node.props = { ...node.props, disabled: true } as never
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
      { id: 'colsbtn', kind: 'button', name: 'Columns', slot: {}, props: { label: w.columns, command: 'toggle-popover', opens: 'colpanel' }, ...trailing({ ...outline, ...expandedFill(style) }, filled('colsicon', CHEVRON)) },
      colPanel,
    ],
  }

  const sortBtn: Node = { id: 'sort', kind: 'button', name: 'Sort by email', slot: {}, props: { label: w.email, disabled: true }, ...trailing(styleOf('ghost'), filled('sorticon', UP_DOWN)) }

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
      cell('h3', 'Amount head', [text('h3t', 'Amount', w.amount, { textAlign: w === AR ? 'start' : 'end' })], headBase, 'camount'),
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
        state: states(['all', 'some'], 'off'),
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
          { ...text('count', 'Selected count', fill(w.count, 0, data.length), { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') }), slot: { grow: 1 } },
          // the count's words with its two named places, for the module
          text('counttpl', 'Count words', w.count, { hidden: true }),
          pager('prev', w.previous),
          pager('next', w.next),
        ],
      },
      rowMenu(w),
      // the pressed row's payment ID, for the menu's Copy
      text('pid', 'Pressed payment ID', '', { hidden: true }),
      // the rows after the first page (setting `later`), for the module
      text('later', 'Later rows', '', { hidden: true }),
    ],
  }
  return { id: 'root', kind: 'island', name: 'Data table', slot: {}, props: { island: 'shadcn-data-table' }, style: { base: { width: 'fill' } }, children: [picture] }
}

// Drawn from the right on a left-to-right page (setting `rtl` = mirror): the frame is flipped (core takes no `order` on a table's rows and cells), what each cell holds is flipped back,
// and everything with a side of its own swaps it. The tree, and with it what is read out and tabbed through, stays in the order it has. A right-to-left site (`site`) mirrors the page itself.
type Styled = { base?: Record<string, unknown> }
const swapAlign = (v: unknown) => (v === 'end' ? 'start' : 'end')
function turnOver(root: Node): Node {
  const edit = (n: Node, to: (base: Record<string, unknown>) => void) => {
    const base = { ...(n.style as Styled | undefined)?.base }
    to(base)
    n.style = { ...n.style, base } as never
  }
  const walk = (n: Node, inMenu: boolean, parent?: Node) => {
    const id = local(n)
    const menu = inMenu || /^(rowmenu|colpanel|sort|colsbtn)$/.test(id)
    if (id === 'frame') edit(n, (b) => (b.flip = { x: true }))
    if (parent?.kind === 'table-cell')
      edit(n, (b) => {
        b.flip = { x: true }
        if (n.kind === 'column') b.align = swapAlign(b.align)
      })
    if (id === 'bar' || id === 'foot') n.children?.forEach((c, i) => edit(c, (b) => (b.order = 0 - i)))
    // a text says its own direction, so its start and end turn with it; a button and the filter do not
    if (n.kind === 'field' || (menu && n.kind === 'button')) edit(n, (b) => (b.textAlign = swapAlign(b.textAlign)))
    if (n.kind === 'text') n.props = { ...n.props, dir: 'rtl' } as never
    if (menu)
      edit(n, (b) => {
        const p = b.padding as number[] | number | undefined
        if (Array.isArray(p)) b.padding = [p[0], p[3], p[2], p[1]]
        if (b.justify === 'start' || b.justify === 'end') b.justify = swapAlign(b.justify)
        if (b.anchor) b.anchor = { ...(b.anchor as { align: string }), align: swapAlign((b.anchor as { align: string }).align) }
      })
    const from = (n.placement as { from?: string } | undefined)?.from
    if (menu && from) n.placement = { ...n.placement, from: swapAlign(from) } as never
    if (/^mark\d+$/.test(id))
      edit(n, (b) => {
        const { left, right, ...rest } = b.inset as Record<string, unknown>
        b.inset = { ...rest, ...(left ? { right: left } : {}), ...(right ? { left: right } : {}) }
      })
    n.children?.forEach((c) => walk(c, menu, n))
  }
  const turned = structuredClone(root)
  walk(turned, false)
  return turned
}
/** The setting `rtl` as writes, not a function: core holds a block with either value as inserted only so, and the kit's allows cover it. They are what `turnOver` changes in `plain`, by the node's id. */
function rtlSetting(plain: Node): NonNullable<BlockDef['settings']>[number] {
  const mirror: Record<string, unknown> = {}
  const site: Record<string, unknown> = {}
  const isMap = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
  const diff = (a: unknown, b: unknown, path: string) => {
    if (JSON.stringify(a) === JSON.stringify(b)) return
    // down to one key of `style.base`, which is written whole: a key inside it written alone would leave its empty holder behind
    if (path.split('.').length < 4 && isMap(b) && (isMap(a) || a === undefined)) return [...new Set([...Object.keys(a ?? {}), ...Object.keys(b)])].forEach((k) => diff(a?.[k], b[k], `${path}.${k}`))
    if (a !== undefined) site[path] = a
    if (b !== undefined) mirror[path] = b
    else site[path] = a
  }
  const walk = (a: Node, b: Node) => {
    for (const k of ['style', 'props', 'placement'] as const) diff(a[k], b[k], `${local(a)}.${k}`)
    a.children?.forEach((c, i) => walk(c, b.children![i]!))
  }
  walk(plain, turnOver(plain))
  return {
    key: 'rtl',
    label: 'Right to left',
    type: 'select',
    options: [{ label: 'Drawn from the right, on a left-to-right site', value: 'mirror' }, { label: 'As the site reads (a right-to-left site mirrors it)', value: 'site' }],
    actions: [{ do: 'choose', options: { mirror: { write: mirror }, site: { write: site } }, default: 'site' }],
  } as never
}
// live's right-to-left preview parts the toolbar's two by 8 px (`gap-2`), which its left-to-right demo does not
const spaced = (root: Node) => {
  const bar = all(root, /^bar$/)[0]!
  bar.style = { ...bar.style, base: { ...(bar.style as Styled).base, gap: 8 } } as never
  return root
}
const fill = (words: string, selected: number, total: number) => words.replace('{selected}', String(selected)).replace('{total}', String(total))

// the table's own words, each written wherever it stands: a column's name in its head, the sort button and the Columns menu; a row menu's words in every row's menu, however many rows there are
const WORDS: [key: keyof Words, label: string, ids: RegExp][] = [
  ['columns', 'Columns button', /^colsbtn$/],
  ['status', 'Status column name', /^(h1t|tstatus)$/],
  ['email', 'Email column name', /^(sort|temail)$/],
  ['amount', 'Amount column name', /^(h3t|tamount)$/],
  ['previous', 'Previous button', /^prev$/],
  ['next', 'Next button', /^next$/],
  ['count', 'Selected count ({selected} and {total} stand for the numbers)', /^counttpl$/],
  ['empty', 'No results words', /^nonet$/],
  ['actions', 'Row menu title', /^labactions\d*$/],
  ['copy', 'Row menu: copy', /^tcopypaym/],
  ['customer', 'Row menu: customer', /^tviewcust/],
  ['details', 'Row menu: details', /^tviewpaym/],
  ['open', 'Row menu button name (screen readers)', /^more\d+i$/],
  ['selectAll', 'Header tick name (screen readers)', /^boxalli$/],
  ['selectRow', 'Row tick name (screen readers)', /^box\d+i$/],
]
const local = (n: Node) => n.id.slice(n.id.lastIndexOf('.') + 1)
const all = (root: Node, ids: RegExp): Node[] => [...(ids.test(local(root)) ? [root] : []), ...(root.children ?? []).flatMap((n) => all(n, ids))]
type Props = { label?: string; runs?: { text?: string }[] }
const wordFn = (key: keyof Words, ids: RegExp): SettingFn => ({
  read: (root) => {
    const p = all(root, ids)[0]?.props as Props | undefined
    return p?.runs ? p.runs.map((r) => r.text ?? '').join('') : p?.label
  },
  apply: (root, value) => {
    // core hands a setting's text to a `fn` as it was typed
    const words = String(value as PropValue)
    const write = (n: Node, text: string) => {
      const p = n.props as Props
      n.props = (p.runs ? { ...p, runs: [{ text }] } : { ...p, label: text }) as never
    }
    all(root, ids).forEach((n) => write(n, words))
    // the count drawn before the module runs (and without script)
    if (key === 'count') {
      const rows = all(root, /^r\d+$/).length
      all(root, /^count$/).forEach((n) => write(n, fill(words, 0, rows)))
    }
    return root
  },
})
// the rows after the first page: one hidden text, a row a line, which the module copies the first row for. `|` parts the values, so an amount may hold commas and quotes
const VALUES = ['Status', 'Email', 'Amount', 'Payment ID']
const textNodes = (n: Node): Node[] => [...(n.kind === 'text' ? [n] : []), ...(n.children ?? []).flatMap(textNodes)]
const laterFn: SettingFn = {
  read: (root) => (all(root, /^later$/)[0]?.props as Props | undefined)?.runs?.map((r) => r.text ?? '').join(''),
  apply: (root, value) => {
    const typed = Array.isArray(value) ? (value as ({ text: string } | { br: true })[]).map((r) => ('br' in r ? '\n' : r.text)).join('') : String(value)
    const lines = typed.split('\n').map((l) => l.trim()).filter(Boolean)
    const model = all(root, /^r\d+$/)[0]
    const holder = all(root, /^later$/)[0]
    if (!model || !holder) throw new Error('Keep one row in the table and the block\'s "Later rows" text: the later rows are copies of that row.')
    const names = [...VALUES, ...textNodes(model).filter((t) => !/(status|email|amount)$|^pid\d*$/.test(local(t))).map((t) => t.name)]
    lines.forEach((line, i) => {
      const n = line.split('|').length
      if (n !== names.length) throw new Error(`Line ${i + 1} has ${n} value(s), a row takes ${names.length}: ${names.join(' | ')}.`)
    })
    const text = lines.join('\n')
    if (text.length > 5000) throw new Error(`At most 5,000 characters, about 100 rows: this is ${text.length}.`)
    holder.props = { ...(holder.props as Props), runs: [{ text }] } as never
    // what is drawn before the module runs, and without script: the tree's own rows
    const words = all(root, /^counttpl$/)[0]?.props as Props | undefined
    const drawn = all(root, /^count$/)[0]
    if (words?.runs && drawn) drawn.props = { ...(drawn.props as Props), runs: [{ text: fill(words.runs.map((r) => r.text ?? '').join(''), 0, all(root, /^r\d+$/).length) }] } as never
    return root
  },
}
export const dataTableSettingFns = (): Record<string, SettingFn> => ({ 'shadcn.data-table.later': laterFn, ...Object.fromEntries(WORDS.map(([key, , ids]) => [`shadcn.data-table.${key}`, wordFn(key, ids)])) })

/** shadcn.data-table in a style. */
export function dataTableKit(style: StyleName): BlockDef {
  const set = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
  return {
    id: 'shadcn.data-table',
    version: 1,
    name: 'Data table',
    category: 'content',
    guide:
      'A payments table: filter, Columns menu, ticks, a row menu, pages of 10. Rows r1status, r1email and so on; setting "later" holds more, "Status | Email | Amount | ID" a line (5,000 characters, about 100). Without script only the tree\'s rows show. About 25,000 B of css: culm.json needs "limits": { "css": 32000 } (48000 beside a sidebar, four cards and a chart). Looks: default, rtl (on a right-to-left site: rtl=site; an added row or column is not turned: README). Site only.',
    looks: [
      { id: 'default', name: 'Default', tree: tree(style, EN, DATA) },
      { id: 'rtl', name: 'Right to left', tree: turnOver(spaced(tree(style, AR, DATA.map((p) => ({ ...p, status: AR_STATUS[p.status], amount: `\u200f${p.amount.slice(1).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]).replace('.', '٫')}\u00a0US$` }))))) },
    ],
    settings: [
      set('placeholder', 'Filter placeholder', 'filter.props.placeholder'),
      rtlSetting(tree(style, EN, DATA)),
      ...WORDS.map(([key, label]): Setting => ({ key, label, type: 'text', fn: `shadcn.data-table.${key}` })),
      { key: 'later', label: 'Rows after the first page, one a line: Status | Email | Amount | Payment ID', type: 'textarea', fn: 'shadcn.data-table.later' },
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
