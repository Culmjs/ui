import type { BlockDef, Color, Node } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT } from '../palette.ts'
import { chooseOf, paths, type Layers } from './style.ts'

// The style the text controls of shadcn v4 (new-york) share: input.tsx, textarea.tsx and native-select.tsx at c666d3cf.
// rounded-md border border-input bg-transparent shadow-xs, focus-visible:border-ring ring-[3px] ring-ring/50, aria-invalid:border-destructive ring-destructive/20, dark:bg-input/30.
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
const xs = { style: 'shadcn-shadow-xs' }

/** What a control sets on the node that holds its `field`: the paint reaches the <input>, and under `centreMaxWidth` (every `culm init` site) so do the size keys. */
export const controlLayers = (size: { height?: number; padding: [number, number, number, number] }): Layers => ({
  base: {
    ...(size.height ? { height: { n: size.height, unit: 'px' } } : {}),
    padding: size.padding,
    border: { width: 1, color: c('input') },
    radius: 8,
    // bg-transparent: a node has no transparent colour, so the page's own background stands in (the same pixels on a page, an opaque fill on a card in light)
    bg: c('background'),
    shadow: xs,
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

/** A `switch` setting whose true writes `on` and whose false writes `off` (nothing, or the control's own values where `on` replaces them). */
export const toggle = (key: string, label: string, on: Layers, off: Layers = {}, node = '$root'): NonNullable<BlockDef['settings']>[number] => ({
  key,
  label,
  type: 'switch',
  actions: [{ do: 'choose', options: chooseOf({ true: paths(on, node), false: paths(off, node) }), default: 'false' }],
})

/** The style of a control's `invalid` layer: core's `:user-invalid`, after the user has typed something the browser refuses. */
export const userInvalid: NonNullable<Node['style']>['invalid'] = { borderColor: c('destructive') }
