import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { postsSetting } from './control.ts'
import { merged, type Layers } from './style.ts'
import { controlLayers, disabledLayers, invalidLayers, restOf, toggle, userInvalid } from './text-control.ts'

// shadcn.field: Field (vertical) with its FieldLabel and a control, shadcn v4 (new-york) field.tsx at c666d3cf. The label is the core field's own <label> (so a screen reader ties it to the control): FieldLabel is text-sm font-medium leading-snug, 14 px, weight 500, 1.375.
// The control is the input's (36 px) or the textarea's (64 px). Core puts a fixed 4 px between the label and the control where Field has gap-3, 12 px (SOURCE.md, Gaps: field-label-gap).
const label: Layers = { base: { size: 14, lineHeight: 1.375, weight: 500 } }
// the label's leading-snug stays: the control inherits it, so the control's own line is not set here
const noLine = (l: Layers): Layers => {
  const { lineHeight: _, ...base } = l.base!
  return { ...l, base }
}
const input: Layers = noLine(controlLayers({ minHeight: 36, padding: [4, 12, 4, 12] }))
export const textarea: Layers = noLine(controlLayers({ minHeight: 64, padding: [8, 12, 8, 12] }))
// data-[invalid=true]:text-destructive: the label text goes destructive with the border
const invalid: Layers = { ...invalidLayers, base: { ...invalidLayers.base, color: c('destructive') } }

const style = (l: Layers): NonNullable<Node['style']> => ({ ...structuredClone(merged(label, l)), invalid: structuredClone(userInvalid) })
/** A field node with the label type and the input's (or, for `message`, the textarea's) control style: what the Field block and a form's own fields are. */
export const fieldTree = (id: string, name: string, props: Record<string, unknown>, layers: Layers = input): Node => ({ id, kind: 'field', name, slot: {}, props: props as Node['props'], style: style(layers) })
const look = (id: string, name: string, props: Record<string, unknown>, layers: Layers = input) => ({ id, name, tree: fieldTree('root', 'Field', props, layers) })

export const fieldBlock: BlockDef = {
  id: 'shadcn.field',
  version: 1,
  name: 'Field',
  category: 'forms',
  guide:
    'A label and a text, email or message control, as shadcn\'s Field draws them (a number or date: shadcn.input). It goes inside a shadcn.form. Tier: surface-safe when the profile lists form and field; a min, max or step on it makes it site-only (surface.control). Posts as: text posts as name, email as email, message as message. Text fields may share a posted name, but each then posts its own value. A tick box needs a posted name no other field in the form uses. Sized on a site with centreMaxWidth.',
  looks: [
    look('text', 'Text', { name: 'name', label: 'Name' }),
    look('email', 'Email', { name: 'email', input: 'email', label: 'Email', placeholder: 'you@example.com' }),
    look('message', 'Message', { name: 'message', label: 'Message' }, textarea),
  ],
  settings: [
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
    { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: '$root.props.placeholder' }] },
    { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
    postsSetting,
    toggle('disabled', 'Disabled', disabledLayers),
    toggle('invalid', 'Invalid', invalid, { base: restOf(input).base, focus: input.focus }),
  ],
}
