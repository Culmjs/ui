import type { BlockDef, Node } from '@culmjs/core'

// Core draws a header row as th (centred by the browser, so textAlign start) and gives rows paint only, so padding and weight sit on the cells and the line border on the row.
// A wide table would push the page sideways on a phone (culm check: off-screen), so the root column scrolls it instead.
// Core lets any word break anywhere in a cell (overflow-wrap: anywhere), which squeezes a wide table to the phone mid-word. So nowrap sits on the table's phone layer only: a phone keeps each word whole and the wrapper scrolls, while a tablet and a desktop still wrap a long cell between words.
const cell = (r: number, c: number, words: string): Node => ({
  id: `r${r}c${c}`,
  kind: 'table-cell',
  name: `Cell ${r + 1}.${c + 1}`,
  slot: {},
  style: { base: { padding: [8, 12, 8, 12], textAlign: 'start', ...(r === 0 && { weight: 600 }) } },
  children: [{ id: `r${r}c${c}t`, kind: 'text', name: 'Text', slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base: { color: 'ink', size: 15 } } }],
})

const rows = [
  ['Plan', 'Seats', 'Price'],
  ['Starter', '1', '$0'],
  ['Team', '10', '$20'],
]

export const table: BlockDef = {
  id: 'shadcn.table',
  version: 1,
  name: 'Table',
  category: 'content',
  guide:
    'Header row plus two rows of three cells; scrolls sideways on a phone. Safe in a surface: the profile needs column, table, table-row, table-cell and text kinds, and shadcn.table in blocks. Settings header (off keeps the first row shaded), scroll. With <id> the block id: cell text is <id>.rNcNt (setText), the table is <id>.tbl (add a row). N counts from 0; r0 is the header row. Limit in a surface (160 elements, shared with other nodes): rows x cols, 2 + rows x (1 + 2 x cols) is at most 156.',
  looks: [
    {
      id: 'simple',
      name: 'Simple',
      tree: {
        id: 'root',
        kind: 'column',
        name: 'Table',
        slot: {},
        style: { base: { overflow: 'scroll-x', width: 'fill' } },
        children: [
          {
            id: 'tbl',
            kind: 'table',
            name: 'Grid',
            slot: {},
            props: { header: true },
            style: { phone: { nowrap: true } },
            children: rows.map((words, r) => ({
              id: `r${r}`,
              kind: 'table-row',
              name: `Row ${r + 1}`,
              slot: {},
              style: { base: { ...(r === 0 && { bg: 'accentSoft' }), borderBottom: { width: 1, color: 'line' } } },
              children: words.map((w, c) => cell(r, c, w)),
            })),
          },
        ],
      },
    },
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
      actions: [
        {
          do: 'choose',
          options: { scroll: { write: { '$root.style.base.overflow': 'scroll-x', 'tbl.style.phone.nowrap': true } }, fit: { write: { '$root.style.base.overflow': 'visible' } } },
          default: 'scroll',
        },
      ],
    },
  ],
}
