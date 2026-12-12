import type { BlockDef, Node } from '@culmjs/core'

// Colours are look tokens only (bg, ink, muted), which the look's dark scheme already swaps: no site style and no literal.
// surface 'card' gives the look's edge, radius and shadow.
const text = (id: string, level: string, words: string, base: Record<string, unknown>): Node => ({
  id,
  kind: 'text',
  name: id[0].toUpperCase() + id.slice(1),
  slot: {},
  props: { level, runs: [{ text: words }] },
  style: { base },
})

const section = (id: string, padding: [number, number, number, number], children: Node[]): Node => ({
  id,
  kind: 'column',
  name: id[0].toUpperCase() + id.slice(1),
  slot: {},
  style: { base: { padding } },
  children,
})

const parts: Node[] = [
  section('head', [24, 24, 24, 24], [
    text('title', 'h3', 'Card title', { size: 24, weight: 600 }),
    text('description', 'p', 'Card description', { size: 14, color: 'muted' }),
  ]),
  section('content', [0, 24, 24, 24], [text('body', 'p', 'Card content', { size: 14 })]),
]

const footer = section('footer', [0, 24, 24, 24], [text('note', 'p', 'Card footer', { size: 14, color: 'muted' })])

const card = (children: Node[]): Node => ({
  id: 'root',
  kind: 'column',
  name: 'Card',
  slot: {},
  style: { base: { surface: 'card', bg: 'bg', color: 'ink' } },
  children,
})

export const cardBlock: BlockDef = {
  id: 'ui.card',
  version: 1,
  name: 'Card',
  category: 'containers',
  looks: [
    { id: 'plain', name: 'Plain', tree: card(parts) },
    { id: 'with-footer', name: 'With footer', tree: card([...parts, footer]) },
  ],
  settings: [
    { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
    { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
    // `show` hides the footer when the value is empty. It only acts on with-footer, and a `show` has no read-back.
    {
      key: 'showFooter',
      label: 'Footer',
      type: 'select',
      options: [
        { label: 'Show', value: 'show' },
        { label: 'Hide', value: '' },
      ],
      actions: [{ do: 'show', nodes: ['footer'] }],
    },
  ],
}
