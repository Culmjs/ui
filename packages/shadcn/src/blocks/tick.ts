import type { BlockDef, Color, Node } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT } from '../palette.ts'
import { DESTRUCTIVE_50_DARK, checkboxValues, radioValues, switchValues, type BoxValues } from '../styles/tick.ts'
import type { StyleName } from '../styles/index.ts'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import { fieldTextValues } from '../styles/field-text.ts'
import { postsSetting } from './control.ts'
import { chooseOf, type Decl } from './style.ts'

// The tick controls of shadcn (checkbox, radio group, switch): Radix and Base UI draw a button; here the native input of core's field, which is the one a form can post, drawn from the node's own style
// (`appearance: none`, the `input` paint, the `mark` of its check, dot or thumb: core 1.5). The layers a tick control uses are wider than `style.ts`'s `Layers` (checked, invalid, disabled), so this file has its own.
export type TickLayers = Partial<Record<'base' | 'hover' | 'focus' | 'checked' | 'invalid' | 'dark' | 'darkFocus' | 'disabled', Decl>>

const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })
const xs = { style: 'shadcn-shadow-xs' }
const tintOf = (n: 20 | 40, scheme: 'light' | 'dark') => DESTRUCTIVE_TINT[n][scheme]

/** The `choose` write paths of a node's layers: `$root.style.base.input`, … (a decl key is written whole). */
// `base.input` and `base.mark` are written key by key: invalid writes the border, size the width and height, and neither may lose the other's.
const pathsOf = (l: TickLayers, node = '$root'): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(l).flatMap(([layer, decl]) =>
      Object.entries(decl).flatMap(([k, v]) =>
        layer === 'base' && (k === 'input' || k === 'mark') ? Object.entries(v as object).map(([sub, x]) => [`${node}.style.${layer}.${k}.${sub}`, x]) : [[`${node}.style.${layer}.${k}`, v]],
      ),
    ),
  )
export const mergedLayers = (...ls: TickLayers[]): NonNullable<Node['style']> => {
  const out: Record<string, Decl> = {}
  for (const l of ls) for (const [layer, decl] of Object.entries(l)) out[layer] = { ...out[layer], ...decl }
  return out as NonNullable<Node['style']>
}
/** A `switch` setting whose true writes `on` and whose false writes `off`. */
export const tickToggle = (key: string, label: string, on: TickLayers, off: TickLayers = {}): NonNullable<BlockDef['settings']>[number] => ({
  key,
  label,
  type: 'switch',
  actions: [{ do: 'choose' as const, options: chooseOf({ true: pathsOf(on), false: pathsOf(off) }), default: 'false' }],
})

export const OPTIONS = 'Its choices are not a setting: edit props.options on the node ({ value, label }, 1 to 50).'
export const TIER = 'It goes inside a shadcn.form (core refuses it elsewhere). Tier: site-only, a surface refuses it (surface.control).'
export const TICK = 'A static form holds one tick box or radio group per free posted name. It posts as subject by default; contact uses name, email and message.'

/** What the box controls (checkbox, radio) share: the layers of a control at rest, and the ones that invalid and checked add. */
export function boxLayers(v: BoxValues, input: 'checkbox' | 'radio'): { rest: TickLayers; invalid: TickLayers; valid: TickLayers; input: 'checkbox' | 'radio' } {
  const edge = { radius: v.radius, border: v.border, width: 16, height: 16, bg: v.fill.light }
  const transition = v.transition ? { transition: { what: v.transition.what, ms: v.transition.ms, ease: 'smooth' as const } } : {}
  const rest: TickLayers = {
    // the row's words are a FieldLabel: text-sm leading-none font-medium
    base: { size: 14, lineHeight: 1, weight: 500, appearance: 'none', input: edge, mark: { color: v.checked.mark, size: v.mark }, ...(v.xs ? { shadow: xs } : {}), ...transition },
    focus: { input: { border: c('ring') }, outline: 'none', shadow: [ring(v.ring), ...(v.xs ? [xs] : [])] },
    // the checked layer is written after the focus and invalid ones: an edge it only repeats (new-york's radio, rhea's) would win over their border, so it is left out
    ...(v.checked.bg || JSON.stringify(v.checked.border) !== JSON.stringify(v.border) ? { checked: { input: { ...(v.checked.bg ? { bg: v.checked.bg } : {}), ...(JSON.stringify(v.checked.border) !== JSON.stringify(v.border) ? { border: v.checked.border } : {}) } } } : {}),
    disabled: { opacity: 0.5 },
    // dark:bg-input/30. A dark layer is written after the checked one (gap dark-after-state), so a dark `bg` would paint over a checked box's fill: the faint fill is an image (a one-colour gradient) over the background colour instead,
    // which a checked fill does not replace and which, at 4% white, leaves a checked primary fill within the gate's noise (core's `bg` is the colour, `gradient` the image).
    // rhea's dark dot is bigger (size-2.5)
    ...(v.fill.dark || v.markDark
      ? {
          dark: {
            ...(v.fill.dark ? { gradient: { angle: 0, stops: [{ color: v.fill.dark, at: 0 }, { color: v.fill.dark, at: 100 }] } } : {}),
            ...(v.markDark ? { mark: { color: v.checked.mark, size: v.markDark } } : {}),
          },
        }
      : {}),
  }
  // aria-invalid:border-destructive, ring-destructive/20. New York draws the ring only while focused (focus-visible:ring-[3px] carries it); nova and rhea draw it at rest (aria-invalid:ring-3).
  const invalidRing = [ring(DESTRUCTIVE_TINT[20].light)]
  const invalid: TickLayers = {
    base: { color: c('destructive'), input: { border: c('destructive') }, ...(v.invalidRing === 'rest' ? { shadow: [...invalidRing, ...(v.xs ? [xs] : [])] } : {}) },
    // ring at rest: focus changes nothing, as in shadcn, so the browser's line stays, in the ring's colour
    focus: { input: { border: c('destructive') }, outline: v.invalidRing === 'rest' ? { color: c('ring') } : 'none', shadow: [ring(tintOf(20, 'light')), ...(v.xs ? [xs] : [])] },
    ...(v.invalidDark ? { dark: { input: { border: DESTRUCTIVE_50_DARK }, shadow: [ring(tintOf(40, 'dark'))] } } : {}),
  }
  // what `invalid: false` writes back: the border, and the focus layer's own edge and ring
  const valid: TickLayers = { base: { input: { border: v.border } }, focus: rest.focus }
  return { rest, invalid, valid, input }
}

export const tickSettings = (extra: NonNullable<BlockDef['settings']> = []): NonNullable<BlockDef['settings']> => [
  { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
  { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
  postsSetting(),
  // core 1.x: a field's `disabled` leaves the control out of the form and the browser disables it; the 50% opacity (disabled:opacity-50) is the node's `disabled` layer
  { key: 'disabled', label: 'Disabled', type: 'switch', actions: [{ do: 'set', path: '$root.props.disabled' }] },
  ...extra,
]

/** A tick control: a core field drawn from its own style. */
export const tickTree = (id: string, name: string, props: Record<string, unknown>, style: NonNullable<Node['style']>): BlockDef['looks'][number] => ({
  id: 'default',
  name: 'Default',
  tree: { id: 'root', kind: 'field', name, slot: {}, props: { name: 'subject', ...props } as Node['props'], style },
})

const checkedSetting: NonNullable<BlockDef['settings']>[number] = { key: 'checked', label: 'Checked', type: 'switch', actions: [{ do: 'set', path: '$root.props.checked' }] }

/** shadcn.checkbox in a style. */
export function checkboxKit(style: StyleName): BlockDef {
  const { rest, invalid, valid } = boxLayers(checkboxValues[style], 'checkbox')
  return {
    id: 'shadcn.checkbox',
    version: 2,
    name: 'Checkbox',
    category: 'forms',
    guide: `A single tick box, e.g. "I agree": a 16 px box drawn from its own style with a check mark, as shadcn draws it. ${TIER} ${TICK}`,
    // checkbox-demo's `gap-3` (12 px); nova's and rhea's horizontal Field is the style's Field gap (8 and 12). Core's own is 0.6em, 8.4 px
    looks: [tickTree('default', 'Checkbox', { input: 'checkbox', label: 'I agree' }, { ...mergedLayers(rest), base: { ...mergedLayers(rest).base, gap: fieldLayoutValues[style].field } } as NonNullable<Node['style']>)],
    settings: [
      ...tickSettings([checkedSetting, tickToggle('invalid', 'Invalid', invalid, valid)]),
    ],
  }
}

const options = ['one', 'two', 'three'].map((value) => ({ value, label: `Option ${value}` }))

/** shadcn.radio-group in a style. */
export function radioGroupKit(style: StyleName): BlockDef {
  const v = radioValues[style]
  const { rest, invalid, valid } = boxLayers(v, 'radio')
  // core's <legend> takes no style of its own; a fieldset's top padding falls below its legend, so it is FieldLegend's margin
  const underLabel = [fieldTextValues[style].legendGap, 0, 0, 0]
  const [label, ...others] = tickSettings([{ key: 'value', label: 'Starts on', type: 'select', options: [{ label: 'None', value: '' }, ...options.map((o) => ({ label: o.label, value: o.value }))], actions: [{ do: 'set', path: '$root.props.value', unsetWhenEmpty: true }] }, tickToggle('invalid', 'Invalid', invalid, valid)])
  return {
    id: 'shadcn.radio-group',
    version: 2,
    name: 'Radio group',
    category: 'forms',
    guide: `A group of radio buttons, one choice: 16 px circles drawn from their own style with a dot, as shadcn draws them. ${TIER} ${OPTIONS} ${TICK}`,
    looks: [tickTree('default', 'Radio group', { input: 'radio', label: 'Choose one', options }, { ...mergedLayers(rest), base: { ...rest.base, gap: v.gap, padding: underLabel } } as NonNullable<Node['style']>)],
    settings: [
      { ...label, actions: [...label.actions!, { do: 'choose', options: { '': {}, named: { write: { '$root.style.base.padding': underLabel } } }, default: 'named' }] },
      ...others,
    ],
  }
}

/** shadcn.switch in a style. */
export function switchKit(style: StyleName): BlockDef {
  const v = switchValues[style]
  const off = { bg: v.off.light, border: v.borderOff, radius: 999, ...v.track }
  const base: Decl = {
    // 16 px so that core's `1.15em` track is shadcn's 18.4 px and its `2em` 32 (a whole-number height cannot say 18.4); the words beside it are then 16 px where shadcn's Label is 14 (gap switch-label-size)
    size: 16,
    lineHeight: 1,
    weight: 500,
    input: off,
    ...(v.noBorder ? { borderWidth: 0 } : {}),
    // shadcn's thumb is `bg-background` in light (white) and `bg-foreground` in dark while unchecked: one near-white literal is both (a checked layer cannot sit under `dark`)
    mark: { color: '#fffffff9', size: v.thumb },
    ...(v.xs ? { shadow: xs } : {}),
    transition: { what: v.transition.what, ms: v.transition.ms, ease: 'smooth' },
  }
  const layers: TickLayers = {
    base,
    // shadcn's focus-visible `border-ring` is a 1 px edge in the border's place: drawn as an inset outline, since a border would move the thumb (core's padding comes on top of it; gap switch-focus-edge)
    focus: { ...(v.noBorder ? { outline: { color: c('ring'), width: 1, offset: -1 } } : { input: { border: c('ring') }, outline: 'none' as const }), shadow: [ring(v.ring), ...(v.xs ? [xs] : [])] },
    checked: { input: { bg: c('primary'), ...(v.borderWidth > 1 ? { border: c('primary') } : {}) }, mark: { color: c('background') } },
    disabled: { opacity: 0.5 },
  }
  // new-york's switch has no aria-invalid classes: invalid only turns the label destructive there (the Field's data-invalid)
  const invalid: TickLayers = v.invalidControl
    ? {
        // rhea: `data-unchecked:border-transparent` is written after `aria-invalid:border-destructive`, so in light the unchecked track keeps its clear edge and only the ring is destructive
        base: { color: c('destructive'), input: { border: style === 'rhea' ? v.borderOff : c('destructive') }, ...(v.noBorder ? { borderWidth: 1 } : {}), ...(v.invalidRing === 'rest' ? { shadow: [ring(tintOf(20, 'light')), ...(v.xs ? [xs] : [])] } : {}) },
        // shadcn draws nothing new here (border-destructive beats focus-visible:border-ring, the ring is there at rest): the outline stays in the ring's colour so focus is seen (gap invalid-focus-outline). Nova's is 1 px inside the destructive border
        focus: { input: { border: style === 'rhea' ? v.borderOff : c('destructive') }, ...(v.noBorder ? { outline: { color: c('ring'), width: 1, offset: -1 } } : v.invalidRing === 'rest' ? { outline: { color: c('ring') } } : {}), shadow: [ring(tintOf(20, 'light')), ...(v.xs ? [xs] : [])] },
        ...(v.invalidDark ? { dark: { input: { border: DESTRUCTIVE_50_DARK }, shadow: [ring(tintOf(40, 'dark'))] } } : {}),
      }
    : { base: { color: c('destructive') } }
  const sizeWrite = (w?: number, h?: number) => ({ ...(w ? { '$root.style.base.input.width': w } : {}), ...(h ? { '$root.style.base.input.height': h } : {}) })
  return {
    id: 'shadcn.switch',
    version: 4,
    name: 'Switch',
    category: 'forms',
    guide: `An on/off setting that posts like a tick box: a 32 px track with a sliding thumb, as shadcn draws it. Settings: label, required, posts, disabled, checked (starts on), invalid and size (default, sm). ${TIER} ${TICK}`,
    // new-york's `space-x-2` is 8 px; nova's and rhea's horizontal Field is the style's Field gap (8 and 12). Core's own is 0.6em of the row's 16 px, 9.6 px
    looks: [tickTree('default', 'Switch', { input: 'switch', label: 'Airplane mode' }, { ...mergedLayers(layers), base: { ...mergedLayers(layers).base, gap: style === 'new-york' ? 8 : fieldLayoutValues[style].field } } as NonNullable<Node['style']>)],
    settings: [
      ...tickSettings([
        checkedSetting,
        tickToggle('invalid', 'Invalid', invalid, v.invalidControl ? { base: { input: { border: v.borderOff }, ...(v.noBorder ? { borderWidth: 0 } : {}) }, focus: layers.focus } : {}),
        {
          key: 'size',
          label: 'Size',
          type: 'select',
          options: [{ label: 'default', value: 'default' }, { label: 'sm', value: 'sm' }],
          actions: [{ do: 'choose', options: chooseOf({ default: { ...sizeWrite(v.track.width, v.track.height), '$root.style.base.mark.size': v.thumb }, sm: { ...sizeWrite(v.sm.width, v.sm.height), '$root.style.base.mark.size': v.sm.thumb } }), default: 'default' }],
        },
      ]),
    ],
  }
}
