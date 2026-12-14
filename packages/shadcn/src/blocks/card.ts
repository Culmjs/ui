import type { BlockDef, Node } from '@culmjs/core'
import { buttonStyle } from './button.ts'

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

// The link defaults to the home page: a button with no link compiles to an <a> with no href on a site.
const action = section('footer', [0, 24, 24, 24], [
  { id: 'action', kind: 'button', name: 'Action', slot: {}, props: { label: 'Continue', link: { page: '/' } }, style: structuredClone(buttonStyle) },
])

const card = (children: Node[]): Node => ({
  id: 'root',
  kind: 'column',
  name: 'Card',
  slot: {},
  style: { base: { surface: 'card', bg: 'bg', color: 'ink' } },
  children,
})

export const cardBlock: BlockDef = {
  id: 'shadcn.card',
  version: 1,
  name: 'Card',
  category: 'containers',
  guide:
    'A titled box. Looks: plain, with-footer, with-action. Safe in a surface: the profile needs column and text kinds, plus the button kind for with-action, and shadcn.card in blocks. Settings title, description, showFooter (on with-action it hides the action too); actionLabel and actionLink are ignored on plain and with-footer. A link is {url}, {page} or {email}, never a bare string. For a surface action on the button, first clear its link with setProps {link: null} (else surface.buttonAction).',
  looks: [
    { id: 'plain', name: 'Plain', tree: card(parts) },
    { id: 'with-footer', name: 'With footer', tree: card([...parts, footer]) },
    { id: 'with-action', name: 'With action', tree: card([...parts, action]) },
  ],
  settings: [
    { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
    { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
    // `show` hides the footer when the value is empty. It acts on with-footer and with-action (its action section is also `footer`), and a `show` has no read-back.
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
    // Like showFooter, these skip a look that lacks the node: they act on with-action only.
    { key: 'actionLabel', label: 'Action label', type: 'text', actions: [{ do: 'set', path: 'action.props.label' }] },
    { key: 'actionLink', label: 'Action link', type: 'link', actions: [{ do: 'set', path: 'action.props.link' }] },
  ],
}
