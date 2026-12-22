import type { BlockDef, Node } from '@culmjs/core'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import { c } from '../palette.ts'
import { postsSetting } from './control.ts'
import { chooseOf, merged, paths, type Layers } from './style.ts'
import type { StyleName } from '../styles/index.ts'
import { controlKit, toggle, userInvalid } from './text-control.ts'

// shadcn.field: Field (vertical) with its FieldLabel and a control, shadcn v4 (new-york) field.tsx at c666d3cf. The label is the core field's own <label> (so a screen reader ties it to the control): FieldLabel is text-sm font-medium leading-snug, 14 px, weight 500, 1.375.
// The control is the input's (36 px) or the textarea's (64 px). The label and the control are the style's Field gap apart (core's `gap` on a field: 12, 8 and 12 px).
export const label: Layers = { base: { size: 14, lineHeight: 1.375, weight: 500 } }
// the label's leading-snug stays: the control inherits it, so the control's own line is not set here
export const noLine = (l: Layers): Layers => {
  const { lineHeight: _, ...base } = l.base!
  return { ...l, base }
}

/** The Field of a style, and the pieces a form's own fields are made of (`fieldTree`, `textarea`). Its control is the style's input or textarea (styles/text-control.ts). New York's Field has gap-3 (12 px), Nova's gap-2 (8) and Rhea's gap-3 (12): core's `gap` on a field is the style's own, set in `nodeStyle` (field-label-gap, closed). */
export function fieldKit(style: StyleName): { textarea: Layers; fieldTree: (id: string, name: string, props: Record<string, unknown>, layers?: Layers) => Node; block: BlockDef } {
  const { values: v, controlLayers, invalidLayers, restOf, disabledFill } = controlKit(style)
  const input: Layers = noLine(controlLayers({ minHeight: v.input.minHeight, padding: [v.input.py, v.input.px, v.input.py, v.input.px] }))
  const textarea: Layers = noLine(controlLayers({ minHeight: v.textarea.minHeight, padding: [v.textarea.py, v.textarea.px, v.textarea.py, v.textarea.px] }))
  // data-[invalid=true]:text-destructive: the label text goes destructive with the border
  const invalid: Layers = { ...invalidLayers, base: { ...invalidLayers.base, color: c('destructive') } }
  // the control takes the Field's colour in shadcn too (typed text is destructive in an invalid Field): `input.color`, written on its own path so the size and the height beside it stay
  const off: Layers = { base: restOf(input).base, focus: input.focus }
  const invalidSetting: NonNullable<BlockDef['settings']>[number] = {
    key: 'invalid',
    label: 'Invalid',
    type: 'switch',
    actions: [{ do: 'choose', options: chooseOf({ true: { ...paths(invalid), '$root.style.base.input.color': c('destructive') }, false: paths(off) }), default: 'false' }],
  }

  const nodeStyle = (l: Layers): NonNullable<Node['style']> => ({ ...structuredClone(merged(label, l, { base: { gap: fieldLayoutValues[style].field } })), invalid: structuredClone(userInvalid) })
  /** A field node with the label type and the input's (or, for `message`, the textarea's) control style: what the Field block and a form's own fields are. */
  const fieldTree = (id: string, name: string, props: Record<string, unknown>, layers: Layers = input): Node => ({ id, kind: 'field', name, slot: {}, props: props as Node['props'], style: nodeStyle(layers) })
  const look = (id: string, name: string, props: Record<string, unknown>, layers: Layers = input) => ({ id, name, tree: fieldTree('root', 'Field', props, layers) })

  const block: BlockDef = {
    id: 'shadcn.field',
    version: 2,
    name: 'Field',
    category: 'forms',
    guide:
      'A label and a text, email or message control, as shadcn\'s Field draws them (a number or date: shadcn.input). It goes inside a shadcn.form. Tier: surface-safe when the profile lists form and field; a min, max or step on it makes it site-only (surface.control). Posts as: text posts as name, email as email, message as message. Fields left as named may share a posted name; a Posts as choice or a tick box needs a free one, and a Posts as choice is site-only.',
    looks: [
      look('text', 'Text', { name: 'name', label: 'Name' }),
      look('email', 'Email', { name: 'email', input: 'email', label: 'Email', placeholder: 'you@example.com' }),
      look('message', 'Message', { name: 'message', label: 'Message' }, textarea),
    ],
    settings: [
      { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
      { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: '$root.props.placeholder' }] },
      { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
      postsSetting(),
      toggle('disabled', 'Disabled', disabledFill.on, disabledFill.off),
      invalidSetting,
    ],
  }
  return { textarea, fieldTree, block }
}

const ny = fieldKit('new-york')
export const textarea: Layers = ny.textarea
export const fieldTree = ny.fieldTree
export const fieldBlock: BlockDef = ny.block
