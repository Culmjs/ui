import type { BlockDef, Color, Node } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT, TRANSPARENT } from '../palette.ts'
import { chooseOf, paths, type Layers } from './style.ts'

// The style the text controls of shadcn v4 (new-york) share: input.tsx, textarea.tsx and native-select.tsx at c666d3cf.
// rounded-md border border-input bg-transparent shadow-xs, focus-visible:border-ring ring-[3px] ring-ring/50, aria-invalid:border-destructive ring-destructive/20, dark:bg-input/30.
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
const xs = { style: 'shadcn-shadow-xs' }

/** What a control sets on the node that holds its `field`: the paint reaches the <input>, and under `centreMaxWidth` (every `culm init` site) so do the size keys. */
// `height` lands on the <label> without centreMaxWidth and leaves the control (core's 44 px minimum) spilling out of it, so a control is sized with `minHeight`, which cannot spill. No block uses `height`.
export const controlLayers = (size: { height?: number; minHeight?: number; lineHeight?: number; padding: [number, number, number, number] }): Layers => ({
  base: {
    ...(size.height ? { height: { n: size.height, unit: 'px' } } : {}),
    ...(size.minHeight ? { minHeight: { n: size.minHeight, unit: 'px' } } : {}),
    // The control inherits the wrapper's line. 1 is 16 px at the control's 16 px floor: the 26 px content box of h-9 has room to centre the text, as a fixed height does, and the number spin buttons are the size shadcn's are (they take the line's height; the page's 1.6 makes them 24 px). A whole number keeps a 15 px label above it on whole pixels (the gate clips at the control's position).
    lineHeight: size.lineHeight ?? 1,
    padding: size.padding,
    border: { width: 1, color: c('input') },
    radius: 8,
    bg: TRANSPARENT,
    shadow: xs,
    // shadcn: transition-[color,box-shadow], 150 ms, so the ring fades on focus and on invalid. `what: 'all'`, because core's `colour` is color,background-color,border-color (style/decl.ts:278-284) and has no box-shadow. The difference: the border colour and the dark fill ease too, where shadcn's change at once. Core (beta10 952ca886, task 1.1) writes it on the control and on the label.
    transition: { what: 'all', ms: 150, ease: 'smooth' },
  },
  focus: { borderColor: c('ring'), shadow: [ring(c('ring-50')), xs] },
  dark: { bg: c('input-30') },
})

// aria-invalid:border-destructive aria-invalid:ring-destructive/20: the border at rest; the ring (focus-visible:ring-[3px]) only while focused. dark:aria-invalid:ring-destructive/40 sits in the focus layer's dark twin, which core cannot write after a state (SOURCE.md, Gaps: dark-after-state).
export const invalidLayers: Layers = {
  base: { border: { width: 1, color: c('destructive') } },
  focus: { borderColor: c('destructive'), shadow: [ring(DESTRUCTIVE_TINT[20].light), xs] },
}
/** What `invalid: false` writes back: the border and the ring that `invalid: true` replaced. */
export const restOf = (l: Layers): Layers => ({ base: { border: l.base!.border }, focus: l.focus })
// disabled:opacity-50: the whole control (a node has no disabled attribute, so the control stays editable: SOURCE.md, Gaps: disabled-attribute)
export const disabledLayers: Layers = { base: { opacity: 0.5 } }

/** A `switch` setting whose true writes `on` and whose false writes `off` (nothing, or the control's own values where `on` replaces them), on each of `nodes`. */
export const toggle = (key: string, label: string, on: Layers, off: Layers = {}, nodes: string | string[] = '$root'): NonNullable<BlockDef['settings']>[number] => ({
  key,
  label,
  type: 'switch',
  actions: [nodes].flat().map((node) => ({ do: 'choose' as const, options: chooseOf({ true: paths(on, node), false: paths(off, node) }), default: 'false' })),
})

export const userInvalid: NonNullable<Node['style']>['invalid'] = { borderColor: c('destructive') }
