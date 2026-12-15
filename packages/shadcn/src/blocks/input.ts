import type { BlockDef, Node } from '@culmjs/core'
import { merged, type Layers } from './style.ts'
import { controlLayers, disabledLayers, invalidLayers, toggle, userInvalid } from './text-control.ts'
import { postsSetting } from './control.ts'

// shadcn.input: shadcn v4 (new-york) input.tsx at c666d3cf. h-9 is 36, px-3 py-1 is 12 and 4, rounded-md is 8.
const layers = controlLayers({ height: 36, padding: [4, 12, 4, 12] })
const style = (): NonNullable<Node['style']> => ({ ...structuredClone(merged(layers)), invalid: structuredClone(userInvalid) })
// what `invalid: false` writes back: the border and the ring `invalid: true` replaced
const restLayers: Layers = { base: { border: layers.base!.border }, focus: layers.focus }

const TYPES = ['text', 'email', 'password', 'search', 'number', 'date']

export const inputBlock: BlockDef = {
  id: 'shadcn.input',
  version: 1,
  name: 'Input',
  category: 'forms',
  guide:
    'A one-line text control as shadcn draws it: 36 px tall. It goes inside a shadcn.form (core refuses a field outside one). Settings: type (text, email, password, search, number, date), placeholder (also its name for a screen reader when it has no label), label, required, posts, disabled and invalid (they draw the look only: the control stays editable). A site needs centreMaxWidth (every culm init site has it) or core keeps its 44 px control.',
  looks: [
    {
      id: 'default',
      name: 'Default',
      tree: { id: 'root', kind: 'field', name: 'Input', slot: {}, props: { name: 'name', input: 'text', placeholder: 'Name' }, style: style() },
    },
  ],
  settings: [
    { key: 'type', label: 'Type', type: 'select', options: TYPES.map((value) => ({ label: value, value })), actions: [{ do: 'set', path: '$root.props.input' }] },
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
    { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: '$root.props.placeholder' }] },
    { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
    postsSetting,
    toggle('disabled', 'Disabled', disabledLayers),
    toggle('invalid', 'Invalid', invalidLayers, restLayers),
  ],
}
