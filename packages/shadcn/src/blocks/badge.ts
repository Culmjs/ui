import type { BlockDef } from '@culmjs/core'
import { DANGER } from '../tokens.ts'

// A choice clears every path any variant writes, then writes the chosen one. Outline lists bg as removed so an edited soft badge does not read as outline.
// Text on its fill: ink on accentSoft passes; accent behind ink would be 3.4:1, so it is never used.
const variants = {
  soft: {
    write: { '$root.style.base.bg': 'accentSoft', '$root.style.base.color': 'ink' },
  },
  outline: {
    remove: ['$root.style.base.bg'],
    write: { '$root.style.base.border': { width: 1, color: 'line' }, '$root.style.base.color': 'ink' },
  },
  danger: {
    write: { '$root.style.base.bg': DANGER.bg, '$root.style.base.color': DANGER.ink },
  },
}

export const badge: BlockDef = {
  id: 'shadcn.badge',
  version: 1,
  name: 'Badge',
  category: 'content',
  guide:
    'A short word in a pill. Variants: soft, outline, danger. Safe in a surface: the profile needs the text kind and shadcn.badge in blocks. Keep the label to a word or two.',
  looks: [
    {
      id: 'default',
      name: 'Default',
      tree: {
        id: 'root',
        kind: 'text',
        name: 'Badge',
        slot: {},
        props: { level: 'span', runs: [{ text: 'New' }] },
        style: {
          base: { width: 'fit', radius: 999, padding: [2, 8, 2, 8], size: 12, weight: 500, bg: 'accentSoft', color: 'ink' },
        },
      },
    },
  ],
  settings: [
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.runs' }] },
    {
      key: 'variant',
      label: 'Variant',
      type: 'select',
      options: [
        { label: 'Soft', value: 'soft' },
        { label: 'Outline', value: 'outline' },
        { label: 'Danger', value: 'danger' },
      ],
      actions: [{ do: 'choose', options: variants, default: 'soft' }],
    },
  ],
}
