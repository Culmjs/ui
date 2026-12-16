import type { BlockDef, Color, Node } from '@culmjs/core'
import { c } from '../palette.ts'

// shadcn.spinner: shadcn v4 (new-york) spinner.tsx at c666d3cf: lucide's loader-circle at "size-4 animate-spin" (16 px, stroke 2, round caps and joins, 24-unit viewBox).
// The glyph is exact. animate-spin (a full turn per second, linear) is not: core loops a motion only in its script runtime (no CSS-only loop) and the kit stays script-free, so a Spinner is drawn still, at 0 degrees (gap animate-spin in SOURCE.md).
// The colour is the text colour of its parent in shadcn (currentColor); a shape takes an explicit stroke, so the looks are `default` (the page's ink) and `muted` (muted-foreground, the way shadcn's docs colour one).
const spinner = (stroke: Color): Node => ({
  id: 'root',
  kind: 'shape',
  name: 'Spinner',
  slot: {},
  props: { geometry: { type: 'path', d: 'M21 12a9 9 0 1 1-6.219-8.56', view: [24, 24] }, fill: 'none', stroke: { color: stroke, width: 2 } as never, label: 'Loading' },
  style: { base: { width: { n: 16, unit: 'px' }, height: { n: 16, unit: 'px' } } },
})

export const spinnerBlock: BlockDef = {
  id: 'shadcn.spinner',
  version: 1,
  name: 'Spinner',
  category: 'content',
  guide:
    'A 16 px loading ring (lucide loader-circle). Looks: default (the ink colour) and muted (muted-foreground). It does not spin: core has no animation. Safe in a surface: the profile needs the shape kind and shadcn.spinner in blocks.',
  looks: [
    { id: 'default', name: 'Default', tree: spinner('ink') },
    { id: 'muted', name: 'Muted', tree: spinner(c('muted-foreground')) },
  ],
  settings: [],
}
