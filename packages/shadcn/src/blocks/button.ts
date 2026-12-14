import type { BlockDef, Node } from '@culmjs/core'
import { DANGER } from '../tokens.ts'

// The secondary variant's colours, shared with shadcn.button-group.
export const secondary = { bg: 'accentSoft', color: 'ink', hoverBg: 'line' } as const

// Choosing a variant first clears every path any variant writes (bg, color, border, hover bg, hover opacity), then writes the chosen one.
// Destructive reads DANGER: core has no danger colour token.
const variants = {
  default: {
    write: {
      '$root.style.base.bg': 'brand',
      '$root.style.base.color': 'on-accent',
      '$root.style.hover.bg': 'ink',
      '$root.style.hover.opacity': 0.9,
    },
  },
  secondary: {
    write: {
      '$root.style.base.bg': secondary.bg,
      '$root.style.base.color': secondary.color,
      '$root.style.hover.bg': secondary.hoverBg,
    },
  },
  outline: {
    write: {
      '$root.style.base.bg': 'bg',
      '$root.style.base.color': 'ink',
      '$root.style.base.border': { width: 1, color: 'line' },
      '$root.style.hover.bg': 'accentSoft',
    },
  },
  // Ghost writes a subset of outline's paths, so it must also require bg and border to be absent or an edited outline would read as ghost.
  ghost: {
    remove: ['$root.style.base.bg', '$root.style.base.border'],
    write: {
      '$root.style.base.color': 'ink',
      '$root.style.hover.bg': 'accentSoft',
    },
  },
  destructive: {
    write: {
      '$root.style.base.bg': DANGER.bg,
      '$root.style.base.color': DANGER.ink,
      '$root.style.hover.bg': DANGER.hover,
    },
  },
}

// md is 44 px tall (14 px text, 10 px padding): the tap target the measure asks for on a phone. sm is shorter, so it takes a phone min height.
const sizes = {
  sm: { write: { '$root.style.base.size': 13, '$root.style.base.padding': [6, 12, 6, 12], '$root.style.phone.minHeight': { n: 44, unit: 'px' } } },
  md: { write: { '$root.style.base.size': 14, '$root.style.base.padding': [10, 16, 10, 16] } },
  lg: { write: { '$root.style.base.size': 16, '$root.style.base.padding': [12, 24, 12, 24] } },
}

const options = (o: Record<string, unknown>) =>
  Object.keys(o).map(value => ({ label: value[0].toUpperCase() + value.slice(1), value }))

// The default look's style, shared with the submit button of shadcn.form.
export const buttonStyle: NonNullable<Node['style']> = {
  base: {
    surface: 'button',
    // as wide as its label, so a column does not stretch it (stretched-button); set width 'fill' for a full-width button
    width: 'fit',
    weight: 500,
    bg: 'brand',
    color: 'on-accent',
    size: 14,
    padding: [10, 16, 10, 16],
  },
  hover: { bg: 'ink', opacity: 0.9 },
}

export const button: BlockDef = {
  id: 'shadcn.button',
  version: 1,
  name: 'Button',
  category: 'actions',
  looks: [
    {
      id: 'default',
      name: 'Default',
      tree: {
        id: 'root',
        kind: 'button',
        name: 'Button',
        slot: {},
        props: { label: 'Button' },
        style: buttonStyle,
      },
    },
  ],
  settings: [
    {
      key: 'label',
      label: 'Label',
      type: 'text',
      actions: [{ do: 'set', path: '$root.props.label' }],
    },
    {
      key: 'link',
      label: 'Link',
      type: 'link',
      actions: [{ do: 'set', path: '$root.props.link' }],
    },
    {
      key: 'variant',
      label: 'Variant',
      type: 'select',
      options: options(variants),
      actions: [{ do: 'choose', options: variants, default: 'default' }],
    },
    {
      key: 'size',
      label: 'Size',
      type: 'select',
      options: options(sizes),
      actions: [{ do: 'choose', options: sizes, default: 'md' }],
    },
  ],
}
