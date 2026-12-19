import type { BlockDef, Node } from '@culmjs/core'
import { skeletonValues } from '../styles/skeleton.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.skeleton: shadcn v4 (new-york) skeleton.tsx at c666d3cf: "animate-pulse rounded-md bg-accent" plus the size the caller's className gives it. Nova and Rhea (Base): `bg-muted` with `rounded-md` (Nova) or `rounded-2xl` (Rhea).
// animate-pulse (opacity 1 -> 0.5 -> 1 over 2 s, cubic-bezier(0.4, 0, 0.6, 1)) is `animate: 'pulse'`, core's CSS loop (beta10 Task 1.10): the same 2 s, the same curve (core's `sine` ease), opacity to .5 at the half. No script, so a surface takes it (it is no `motion`).
// The looks are the sizes shadcn's docs use: a line (h-4 w-[250px]), a circle (size-12 rounded-full) and a card (h-[125px] w-[250px] rounded-xl). Width and height are settings in px.
const px = (n: number) => ({ n, unit: 'px' as const })

export function skeletonKit(style: StyleName): BlockDef {
  const v = skeletonValues[style]
  const skeleton = (id: string, name: string, width: number, height: number, radius: number, still = false): Node => ({
    id,
    kind: 'box',
    name,
    slot: {},
    // the still look writes no loop
    style: { base: { width: px(width), height: px(height), radius, bg: v.fill, ...(still ? {} : { animate: 'pulse' as const }) } },
  })
  return {
    id: 'shadcn.skeleton',
    version: 3,
    name: 'Skeleton',
    category: 'content',
    guide:
      `A placeholder box in the ${v.fillName} colour that pulses (opacity 1 to 0.5 to 1 over 2 s) in css: animate pulse, no script, held still under reduced motion. Looks: line (250 x 16), circle (48 x 48), card (250 x 125) and still (a line with no pulse); settings width and height in px. Safe in a surface: the profile needs the box kind and shadcn.skeleton in blocks.`,
    looks: [
      { id: 'line', name: 'Line', tree: skeleton('root', 'Skeleton', 250, 16, v.radius) },
      { id: 'circle', name: 'Circle', tree: skeleton('root', 'Skeleton', 48, 48, 999) },
      { id: 'card', name: 'Card', tree: skeleton('root', 'Skeleton', 250, 125, 14) },
      { id: 'still', name: 'Still', tree: skeleton('root', 'Skeleton', 250, 16, v.radius, true) },
    ],
    settings: [
      { key: 'width', label: 'Width', type: 'number', min: 1, max: 1600, actions: [{ do: 'set', path: '$root.style.base.width', as: { unit: 'px' } }] },
      { key: 'height', label: 'Height', type: 'number', min: 1, max: 1600, actions: [{ do: 'set', path: '$root.style.base.height', as: { unit: 'px' } }] },
    ],
  }
}

export const skeletonBlock: BlockDef = skeletonKit('new-york')
