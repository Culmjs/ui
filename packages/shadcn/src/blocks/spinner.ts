import type { BlockDef, Color, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { spinnerValues } from '../styles/spinner.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.spinner: shadcn v4 (new-york) spinner.tsx at c666d3cf: lucide's loader-circle at "size-4 animate-spin" (16 px, stroke 2, round caps and joins, 24-unit viewBox). Nova and Rhea (Base) are the same class string on the same icon.
// animate-spin is `animate: 'spin'`, core's CSS loop (beta10 Task 1.10): a full turn per second, linear, forever, the `rotate` property, written under prefers-reduced-motion: no-preference. No script and no motion runtime, so a surface takes it as it takes any style (it is no `motion`: validate/surface.ts refuses a motion only).
// The colour is the text colour of its parent in shadcn (currentColor); a shape takes an explicit stroke, so the looks are `default` (the page's ink) and `muted` (muted-foreground, the way shadcn's docs colour one).
export function spinnerKit(style: StyleName): BlockDef {
  const size = { n: spinnerValues[style].size, unit: 'px' as const }
  const spinner = (stroke: Color, still = false): Node => ({
    id: 'root',
    kind: 'shape',
    name: 'Spinner',
    slot: {},
    props: { geometry: { type: 'path', d: 'M21 12a9 9 0 1 1-6.219-8.56', view: [24, 24] }, fill: 'none', stroke: { color: stroke, width: 2 } as never, label: 'Loading' },
    // the still looks write no loop: they are the ring drawn at 0 degrees, for a page that wants it quiet
    style: { base: { width: size, height: size, ...(still ? {} : { animate: 'spin' as const }) } },
  })
  return {
    id: 'shadcn.spinner',
    version: 3,
    name: 'Spinner',
    category: 'content',
    guide:
      'A 16 px loading ring (lucide loader-circle) that spins once a second, linear, forever, in css (animate spin: no script; it holds still under reduced motion). Looks: default (the ink colour), muted (muted-foreground), still and still-muted (the same rings that do not spin). Safe in a surface: the profile needs the shape kind and shadcn.spinner in blocks.',
    looks: [
      { id: 'default', name: 'Default', tree: spinner('ink') },
      { id: 'muted', name: 'Muted', tree: spinner(c('muted-foreground')) },
      { id: 'still', name: 'Still', tree: spinner('ink', true) },
      { id: 'still-muted', name: 'Still muted', tree: spinner(c('muted-foreground'), true) },
    ],
    settings: [],
  }
}

export const spinnerBlock: BlockDef = spinnerKit('new-york')
