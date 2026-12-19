import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { chooseOf } from './style.ts'
import type { StyleName } from '../styles/index.ts'
import type { Decl } from './style.ts'

// shadcn's typography: the class strings of apps/v4/registry/new-york-v4/examples/typography-*.tsx at c666d3cf (the docs page holds only previews). Tailwind's text-N sizes carry their own line heights.
// Each look is a box (a block, as the `div` an example sits in) around the element: its size 16 and line height 24 are the page's (the reference's body), the strut of an inline element (`small`, `code`).
// Core has no `blockquote`, `small` or `ul`-with-`li` text level: blockquote and small are a `p` and a `span` with shadcn's classes (a screen reader hears a paragraph, not a quotation); the list is core's list kind.
// `scroll-m-20` (scroll-margin) and `first:mt-0` (h2: no margin to remove) draw nothing. `[&:not(:first-child)]:mt-6` (p) is the `spaced` setting; the blockquote's `mt-6` and the list's and table's `my-6` are always there.
const em = (px: number, line: number): Decl => ({ size: px, lineHeight: line / px })

const text = (id: string, level: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span', words: string, base: Decl): Node => ({
  id,
  kind: 'text',
  name: 'Text',
  slot: {},
  props: { level, runs: [{ text: words }] },
  style: { base },
})

const wrap = (...children: Node[]): Node => ({ id: 'root', kind: 'box', name: 'Typography', slot: {}, style: { base: em(16, 24) }, children })

const tracking = { letterSpacing: -0.025 } // tracking-tight
const rule = { width: 1, color: c('border') }

const MUTED = c('muted-foreground')

const table = (): Node => {
  const cell = (r: number, k: number, words: string): Node => ({
    id: `r${r}c${k}`,
    kind: 'table-cell',
    name: `Cell ${r + 1}.${k + 1}`,
    slot: {},
    style: { base: { padding: [8, 16, 8, 16], border: rule, textAlign: 'start', ...(r === 0 && { weight: 700 }) } },
    children: [{ ...text(`r${r}c${k}t`, 'p', words, em(16, 24)) }],
  })
  const row = (r: number, words: string[], muted = false): Node => ({
    id: `r${r}`,
    kind: 'table-row',
    name: r === 0 ? 'Header row' : `Row ${r}`,
    slot: {},
    style: { base: { borderTop: rule, ...(muted && { bg: c('muted') }) } },
    children: words.map((w, k) => cell(r, k, w)),
  })
  return wrap({
    id: 'scroll',
    kind: 'box',
    name: 'Table',
    slot: {},
    style: { base: { margin: [24, 0, 24, 0], width: 'fill', overflow: 'scroll-y' } },
    children: [
      {
        id: 'tbl',
        kind: 'table',
        name: 'Grid',
        slot: {},
        props: { header: true },
        style: { base: { width: 'fill', ...em(16, 24) } },
        children: [row(0, ["King's Treasury", "People's happiness"]), row(1, ['Empty', 'Overflowing']), row(2, ['Modest', 'Satisfied'], true), row(3, ['Full', 'Ecstatic'])],
      },
    ],
  })
}

// list-disc: the marker is a box (a 5 px disc, 17 px left of the text and level with its first line), not core's `marker: 'disc'`. Core draws that as a `::before` glyph (U+2022 scaled 1.45) with its own offset, 1 px right and 1.5 px lower than the browser's disc.
const px = (n: number) => ({ n, unit: 'px' as const })
const list = (): Node =>
  wrap({
    id: 'list',
    kind: 'list',
    name: 'List',
    slot: {},
    // my-6 ml-6 list-disc
    style: { base: { margin: [24, 0, 24, 24], padding: 0, ...em(16, 24) } },
    children: ['1st level of puns: 5 gold coins', '2nd level of jokes: 10 gold coins', '3rd level of one-liners : 20 gold coins'].map((w, i) => ({
      id: `i${i + 1}`,
      kind: 'box',
      name: `Item ${i + 1}`,
      slot: {},
      // [&>li]:mt-2: in shadcn's block flow the first item's 8 px collapses into the list's 24 px above it (core's list is a flex column, which does not collapse), so only the others carry it
      style: { base: { position: 'relative', margin: [i === 0 ? 0 : 8, 0, 0, 0] } },
      children: [
        { id: `i${i + 1}d`, kind: 'box', name: 'Marker', slot: {}, style: { base: { position: 'absolute', inset: { left: px(-17), top: px(9.5) }, width: px(5), height: px(5), radius: 999, bg: c('foreground') } } },
        text(`i${i + 1}t`, 'p', w, em(16, 24)),
      ],
    })),
  })

const one = (level: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span', words: string, base: Decl): Node => wrap(text('text', level, words, base))

const LEAD = 'A modal dialog that interrupts the user with important content and expects a response.'
const QUOTE = '"After all," he said, "everyone enjoys a good joke, so it\'s only fair that they should pay for the privilege."'

export const looks: Record<string, Node> = {
  h1: one('h1', 'Taxing Laughter: The Joke Tax Chronicles', { ...em(36, 40), weight: 800, ...tracking, textAlign: 'center', balance: true }),
  h2: one('h2', 'The People of the Kingdom', { ...em(30, 36), weight: 600, ...tracking, borderBottom: rule, padding: [0, 0, 8, 0] }),
  h3: one('h3', 'The Joke Tax', { ...em(24, 32), weight: 600, ...tracking }),
  h4: one('h4', 'People stopped telling jokes', { ...em(20, 28), weight: 600, ...tracking }),
  p: one('p', 'The king, seeing how much happier his subjects were, realized the error of his ways and repealed the joke tax.', em(16, 28)),
  blockquote: one('p', QUOTE, { ...em(16, 24), margin: [24, 0, 0, 0], borderLeft: { width: 2, color: c('border') }, padding: [0, 0, 0, 24], italic: true }),
  list: list(),
  code: one('span', '@radix-ui/react-alert-dialog', { ...em(14, 20), font: 'sys:mono', weight: 600, bg: c('muted'), radius: 4, padding: [3.2, 4.8, 3.2, 4.8] }),
  // A paragraph with inline code: three inline spans in a box with the paragraph's 28 px line, the middle one the `code` look's element (padding included), so the words flow and wrap as one paragraph.
  'p-with-code': {
    ...wrap(
      text('before', 'span', 'Install ', em(16, 28)),
      text('code', 'span', '@radix-ui/react-alert-dialog', { ...em(14, 20), font: 'sys:mono', weight: 600, bg: c('muted'), radius: 4, padding: [3.2, 4.8, 3.2, 4.8] }),
      text('after', 'span', ' to use it.', em(16, 28)),
    ),
    style: { base: em(16, 28) },
  },
  lead: one('p', LEAD, { ...em(20, 28), color: MUTED }),
  large: one('p', 'Are you absolutely sure?', { ...em(18, 28), weight: 600 }),
  small: one('span', 'Email address', { ...em(14, 14), weight: 500 }),
  muted: one('p', 'Enter your email address.', { ...em(14, 20), color: MUTED }),
  table: table(),
}

export const typography: BlockDef = {
  id: 'shadcn.typography',
  version: 1,
  name: 'Typography',
  category: 'content',
  guide:
    'shadcn\'s typography, a look per part: h1, h2, h3, h4, p, blockquote, list, code, p-with-code (three spans), lead, large, small, muted, table, each a box around the element. Settings: text (single-text looks only), spaced (a paragraph after another: 24 px above). Edit list items, cells and p-with-code spans on their own text nodes. No blockquote or small element in core: a paragraph and a span stand in. Safe in a surface: box, text (plus list, table, table-row, table-cell) and shadcn.typography.',
  looks: Object.entries(looks).map(([id, tree]) => ({ id, name: id, tree })),
  settings: [
    { key: 'text', label: 'Text', type: 'text', actions: [{ do: 'set', path: 'text.props.runs' }] },
    {
      key: 'spaced',
      label: 'After another block',
      type: 'select',
      options: [
        { label: 'No', value: 'no' },
        { label: 'Yes', value: 'yes' },
      ],
      actions: [{ do: 'choose', options: chooseOf({ no: {}, yes: { '$root.style.base.margin': [24, 0, 0, 0] } }), default: 'no' }],
    },
  ],
}

/** shadcn's typography is the classes of new-york-v4/examples/typography-*.tsx in every style: there is no `cn-*` name for a style to rewrite, so Nova and Rhea draw New York's block (no table: nothing varies, STYLES.md). */
export const typographyKit = (_style: StyleName): BlockDef => typography
