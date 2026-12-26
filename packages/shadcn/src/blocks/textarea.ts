import type { BlockDef, Node } from '@culmjs/core'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import { merged } from './style.ts'
import { label, noLine } from './field.ts'
import type { StyleName } from '../styles/index.ts'
import { controlKit, toggle, userInvalid } from './text-control.ts'

// shadcn.textarea: shadcn v4 (new-york) textarea.tsx at c666d3cf. min-h-16 is 64 (an empty `field-sizing-content` textarea is that tall), px-3 py-2 is 12 and 8, rounded-md is 8.
// Nova and Rhea: px-2.5 (10), rounded-lg (10) and rounded-2xl (18); see styles/text-control.ts.
export function textareaKit(style: StyleName): BlockDef {
  const { values: v, controlLayers, invalidLayers, restOf, disabledFill } = controlKit(style)
  const layers = noLine(controlLayers({ minHeight: v.textarea.minHeight, padding: [v.textarea.py, v.textarea.px, v.textarea.py, v.textarea.px] }))
  const nodeStyle = (): NonNullable<Node['style']> => ({ ...structuredClone(merged(label, layers, { base: { gap: fieldLayoutValues[style].field } })), invalid: structuredClone(userInvalid) })
  return {
    id: 'shadcn.textarea',
    version: 2,
    name: 'Textarea',
    category: 'forms',
    guide:
      'A multi-line text control as shadcn draws it: at least 64 px tall; core gives it three rows, so it is 90 px with no text. It goes inside a shadcn.form. It posts as message (a second one may share the name, and each posts its own value). Settings: label, placeholder (also its name for a screen reader when it has no label), required, disabled and invalid (they draw the look only: the control stays editable).',
    looks: [
      {
        id: 'default',
        name: 'Default',
        tree: { id: 'root', kind: 'field', name: 'Textarea', slot: {}, props: { name: 'message', placeholder: 'Message' }, style: nodeStyle() },
      },
    ],
    settings: [
      { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
      { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: '$root.props.placeholder' }] },
      { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
      toggle('disabled', 'Disabled', disabledFill.on, disabledFill.off),
      toggle('invalid', 'Invalid', invalidLayers, restOf(layers)),
    ],
  }
}

export const textareaBlock: BlockDef = textareaKit('new-york')
