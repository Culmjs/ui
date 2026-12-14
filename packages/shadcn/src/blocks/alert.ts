import type { BlockDef, Node } from '@culmjs/core'
import { DANGER } from '../tokens.ts'

const text = (id: string, name: string, words: string, base: Record<string, unknown>): Node => ({
  id,
  kind: 'text',
  name,
  slot: {},
  props: { level: 'p', runs: [{ text: words }] },
  style: { base: { color: 'ink', ...base } },
})

// Both variants write both text colours, so danger then info restores ink. Danger is a solid red box with white text: muted or ink text on it fails contrast.
// Red as text on the page fails in dark mode, and a red stripe on one side is flagged as a side stripe, so neither is used.
const variants = {
  info: {
    write: {
      '$root.style.base.bg': 'accentSoft',
      '$root.style.base.border': { width: 1, color: 'line' },
      'title.style.base.color': 'ink',
      'body.style.base.color': 'ink',
    },
  },
  danger: {
    remove: ['$root.style.base.border'],
    write: {
      '$root.style.base.bg': DANGER.bg,
      'title.style.base.color': DANGER.ink,
      'body.style.base.color': DANGER.ink,
    },
  },
}

export const alert: BlockDef = {
  id: 'shadcn.alert',
  version: 1,
  name: 'Alert',
  category: 'content',
  guide:
    'A notice box with a title and a body. Variants: info, danger (red box, white text). Safe in a surface: the profile needs the column and text kinds and shadcn.alert in blocks. It is an aside with no alert role, so screen readers do not announce it.',
  looks: [
    {
      id: 'default',
      name: 'Default',
      tree: {
        id: 'root',
        kind: 'column',
        name: 'Alert',
        slot: {},
        props: { as: 'aside' },
        style: { base: { gap: 4, padding: [16, 16, 16, 16], radius: 8, bg: 'accentSoft', border: { width: 1, color: 'line' } } },
        children: [
          text('title', 'Title', 'Heads up', { size: 15, weight: 600 }),
          text('body', 'Body', 'Something needs your attention.', { size: 14 }),
        ],
      },
    },
  ],
  settings: [
    { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
    { key: 'body', label: 'Body', type: 'text', actions: [{ do: 'set', path: 'body.props.runs' }] },
    {
      key: 'variant',
      label: 'Variant',
      type: 'select',
      options: [
        { label: 'Info', value: 'info' },
        { label: 'Danger', value: 'danger' },
      ],
      actions: [{ do: 'choose', options: variants, default: 'info' }],
    },
  ],
}
