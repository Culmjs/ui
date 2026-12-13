import type { BlockDef, Color, Node, Size } from '@culmjs/core'

const text = (id: string, name: string, words: string, color: Color): Node => ({
  id,
  kind: 'text',
  name,
  slot: {},
  props: { level: 'p', runs: [{ text: words }] },
  style: { base: { color, size: 13 } },
})

const bar: { height: Size } = { height: { n: 8, unit: 'px' } }
// Core has no progress kind, so the bar is a box in a box. It has no role or aria value (core has no such prop): the static look prints "70%" beside it instead.
const track = (width: number, fillExtra: Partial<Node> = {}): Node => ({
  id: 'track',
  kind: 'box',
  name: 'Track',
  slot: {},
  style: { base: { width: 'fill', ...bar, bg: 'accentSoft', radius: 999, overflow: 'clip' } },
  children: [{ id: 'fill', kind: 'box', name: 'Fill', slot: {}, style: { base: { width: { n: width, unit: '%' }, ...bar, bg: 'brand' } }, ...fillExtra }],
})

export const progress: BlockDef = {
  id: 'ui.progress',
  version: 1,
  name: 'Progress',
  category: 'content',
  guide:
    'A bar. Looks: static (set value 0-100, and valueText "N%" to match) is safe in a surface; reading (follows page scroll, no text) is site only: a surface refuses it with surface.trigger. A profile needs the column, row, text and box kinds and ui.progress in blocks. No role or aria value, so the static look prints the percent. label is ignored on reading.',
  looks: [
    {
      id: 'static',
      name: 'Static',
      tree: {
        id: 'root',
        kind: 'column',
        name: 'Progress',
        slot: {},
        style: { base: { gap: 8 } },
        children: [
          {
            id: 'head',
            kind: 'row',
            name: 'Label and value',
            slot: {},
            style: { base: { width: 'fill', justify: 'between', gap: 8 } },
            children: [text('label', 'Label', 'Progress', 'muted'), text('pct', 'Value', '70%', 'ink')],
          },
          track(70),
        ],
      },
    },
    {
      id: 'reading',
      name: 'Reading progress',
      tree: {
        id: 'root',
        kind: 'column',
        name: 'Reading progress',
        slot: {},
        children: [track(0, { on: [{ on: 'scroll', do: { progress: 'page' } }] })],
      },
    },
  ],
  // Block-wide: a look that lacks a setting's node skips it. A number cannot be written as runs, so the "N%" text is its own setting.
  settings: [
    { key: 'value', label: 'Value', type: 'number', min: 0, max: 100, actions: [{ do: 'set', path: 'fill.style.base.width', as: { unit: '%' } }] },
    { key: 'valueText', label: 'Value text', type: 'text', actions: [{ do: 'set', path: 'pct.props.runs' }] },
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: 'label.props.runs' }] },
  ],
}
