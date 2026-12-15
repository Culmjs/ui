import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'

// shadcn.kbd: shadcn v4 (new-york) kbd.tsx at c666d3cf. Every number is one of its Tailwind classes (h-5 and min-w-5 are 20, px-1 is 4, rounded-sm is 6, text-xs is 12 over 16).
// Core has no <kbd> element and no user-select: a key is a row holding a text, and `select-none` and `pointer-events-none` are not drawn.
const text = (id: string, words: string): Node => ({
  id,
  kind: 'text',
  name: 'Key',
  slot: {},
  props: { level: 'span', runs: [{ text: words }] },
  style: { base: { size: 12, weight: 500, lineHeight: 16 / 12 } },
})

// Kbd: inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm bg-muted px-1 text-xs font-medium text-muted-foreground.
const key = (id: string, label: Node): Node => ({
  id,
  kind: 'row',
  name: 'Key',
  slot: {},
  style: {
    base: {
      width: 'fit',
      height: { n: 20, unit: 'px' },
      minWidth: { n: 20, unit: 'px' },
      padding: [0, 4, 0, 4],
      gap: 4,
      justify: 'center',
      align: 'center',
      radius: 6,
      bg: c('muted'),
      color: c('muted-foreground'),
    },
  },
  children: [label],
})

// KbdGroup: inline-flex items-center gap-1. A row folds to a column on a phone unless its phone layer says row.
const group = (keys: Node[]): Node => ({ id: 'root', kind: 'row', name: 'Keys', slot: {}, style: { base: { width: 'fit', align: 'center', gap: 4 }, phone: { direction: 'row' } }, children: keys })

const single = key('root', text('label', 'K'))

export const kbd: BlockDef = {
  id: 'shadcn.kbd',
  version: 1,
  name: 'Kbd',
  category: 'content',
  guide:
    'A keyboard key. Looks: key (one key, setting label) and group (KbdGroup: three keys, settings label, label2, label3; delete a key node to show fewer). Safe in a surface: the profile needs the column, row and text kinds and shadcn.kbd in blocks. It is a styled row, not a <kbd> element.',
  looks: [
    { id: 'key', name: 'Key', tree: single },
    { id: 'group', name: 'Group', tree: group([key('key1', text('label', 'Ctrl')), key('key2', text('label2', 'Shift')), key('key3', text('label3', 'K'))]) },
  ],
  settings: [
    { key: 'label', label: 'Key', type: 'text', actions: [{ do: 'set', path: 'label.props.runs' }] },
    // the group's second and third keys; the key look skips them
    { key: 'label2', label: 'Second key', type: 'text', actions: [{ do: 'set', path: 'label2.props.runs' }] },
    { key: 'label3', label: 'Third key', type: 'text', actions: [{ do: 'set', path: 'label3.props.runs' }] },
  ],
}
