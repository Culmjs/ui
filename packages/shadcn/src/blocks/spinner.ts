import type { BlockDef, Color, Node } from '@culmjs/core'
import { c } from '../palette.ts'

// shadcn.spinner: shadcn v4 (new-york) spinner.tsx at c666d3cf: lucide's loader-circle at "size-4 animate-spin" (16 px, stroke 2, round caps and joins, 24-unit viewBox).
// animate-spin is a looping rotateDeg motion (a full turn per second, linear): core loops a motion only in its JS motion runtime (no CSS-only loop), so the page carries that script and a surface refuses it (rule surface.motion).
// The colour is the text colour of its parent in shadcn (currentColor); a shape takes an explicit stroke, so the looks are `default` (the page's ink) and `muted` (muted-foreground, the way shadcn's docs colour one).
const spinner = (stroke: Color): Node => ({
  id: 'root',
  kind: 'shape',
  name: 'Spinner',
  slot: {},
  props: { geometry: { type: 'path', d: 'M21 12a9 9 0 1 1-6.219-8.56', view: [24, 24] }, fill: 'none', stroke: { color: stroke, width: 2 } as never, label: 'Loading' },
  style: { base: { width: { n: 16, unit: 'px' }, height: { n: 16, unit: 'px' } } },
  // animate-spin: a full turn per second, linear, forever (core's motion runtime: a tier 2 script, validate/surface.ts:280 refuses a motion in a surface)
  motion: { trigger: 'load', repeat: 'loop', steps: [{ target: 'self', from: { rotateDeg: 0 }, to: { rotateDeg: 360 }, durationMs: 1000, ease: 'linear' }] },
})

export const spinnerBlock: BlockDef = {
  id: 'shadcn.spinner',
  version: 1,
  name: 'Spinner',
  category: 'content',
  guide:
    'A 16 px loading ring (lucide loader-circle) that spins once a second, linear, forever. Looks: default (the ink colour) and muted (muted-foreground). It uses core\'s motion runtime (a script, about 8 KB of HTML), so it is site only: a surface refuses it (rule surface.motion).',
  looks: [
    { id: 'default', name: 'Default', tree: spinner('ink') },
    { id: 'muted', name: 'Muted', tree: spinner(c('muted-foreground')) },
  ],
  settings: [],
}
