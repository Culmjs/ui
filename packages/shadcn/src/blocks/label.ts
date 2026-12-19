import type { BlockDef, Node } from '@culmjs/core'
import { labelValues } from '../styles/label.ts'
import type { StyleName } from '../styles/index.ts'
import { disabledLayers, toggle } from './text-control.ts'

// shadcn.label: shadcn v4 (new-york) label.tsx at c666d3cf: flex items-center gap-2 text-sm leading-none font-medium (14 over 14, weight 500). It takes the page's text colour.
// A label's words are a text node: the <label> element a screen reader ties to a control is the one a core field draws round its own control (shadcn.input with a label).
export function labelKit(style: StyleName): BlockDef {
  const v = labelValues[style]
  const tree: Node = {
    id: 'root',
    kind: 'text',
    name: 'Label',
    slot: {},
    props: { level: 'p', runs: [{ text: 'Email' }] },
    style: { base: { size: v.size, lineHeight: v.lineHeight, weight: v.weight } },
  }

  return {
    id: 'shadcn.label',
    version: 1,
    name: 'Label',
    category: 'forms',
    guide:
      'A label as shadcn draws it: 14 px, medium weight, one line. Settings: text and disabled (the faded look of a label whose control is disabled). It is a text node, not a <label> element: for a label a screen reader ties to its control give shadcn.input a label of its own.',
    looks: [{ id: 'default', name: 'Default', tree }],
    settings: [
      { key: 'text', label: 'Text', type: 'text', actions: [{ do: 'set', path: '$root.props.runs' }] },
      toggle('disabled', 'Disabled', disabledLayers),
    ],
  }
}

export const labelBlock: BlockDef = labelKit('new-york')
