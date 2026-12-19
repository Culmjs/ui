import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { fieldSeparatorValues } from '../styles/field-separator.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.field-separator: FieldSeparator of shadcn v4 (new-york) field.tsx at c666d3cf: `relative -my-2 h-5 text-sm`, a 1 px line (the Separator, `absolute inset-0 top-1/2`) across its middle and, with content, a `bg-background px-2 text-muted-foreground` span centred over it.
// The box is 20 px tall with 8 px of negative margin top and bottom, so it takes 4 px of the flow and the line sits 2 px into it (10 from the box's top, 8 up). With content the span covers the line: here the line is two boxes either side of the text, in a grid of 1fr, the text and 1fr, which leaves the same pixels (the marker's separator look does the same).
const px = (n: number) => ({ n, unit: 'px' as const })

/** The FieldSeparator of a style, from its table (styles/field-separator.ts). */
export function fieldSeparatorKit(style: StyleName): BlockDef {
  const v = fieldSeparatorValues[style]
  const line = (id: string): Node => ({ id, kind: 'box', name: 'Line', slot: {}, style: { base: { width: 'fill', height: px(1), margin: [v.height / 2, 0, 0, 0], bg: c('border') } } })
  const frame = { height: px(v.height), margin: [-v.pull, 0, -v.pull, 0] as [number, number, number, number] }

  const plain: Node = { id: 'root', kind: 'column', name: 'Separator', slot: {}, style: { base: frame }, children: [line('line')] }
  const withContent: Node = {
    id: 'root',
    kind: 'grid',
    name: 'Separator',
    slot: {},
    style: { base: { ...frame, columns: [{ fr: 1 }, 'fit', { fr: 1 }] }, phone: { columns: [{ fr: 1 }, 'fit', { fr: 1 }] } },
    children: [
      line('before'),
      { id: 'label', kind: 'text', name: 'Content', slot: {}, props: { level: 'span', runs: [{ text: 'Or continue with' }] }, style: { base: { size: v.font, lineHeight: v.line / v.font, padding: [0, v.contentPx, 0, v.contentPx], color: c('muted-foreground') } } },
      line('after'),
    ],
  }
  return {
    id: 'shadcn.field-separator',
    version: 1,
    name: 'Field separator',
    category: 'forms',
    guide:
      'The rule between the parts of a form, as FieldSeparator draws it: a 1 px line in a box that takes 4 px of the flow (it pulls 8 px off each neighbour\'s gap). Looks: line, and with-content (text centred on the line; setting text, which a line has none of). Put it in a shadcn.field-layout group, whose 28 px gap it is made for. Safe in a surface: the profile needs the column and box kinds (grid and text for with-content) and shadcn.field-separator in blocks.',
    looks: [
      { id: 'line', name: 'Line', tree: plain },
      { id: 'with-content', name: 'With content', tree: withContent },
    ],
    settings: [{ key: 'text', label: 'Text', type: 'text', actions: [{ do: 'set', path: 'label.props.runs' }] }],
  }
}

export const fieldSeparator: BlockDef = fieldSeparatorKit('new-york')
