import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { chooseOf } from './style.ts'
import type { Decl } from './style.ts'
import { tableValues, type TableValues } from '../styles/table.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn's Table (table.tsx): `w-full caption-bottom text-sm` in a `relative w-full overflow-x-auto` container; rows `border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted`
// (the last body row `border-0`); TableHead `h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground`; TableCell `p-2 align-middle whitespace-nowrap`;
// TableFooter `border-t bg-muted/50 font-medium`; TableCaption `mt-4 text-sm text-muted-foreground`.
// Core's table is one tbody (a first row of th when `header`) with no thead, tfoot or caption: the footer is a last row with the footer's paint and top line, the caption a text under the table.
// A table cell takes its 40 px from height, not min-height (min-height does nothing on a cell; height is the cell's minimum).
// Core's `table` sets `border-collapse: collapse` itself, the same as Tailwind's preflight; a cell is vertically centred by the browser.
const px = (n: number) => ({ n, unit: 'px' as const })
const line = { width: 1, color: c('border') }

const rows = [
  ['Invoice', 'Status', 'Method', 'Amount'],
  ['INV001', 'Paid', 'Credit Card', '$250.00'],
  ['INV002', 'Pending', 'PayPal', '$150.00'],
  ['INV003', 'Unpaid', 'Bank Transfer', '$350.00'],
]

/** The Table of a style, built from its table (styles/table.ts). Nova and Rhea draw the same numbers as New York; the tree and the setting paths are the same in every style. */
export function tableKit(style: StyleName): BlockDef {
  const v: TableValues = tableValues[style]
  const text = (id: string, words: string, base: Decl = {}): Node => ({ id, kind: 'text', name: 'Text', slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base } })

  const cell = (r: number, k: number, words: string, last: boolean, span?: number): Node => {
    const head = r === 0
    const base: Decl = head
      ? { padding: [0, v.headPx, 0, v.headPx], height: px(v.headHeight), weight: v.weight, color: c('foreground'), textAlign: last ? 'end' : 'start', ...(k === 0 && { width: px(100) }) }
      : { padding: v.cellPad, textAlign: last ? 'end' : 'start', ...(k === 0 && { weight: v.weight }) }
    return { id: `r${r}c${k}`, kind: 'table-cell', name: `Cell ${r + 1}.${k + 1}`, slot: {}, ...(span && { props: { span } }), style: { base }, children: [text(`r${r}c${k}t`, words)] }
  }

  const ROW_TRANSITION = { what: 'colour', ms: v.rowMs, ease: 'smooth' } as const
  const row = (r: number, words: string[], extra: Decl = {}): Node => ({
    id: `r${r}`,
    kind: 'table-row',
    name: r === 0 ? 'Header row' : `Row ${r}`,
    slot: {},
    // transition-colors on every row (150 ms), so the hover fill fades
    style: { base: { ...extra, transition: ROW_TRANSITION }, hover: { bg: c('muted-50') } },
    children: words.map((w, k) => cell(r, k, w, k === words.length - 1)),
  })

  const footer: Node = {
    id: 'r4',
    kind: 'table-row',
    name: 'Footer row',
    slot: {},
    style: { base: { bg: c('muted-50'), borderTop: line, transition: ROW_TRANSITION }, hover: { bg: c('muted-50') } },
    children: [{ ...cell(4, 0, 'Total', false, 3), style: { base: { padding: v.cellPad, weight: v.weight } } }, { ...cell(4, 1, '$750.00', true), style: { base: { padding: v.cellPad, weight: v.weight, textAlign: 'end' } } }],
  }

  const tree = (full: boolean): Node => ({
    id: 'root',
    kind: 'column',
    name: 'Table',
    slot: {},
    style: { base: { position: 'relative', width: 'fill', overflow: 'scroll-x' } },
    children: [
      {
        id: 'tbl',
        kind: 'table',
        name: 'Grid',
        slot: {},
        props: { header: true },
        style: { base: { width: 'fill', size: v.font, lineHeight: v.line / v.font, color: c('foreground'), nowrap: true } },
        children: [...rows.map((w, r) => row(r, w, r === rows.length - 1 && !full ? {} : { borderBottom: line })), ...(full ? [footer] : [])],
      },
      ...(full ? [{ ...text('caption', 'A list of your recent invoices.', { size: v.font, lineHeight: v.line / v.font, color: c('muted-foreground'), textAlign: 'center' as const, margin: [v.captionGap, 0, 0, 0] as [number, number, number, number] }), name: 'Caption' }] : []),
    ],
  })

  return {
    id: 'shadcn.table',
    version: 2,
    name: 'Table',
    category: 'content',
    guide:
      'Header row and three rows of four cells; look full adds a total row and a caption. Safe in a surface: the profile needs column, table, table-row, table-cell and text kinds, and shadcn.table in blocks. Settings header, scroll, selected. With <id> the block id: cell text is <id>.rNcNt (setText), the table is <id>.tbl (add a row). N counts from 0; r0 is the header row. Limit in a surface (160 elements, shared with other nodes): rows x cols, 2 + rows x (1 + 2 x cols) is at most 156.',
    looks: [
      { id: 'simple', name: 'Simple', tree: tree(false) },
      { id: 'full', name: 'With footer and caption', tree: tree(true) },
    ],
    settings: [
      { key: 'header', label: 'Header row', type: 'switch', actions: [{ do: 'set', path: 'tbl.props.header' }] },
      // A switch cannot clear this: a choose on a switch reads its option key back as a string, so off would read as on.
      {
        key: 'scroll',
        label: 'Wide table',
        type: 'select',
        options: [
          { value: 'scroll', label: 'Scroll sideways' },
          { value: 'fit', label: 'Wrap words to fit' },
        ],
        actions: [{ do: 'choose', options: { scroll: { write: { '$root.style.base.overflow': 'scroll-x', 'tbl.style.base.nowrap': true } }, fit: { write: { '$root.style.base.overflow': 'visible' } } }, default: 'scroll' }],
      },
      // data-[state=selected]:bg-muted on one body row
      {
        key: 'selected',
        label: 'Selected row',
        type: 'select',
        options: [{ value: 'none', label: 'None' }, ...[1, 2, 3].map((n) => ({ value: String(n), label: `Row ${n}` }))],
        actions: [{ do: 'choose', options: chooseOf({ none: {}, ...Object.fromEntries([1, 2, 3].map((n) => [String(n), { [`r${n}.style.base.bg`]: c('muted') }])) }), default: 'none' }],
      },
    ],
  }
}

export const table: BlockDef = tableKit('new-york')
