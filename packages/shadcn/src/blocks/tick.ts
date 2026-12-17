import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { postsSetting } from './control.ts'
import { merged, type Layers } from './style.ts'
import { disabledLayers, toggle } from './text-control.ts'

// The tick controls (checkbox, radio group, switch) of shadcn v4 (new-york): Radix draws a button; here the native input of core's field, which is the one a form can post.
// A tick box is 1.25em square (core's field-check rule), so 16 px (size-4) is a 12.8 px font on its row, and the row's words are that size too. Core fixes the gap between the box and its words at .6em and takes no `gap` on a field.
// Colour: `input.color` is the accent-color the browser tints a checked box with (primary); the box's own edge, corners and check mark are the browser's (SOURCE.md, Gaps: native-appearance).
const accent = { color: c('primary') }
export const tickLayers: Layers = { base: { size: 12.8, lineHeight: 1.375, weight: 500, input: accent } }
// aria-invalid:border-destructive: the browser draws a native box's edge itself, so the border reaches only a browser that paints it from border-color. The label text goes destructive (Field's data-[invalid=true]:text-destructive), the change every browser shows: a stopgap until core draws the controls (SOURCE.md, Gaps: native-appearance).
export const tickInvalid: Layers = { base: { color: c('destructive'), input: { ...accent, border: c('destructive') } } }

export const OPTIONS = 'Its choices are not a setting: edit props.options on the node ({ value, label }, 1 to 50).'
export const TIER = 'It goes inside a shadcn.form (core refuses it elsewhere). Tier: site-only, a surface refuses it (surface.control).'
export const TICK = 'A static form holds one tick box or radio group per free posted name. It posts as subject by default; contact uses name, email and message.'
export const INVALID = 'Invalid tints the label: a stopgap until core draws the controls.'

export const tickStyle = (layers: Layers = tickLayers): NonNullable<Node['style']> => structuredClone(merged(layers))

/** A tick control: a core field with the tick style, its label and the settings every tick control shares. */
export const tickBlock = (id: string, name: string, guide: string, props: Record<string, unknown>, extra: NonNullable<BlockDef['settings']> = []): BlockDef => ({
  id,
  version: 1,
  name,
  category: 'forms',
  guide,
  looks: [{ id: 'default', name: 'Default', tree: { id: 'root', kind: 'field', name, slot: {}, props: { name: 'subject', ...props } as Node['props'], style: tickStyle() } }],
  settings: [
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
    { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
    postsSetting(),
    toggle('disabled', 'Disabled', disabledLayers),
    toggle('invalid', 'Invalid', tickInvalid, { base: { input: accent } }),
    ...extra,
  ],
})
