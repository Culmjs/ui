import type { BlockDef, Node, Size } from '@culmjs/core'
import { c } from '../palette.ts'

// shadcn.progress: shadcn v4 (new-york) progress.tsx at c666d3cf. Root "relative h-2 w-full overflow-hidden rounded-full bg-primary/20" (8 px, a pill, primary at 20%), indicator "h-full w-full flex-1 bg-primary" translated left by (100 - value)%.
// Core has no progress kind, so the bar is a box in a box: the fill is `value`% wide, which is the same pixels as the translated full-width indicator (both are clipped by the pill), but for one partial column at a fractional edge (a width snaps to a pixel, a transform does not: at most 8 px, the bar's height, inside the gate's 10).
// The fill carries an identity `move`: a transformed child is painted through the rounded clip as shadcn's is, and a plain one is not (at 100 the pill's ends are 16 to 24 px over without it). The bar has no role or aria value (core has no such prop): `static` prints the percent beside it instead.
// `static` (a label and its percent over the bar) and `reading` (a sticky bar that follows page scroll) have no shadcn counterpart: they are Culm's own, built from the same bar.
const bar: { height: Size } = { height: { n: 8, unit: 'px' } }

const text = (id: string, name: string, words: string, base: NonNullable<Node['style']>['base']): Node => ({
  id,
  kind: 'text',
  name,
  slot: {},
  props: { level: 'p', runs: [{ text: words }] },
  style: { base },
})

const trackStyle = { width: 'fill' as const, ...bar, bg: c('primary-20'), radius: 999, overflow: 'clip' as const }
const fillOf = (width: number, extra: Partial<Node> = {}): Node => ({
  id: 'fill',
  kind: 'box',
  name: 'Fill',
  slot: {},
  style: { base: { width: { n: width, unit: '%' }, ...bar, bg: c('primary'), move: { x: { n: 0, unit: '%' }, y: { n: 0, unit: 'px' } } } },
  ...extra,
})
const track = (id: string, width: number, extra: Partial<Node> = {}): Node => ({ id, kind: 'box', name: 'Track', slot: {}, style: { base: trackStyle }, children: [fillOf(width, extra)] })

// The label and percent are text-sm (14 over 20), as Tailwind gives it.
const small = { size: 14, lineHeight: 20 / 14 }

export const progress: BlockDef = {
  id: 'shadcn.progress',
  version: 1,
  name: 'Progress',
  category: 'content',
  guide:
    'A bar. Looks: default (shadcn\'s Progress, value 0-100) and static (a label and "N%" over the bar) are safe in a surface; reading (sticky, follows page scroll, Culm\'s own) is site only: surface.trigger. value, label, valueText: ignored on reading. Put reading first in the page column or the header. A profile needs the box kind (static also column, row, text) and shadcn.progress in blocks. On static set valueText "N%" with value.',
  looks: [
    { id: 'default', name: 'Default', tree: { ...track('root', 33), name: 'Progress' } },
    {
      id: 'static',
      name: 'Static',
      tree: {
        id: 'root',
        kind: 'column',
        name: 'Progress',
        slot: {},
        style: { base: { gap: 8 } },
        children: [
          {
            id: 'head',
            kind: 'row',
            name: 'Label and value',
            slot: {},
            style: { base: { width: 'fill', justify: 'between', gap: 8 } },
            children: [text('label', 'Label', 'Progress', { ...small, color: c('muted-foreground') }), text('pct', 'Value', '70%', { ...small, color: c('foreground') })],
          },
          track('track', 70),
        ],
      },
    },
    {
      id: 'reading',
      name: 'Reading progress',
      tree: {
        id: 'root',
        kind: 'column',
        name: 'Reading progress',
        slot: {},
        style: { base: { width: 'fill', sticky: 'top', z: 50 } },
        children: [track('track', 0, { on: [{ on: 'scroll', do: { progress: 'page' } }] })],
      },
    },
  ],
  // Block-wide: a look that lacks a setting's node skips it. A number cannot be written as runs, so the "N%" text is its own setting.
  settings: [
    { key: 'value', label: 'Value', type: 'number', min: 0, max: 100, actions: [{ do: 'set', path: 'fill.style.base.width', as: { unit: '%' } }] },
    { key: 'valueText', label: 'Value text', type: 'text', actions: [{ do: 'set', path: 'pct.props.runs' }] },
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: 'label.props.runs' }] },
  ],
}
