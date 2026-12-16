import type { BlockDef, Motion, Node } from '@culmjs/core'
import { c } from '../palette.ts'

// shadcn.skeleton: shadcn v4 (new-york) skeleton.tsx at c666d3cf: "animate-pulse rounded-md bg-accent" plus the size the caller's className gives it.
// animate-pulse (opacity 1 -> 0.5 -> 1 over 2 s) is a looping opacity motion: core loops a motion only in its JS motion runtime (no CSS-only loop: document/motion.ts:54-55, compile/motion.ts:57-62), so the page carries that script and a surface refuses it (rule surface.motion).
// Tailwind eases each half with cubic-bezier(0.4, 0, 0.6, 1); core's eases are linear, ease-out and expo-out, so the halves are linear: at most 0.058 of opacity apart (at 231 ms), 0 pixels over at 250, 500, 1000 and 1500 ms (SOURCE.md, skeleton.html).
// The looks are the sizes shadcn's docs use: a line (h-4 w-[250px]), a circle (size-12 rounded-full) and a card (h-[125px] w-[250px] rounded-xl). Width and height are settings in px.
const px = (n: number) => ({ n, unit: 'px' as const })
const pulse = (): Motion => ({
  trigger: 'load',
  repeat: 'loop',
  steps: [
    { target: 'self', from: { opacity: 1 }, to: { opacity: 0.5 }, durationMs: 1000, ease: 'linear' },
    { target: 'self', from: { opacity: 0.5 }, to: { opacity: 1 }, durationMs: 1000, ease: 'linear' },
  ],
})
const skeleton = (id: string, name: string, width: number, height: number, radius: number, still = false): Node => ({
  id,
  kind: 'box',
  name,
  slot: {},
  style: { base: { width: px(width), height: px(height), radius, bg: c('accent') } },
  // animate-pulse: opacity 1 to 0.5 to 1 over 2 s, forever (core's motion runtime: a tier 2 script, validate/surface.ts:280 refuses a motion in a surface); the still look writes none, and a surface accepts it
  ...(still ? {} : { motion: pulse() }),
})

export const skeletonBlock: BlockDef = {
  id: 'shadcn.skeleton',
  version: 1,
  name: 'Skeleton',
  category: 'content',
  guide:
    'A placeholder box in the accent colour that pulses (opacity 1 to 0.5 to 1 over 2 s). Looks: line (250 x 16), circle (48 x 48), card (250 x 125) and still (a line with no pulse); settings width and height in px. The pulsing looks use core\'s motion runtime (a script, about 5 KB of HTML) and are site only (a surface refuses them: surface.motion); still is surface-safe (box kind, shadcn.skeleton in blocks).',
  looks: [
    { id: 'line', name: 'Line', tree: skeleton('root', 'Skeleton', 250, 16, 8) },
    { id: 'circle', name: 'Circle', tree: skeleton('root', 'Skeleton', 48, 48, 999) },
    { id: 'card', name: 'Card', tree: skeleton('root', 'Skeleton', 250, 125, 14) },
    { id: 'still', name: 'Still', tree: skeleton('root', 'Skeleton', 250, 16, 8, true) },
  ],
  settings: [
    { key: 'width', label: 'Width', type: 'number', min: 1, max: 1600, actions: [{ do: 'set', path: '$root.style.base.width', as: { unit: 'px' } }] },
    { key: 'height', label: 'Height', type: 'number', min: 1, max: 1600, actions: [{ do: 'set', path: '$root.style.base.height', as: { unit: 'px' } }] },
  ],
}
