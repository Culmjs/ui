import type { BlockDef, Node, Setting } from '@culmjs/core'

const text = (id: string, name: string, words: string, base: Record<string, unknown>): Node => ({
  id,
  kind: 'text',
  name,
  slot: {},
  props: { level: 'p', runs: [{ text: words }] },
  style: { base },
})

// One stat: a muted label, an ink value that grows with the screen, and a muted delta. The delta is never red or green: core has no success or danger text colour that passes in both schemes, so an arrow glyph carries the direction.
const stat = (id: string, name: string, l: string, v: string, d: string, sample: [string, string, string]): Node => ({
  id,
  kind: 'column',
  name,
  slot: {},
  style: { base: { gap: 4 } },
  children: [
    text(l, 'Label', sample[0], { color: 'muted', size: 14 }),
    text(v, 'Value', sample[1], { color: 'ink', fluidSize: { min: 28, max: 36 }, weight: 600 }),
    text(d, 'Delta', sample[2], { color: 'muted', size: 13 }),
  ],
})

const samples: [string, string, string][] = [
  ['Revenue', '$45,231', '↑ 20.1% from last month'],
  ['Subscribers', '2,350', '↑ 180 this month'],
  ['Sales', '12,234', '↓ 19 this week'],
]

// Settings are block-wide, so the single look's three keys and the grid's nine sit side by side. Core skips a write whose node the look lacks (apply is ok, nothing changes) and leaves the key out of readSettings.
const set = (key: string, label: string, node: string): Setting => ({
  key,
  label,
  type: 'text',
  actions: [{ do: 'set', path: `${node}.props.runs` }],
})
const grid = (kind: 'label' | 'value' | 'delta', i: number) => set(`${kind}${i}`, `${kind[0].toUpperCase()}${kind.slice(1)} ${i}`, `s${i}${kind[0]}`)

export const statBlock: BlockDef = {
  id: 'ui.stat',
  version: 1,
  name: 'Stat',
  category: 'content',
  guide:
    'A figure with a label and a change. Looks: single, grid (three stats, 3 columns, 2 on a tablet, 1 on a phone). Safe in a surface: the profile needs the column and text kinds, plus grid for the grid look, and ui.stat in blocks. Settings label, value, delta belong to single; label1..3, value1..3, delta1..3 to grid. A setting for the other look is ignored.',
  looks: [
    {
      id: 'single',
      name: 'Single',
      tree: stat('root', 'Stat', 'label', 'value', 'delta', samples[0]),
    },
    {
      id: 'grid',
      name: 'Grid of three',
      tree: {
        id: 'root',
        kind: 'grid',
        name: 'Stats',
        slot: {},
        props: { cols: 3, tabletCols: 2, phoneCols: 1 },
        style: { base: { gap: 16 } },
        children: samples.map((s, i) => stat(`s${i + 1}`, `Stat ${i + 1}`, `s${i + 1}l`, `s${i + 1}v`, `s${i + 1}d`, s)),
      },
    },
  ],
  settings: [
    set('label', 'Label', 'label'),
    set('value', 'Value', 'value'),
    set('delta', 'Delta', 'delta'),
    ...[1, 2, 3].flatMap((i) => [grid('label', i), grid('value', i), grid('delta', i)]),
  ],
}
