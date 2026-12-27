import type { BlockDef, Color, Node } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { DESTRUCTIVE_50_DARK, textControlValues, type TextControlValues } from '../styles/text-control.ts'
import { chooseOf, paths, type Layers } from './style.ts'

// The style the text controls of shadcn share: input.tsx, textarea.tsx and native-select.tsx at c666d3cf, read from the style's table (styles/text-control.ts).
// New York: rounded-md border border-input bg-transparent shadow-xs, focus-visible:border-ring ring-[3px] ring-ring/50, aria-invalid:border-destructive ring-destructive/20, dark:bg-input/30. Nova and Rhea differ by the numbers of the table and by where the invalid ring sits.
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
const xs = { style: 'shadcn-shadow-xs' }

export type ControlKit = {
  values: TextControlValues
  controlLayers: (size: { height?: number; minHeight?: number; lineHeight?: number; padding: [number, number, number, number] }) => Layers
  invalidLayers: Layers
  restOf: (l: Layers) => Layers
  disabledLayers: Layers
  disabledFill: { on: Layers; off: Layers }
}

/** The layers of a text control in a style. `controlKit('new-york')` is what this file used to export as constants, byte for byte. */
export function controlKit(style: StyleName): ControlKit {
  const v = textControlValues[style]
  /** What a control sets on the node that holds its `field`: the paint reaches the <input>, and under `centreMaxWidth` (every `culm init` site) so do the size keys. */
  // `height` lands on the <label> without centreMaxWidth and leaves the control (core's 44 px minimum) spilling out of it, so a control is sized with `minHeight`, which cannot spill. No block uses `height`.
  const controlLayers = (size: { height?: number; minHeight?: number; lineHeight?: number; padding: [number, number, number, number] }): Layers => ({
    base: {
      ...(size.height ? { height: { n: size.height, unit: 'px' } } : {}),
      ...(size.minHeight ? { minHeight: { n: size.minHeight, unit: 'px' } } : {}),
      // The control inherits the wrapper's line. 1 is 16 px at the control's 16 px floor: the 26 px content box of h-9 has room to centre the text, as a fixed height does, and the number spin buttons are the size shadcn's are (they take the line's height; the page's 1.6 makes them 24 px). A whole number keeps a 15 px label above it on whole pixels (the gate clips at the control's position).
      lineHeight: size.lineHeight ?? 1,
      // `text-base md:text-sm`: 14 px from 768 px up and 16 below (the md layer; core's phone floor is 16 as well), and `placeholder:text-muted-foreground` (the browser's own grey is 117, not 115 or 161 in dark)
      input: { size: 14 },
      placeholder: c('muted-foreground'),
      padding: size.padding,
      border: { width: 1, color: v.border },
      radius: v.radius,
      bg: v.fill.light,
      ...(v.xs ? { shadow: xs } : {}),
      // shadcn: transition-[color,box-shadow], 150 ms, so the ring fades on focus and on invalid. `all` where shadcn writes box-shadow, because core's `colour` is color,background-color,border-color (style/decl.ts:278-284) and has no box-shadow. The difference: the border colour and the dark fill ease too, where shadcn's change at once. Core (beta10 952ca886, task 1.1) writes it on the control and on the label.
      // Nova's `transition-colors` is `colour`: its ring appears at once, as shadcn's does.
      transition: { what: v.transition.what, ms: v.transition.ms, ease: 'smooth' },
    },
    md: { input: { size: 16 } },
    focus: { borderColor: c('ring'), outline: 'none', shadow: [ring(v.ring), ...(v.xs ? [xs] : [])] },
    ...(v.fill.dark ? { dark: { bg: v.fill.dark } } : {}),
  })

  // aria-invalid:border-destructive aria-invalid:ring-destructive/20. New York: the border at rest and the ring (focus-visible:ring-[3px]) only while focused; dark:aria-invalid:ring-destructive/40 sits in the focus layer's dark twin, which core cannot write after a state (SOURCE.md, Gaps: dark-after-state).
  // Nova and Rhea: aria-invalid:ring-3, so the ring is drawn at rest, and the dark twin (ring /40, border /50) is a dark layer that is exact at rest and on focus alike.
  const invalidRing = [ring(DESTRUCTIVE_TINT[20].light)]
  const invalidLayers: Layers = {
    base: { border: { width: 1, color: c('destructive') }, ...(v.invalidRing === 'rest' ? { shadow: invalidRing } : {}) },
    // Where the ring is drawn at rest (nova, rhea), focus changes nothing, as in shadcn: the field keeps the browser's line there, in the ring's colour, so keyboard focus still shows.
    focus: { borderColor: c('destructive'), outline: v.invalidRing === 'rest' ? { color: c('ring') } : 'none', shadow: [ring(DESTRUCTIVE_TINT[20].light), ...(v.xs ? [xs] : [])] },
    ...(v.invalidDark ? { dark: { borderColor: DESTRUCTIVE_50_DARK, shadow: [ring(DESTRUCTIVE_TINT[40].dark)] } } : {}),
  }
  /** What `invalid: false` writes back: the border and the ring that `invalid: true` replaced. */
  const restOf = (l: Layers): Layers => ({ base: { border: l.base!.border }, focus: l.focus })
  // disabled:opacity-50: the whole control (a node has no disabled attribute, so the control stays editable: SOURCE.md, Gaps: disabled-attribute)
  const disabledLayers: Layers = { base: { opacity: 0.5 } }
  // nova's input and textarea also have disabled:bg-input/50 and dark:disabled:bg-input/80: `on` is what disabled writes, `off` what the control's own fill is (the toggle clears nothing it does not write back)
  const df = v.disabledFill
  const disabledFill = {
    on: { base: { opacity: 0.5, ...(df ? { bg: df.light } : {}) }, ...(df ? { dark: { bg: df.dark } } : {}) } as Layers,
    off: (df ? { base: { bg: v.fill.light }, dark: { bg: v.fill.dark! } } : {}) as Layers,
  }
  return { values: v, controlLayers, invalidLayers, restOf, disabledLayers, disabledFill }
}

const ny = controlKit('new-york')
export const controlLayers: ControlKit['controlLayers'] = ny.controlLayers
export const invalidLayers: Layers = ny.invalidLayers
export const restOf: ControlKit['restOf'] = ny.restOf
export const disabledLayers: Layers = ny.disabledLayers

/** A `switch` setting whose true writes `on` and whose false writes `off` (nothing, or the control's own values where `on` replaces them), on each of `nodes`. */
export const toggle = (key: string, label: string, on: Layers, off: Layers = {}, nodes: string | string[] = '$root'): NonNullable<BlockDef['settings']>[number] => ({
  key,
  label,
  type: 'switch',
  actions: [nodes].flat().map((node) => ({ do: 'choose' as const, options: chooseOf({ true: paths(on, node), false: paths(off, node) }), default: 'false' })),
})

export const userInvalid: NonNullable<Node['style']>['invalid'] = { borderColor: c('destructive') }
