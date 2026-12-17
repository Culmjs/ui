import type { BlockDef, Node } from '@culmjs/core'
import { merged } from './style.ts'
import { controlLayers, disabledLayers, invalidLayers, restOf, toggle, userInvalid } from './text-control.ts'

// shadcn.textarea: shadcn v4 (new-york) textarea.tsx at c666d3cf. min-h-16 is 64 (an empty `field-sizing-content` textarea is that tall), px-3 py-2 is 12 and 8, rounded-md is 8.
const layers = controlLayers({ minHeight: 64, lineHeight: 24 / 16, padding: [8, 12, 8, 12] })
const style = (): NonNullable<Node['style']> => ({ ...structuredClone(merged(layers)), invalid: structuredClone(userInvalid) })

export const textareaBlock: BlockDef = {
  id: 'shadcn.textarea',
  version: 2,
  name: 'Textarea',
  category: 'forms',
  guide:
    'A multi-line text control as shadcn draws it: at least 64 px tall; core gives it three rows, so it is 90 px with no text. It goes inside a shadcn.form. It posts as message (a second one may share the name, and each posts its own value). Settings: label, placeholder (also its name for a screen reader when it has no label), required, disabled and invalid (they draw the look only: the control stays editable). Sized on a site with centreMaxWidth (every culm init site has it).',
  looks: [
    {
      id: 'default',
      name: 'Default',
      tree: { id: 'root', kind: 'field', name: 'Textarea', slot: {}, props: { name: 'message', placeholder: 'Message' }, style: style() },
    },
  ],
  settings: [
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
    { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: '$root.props.placeholder' }] },
    { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
    toggle('disabled', 'Disabled', disabledLayers),
    toggle('invalid', 'Invalid', invalidLayers, restOf(layers)),
  ],
}
