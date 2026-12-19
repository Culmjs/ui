import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { separatorValues } from '../styles/separator.ts'
import type { StyleName } from '../styles/index.ts'
import { chooseOf, labels, paths, type Layers } from './style.ts'

// shadcn.separator: shadcn v4 (new-york) separator.tsx at c666d3cf: shrink-0 bg-border, h-px w-full when horizontal, h-full w-px when vertical (1 px is `px`, `fill` is 100%). Nova and Rhea (Base) say `data-vertical:w-px data-vertical:self-stretch` where New York says `h-full`.
// A vertical one takes the height of its parent, so the parent needs a height of its own (a row with `height`); in a bare column it is 0 px tall, as in shadcn. Base's `self-stretch` fills a row that has no height of its own too, which a block cannot say (FlowSlot.align belongs to the placement: gap separator-self-stretch).
// A box is a decorative `<div>`, which is what Radix draws for decorative={true} (role none).
export function separatorKit(style: StyleName): BlockDef {
  const t = { n: separatorValues[style].thickness, unit: 'px' as const }
  const orientations: Record<string, Layers> = {
    horizontal: { base: { width: 'fill', height: t } },
    vertical: { base: { width: t, height: 'fill' } },
  }
  const root: Node = {
    id: 'root',
    kind: 'box',
    name: 'Separator',
    slot: {},
    style: { base: { bg: c('border'), ...orientations.horizontal.base } },
  }
  return {
    id: 'shadcn.separator',
    version: 1,
    name: 'Separator',
    category: 'content',
    guide:
      'A 1 px rule in the border colour. Setting orientation: horizontal (full width, the default) or vertical (full height of its parent, which needs a height of its own, such as a row with a height). Safe in a surface: the profile needs the box kind and shadcn.separator in blocks. It is a styled box, not an <hr>.',
    looks: [{ id: 'default', name: 'Default', tree: root }],
    settings: [
      {
        key: 'orientation',
        label: 'Orientation',
        type: 'select',
        options: labels(orientations),
        actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(Object.entries(orientations).map(([k, l]) => [k, paths(l)]))), default: 'horizontal' }],
      },
    ],
  }
}

export const separator: BlockDef = separatorKit('new-york')
