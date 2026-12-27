import type { BlockDef, Motion, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { progressValues } from '../styles/progress.ts'

// shadcn.progress: shadcn v4 (new-york) progress.tsx at c666d3cf. Root "relative h-2 w-full overflow-hidden rounded-full bg-primary/20" (8 px, a pill, primary at 20%), indicator "h-full w-full flex-1 bg-primary" translated left by (100 - value)%.
// Core has no progress kind, so the bar is a box in a box: the fill is `value`% wide, which is the same pixels as the translated full-width indicator (both are clipped by the pill), but for one partial column at a fractional edge (a width snaps to a pixel, a transform does not: at most 8 px, the bar's height, inside the gate's 10).
// The fill carries an identity `move`: a transformed child is painted through the rounded clip as shadcn's is, and a plain one is not (at 100 the pill's ends are 16 to 24 px over without it). The bar has no role or aria value (core has no such prop): `static` prints the percent beside it instead.
// `default` grows on load, as shadcn's docs demo does (a bar at 13 that is set to 66 after 500 ms, with transition-all on the indicator): a `load` motion on the fill, a CSS animation (a finite motion on one box needs no script: compile/motion.ts:46-62), which a surface refuses (rule surface.motion, validate/surface.ts:280). The identity `move` compiles to `transform: translate(0%,0px)` and the motion animates the separate CSS `translate` property, so the two compose: the identity transform keeps the fill painted through the clip in every state, the animated `translate` adds the shift, and `fill: both` holds `translate: 0% 0px` after the end, so the 100% cell is the same pixels. `fill: both` shows the first frame during the 500 ms wait, so the full bar never flashes. `still` is the same tree with no motion: safe in a surface.
// `static` (a label and its percent over the bar) and `reading` (a sticky bar that follows page scroll) have no shadcn counterpart in New York: they are Culm's own, built from the same bar. In Nova and Rhea `static` is Base's labelled Progress (ProgressLabel and ProgressValue over the track), from the same table.
// Nova and Rhea are Base's Progress: the track is `bg-muted` at h-1 (Nova) or h-2 (Rhea), the indicator `bg-primary h-full transition-all` with its width set to the value (no translate), the same box in a box here.
const px = (n: number) => ({ n, unit: 'px' as const })

const text = (id: string, name: string, words: string, base: NonNullable<Node['style']>['base']): Node => ({
  id,
  kind: 'text',
  name,
  slot: {},
  props: { level: 'p', runs: [{ text: words }] },
  style: { base },
})

// shadcn's docs demo holds the bar at 13 for 500 ms and sets it to 66: transition-all, 150 ms, moves the indicator. The fill starts shifted left so that 13/66 of it shows (whatever `value` is: the shift is a share of the fill's own width), waits 500 ms, then slides to its place in 150 ms. Tailwind's curve is cubic-bezier(0.4, 0, 0.2, 1); core's closest ease is ease-out (cubic-bezier(.333,.667,.667,1), compile/motion.ts cssEase via scripts/motionEase.ts:12-18).
const grow = (): Motion => ({ trigger: 'load', steps: [{ target: 'self', from: { xPercent: -(1 - 13 / 66) * 100 }, to: { xPercent: 0 }, delayMs: 500, durationMs: 150, ease: 'ease-out' }] })
// transition-all, 150 ms: Tailwind's default, which is core's `smooth` (style/decl.ts EASES). On default and still, shadcn's Progress; static and reading are the kit's own and stay as they were.
const fade = { what: 'all', ms: 150, ease: 'smooth' } as const

// The label and percent are text-sm (14 over 20), as Tailwind gives it.
const small = { size: 14, lineHeight: 20 / 14 }

export function progressKit(style: StyleName): BlockDef {
  const v = progressValues[style]
  const bar = { height: px(v.height) }
  const trackStyle = { width: 'fill' as const, ...bar, bg: v.track, radius: v.radius, overflow: 'clip' as const }
  const fillOf = (width: number, extra: Partial<Node> = {}, eased = false): Node => ({
    id: 'fill',
    kind: 'box',
    name: 'Fill',
    slot: {},
    style: { base: { width: { n: width, unit: '%' }, ...bar, bg: c('primary'), move: { x: { n: 0, unit: '%' }, y: { n: 0, unit: 'px' } }, ...(eased ? { transition: fade } : {}) } },
    ...extra,
  })
  const track = (id: string, width: number, extra: Partial<Node> = {}, eased = false): Node => ({ id, kind: 'box', name: 'Track', slot: {}, style: { base: trackStyle }, children: [fillOf(width, extra, eased)] })

  return {
    id: 'shadcn.progress',
    version: 2,
    name: 'Progress',
    category: 'content',
    guide:
      'A bar. Looks: still (shadcn\'s Progress) and static (a label and "N%" over the bar) are safe in a surface; default (still, grows on load as shadcn\'s docs demo does) is site only: surface.motion; reading (sticky, follows page scroll) is site only: surface.trigger. value, label, valueText: ignored on reading. Put reading first in the page column or the header. A profile needs the box kind (static also column, row, text) and shadcn.progress in blocks. On static set valueText "N%" with value.',
    looks: [
      { id: 'default', name: 'Default', tree: { ...track('root', 33, { motion: grow() }, true), name: 'Progress' } },
      { id: 'still', name: 'Still', tree: { ...track('root', 33, {}, true), name: 'Progress' } },
      {
        id: 'static',
        name: 'Static',
        tree: {
          id: 'root',
          kind: 'column',
          name: 'Progress',
          slot: {},
          style: { base: { gap: v.gap } },
          children: [
            {
              id: 'head',
              kind: 'row',
              name: 'Label and value',
              slot: {},
              // label and value stay on one line on a phone (Base: `flex-wrap` wraps only the track; New York's static look is the kit's own and does the same); a core row folds to a column there unless its phone layer says row
              style: { base: { width: 'fill', justify: 'between', gap: 8 }, phone: { direction: 'row' } },
              children: [
                text('label', 'Label', 'Progress', { ...small, color: v.label.color, ...(v.label.weight ? { weight: v.label.weight } : {}) }),
                text('pct', 'Value', '70%', { ...small, color: v.value.color }),
              ],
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
}

export const progress: BlockDef = progressKit('new-york')
