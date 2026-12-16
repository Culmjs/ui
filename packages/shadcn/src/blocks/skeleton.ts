import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'

// shadcn.skeleton: shadcn v4 (new-york) skeleton.tsx at c666d3cf: "animate-pulse rounded-md bg-accent" plus the size the caller's className gives it.
// The shape is exact. animate-pulse (opacity 1 -> 0.5 -> 1 over 2 s) is not: core loops a motion only in its script runtime (no CSS-only loop) and the kit stays script-free, so a Skeleton is drawn still, at opacity 1 (gap animate-pulse in SOURCE.md).
// The looks are the sizes shadcn's docs use: a line (h-4 w-[250px]), a circle (size-12 rounded-full) and a card (h-[125px] w-[250px] rounded-xl). Width and height are settings in px.
const px = (n: number) => ({ n, unit: 'px' as const })
const skeleton = (id: string, name: string, width: number, height: number, radius: number): Node => ({
  id,
  kind: 'box',
  name,
  slot: {},
  style: { base: { width: px(width), height: px(height), radius, bg: c('accent') } },
})

export const skeletonBlock: BlockDef = {
  id: 'shadcn.skeleton',
  version: 1,
  name: 'Skeleton',
  category: 'content',
  guide:
    'A placeholder box in the accent colour. Looks: line (250 x 16), circle (48 x 48) and card (250 x 125); settings width and height in px. It does not pulse: core has no animation. Safe in a surface: the profile needs the box kind and shadcn.skeleton in blocks.',
  looks: [
    { id: 'line', name: 'Line', tree: skeleton('root', 'Skeleton', 250, 16, 8) },
    { id: 'circle', name: 'Circle', tree: skeleton('root', 'Skeleton', 48, 48, 999) },
    { id: 'card', name: 'Card', tree: skeleton('root', 'Skeleton', 250, 125, 14) },
  ],
  settings: [
    { key: 'width', label: 'Width', type: 'number', min: 1, max: 1600, actions: [{ do: 'set', path: '$root.style.base.width', as: { unit: 'px' } }] },
    { key: 'height', label: 'Height', type: 'number', min: 1, max: 1600, actions: [{ do: 'set', path: '$root.style.base.height', as: { unit: 'px' } }] },
  ],
}
