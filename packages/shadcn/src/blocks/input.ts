import type { BlockDef, Node } from '@culmjs/core'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import { c } from '../palette.ts'
import { chooseOf, merged } from './style.ts'
import type { StyleName } from '../styles/index.ts'
import { controlKit, toggle, userInvalid } from './text-control.ts'
import { label, noLine } from './field.ts'
import { postsSetting } from './control.ts'

// shadcn.input: shadcn v4 (new-york) input.tsx at c666d3cf. h-9 is 36, px-3 py-1 is 12 and 4, rounded-md is 8. Nova and Rhea: h-8 (32), px-2.5 (10), rounded-lg (10) and rounded-2xl (18); see styles/text-control.ts.
const TYPES = ['text', 'email', 'password', 'search', 'number', 'date']

export function inputKit(style: StyleName): BlockDef {
  const { values: v, controlLayers, invalidLayers, restOf, disabledFill } = controlKit(style)
  const layers = noLine(controlLayers({ minHeight: v.input.minHeight, padding: [v.input.py, v.input.px, v.input.py, v.input.px] }))
  const nodeStyle = (): NonNullable<Node['style']> => ({ ...structuredClone(merged(label, layers, { base: { gap: fieldLayoutValues[style].field } })), invalid: structuredClone(userInvalid) })
  return {
    id: 'shadcn.input',
    version: 2,
    name: 'Input',
    category: 'forms',
    guide:
      `A one-line text control as shadcn draws it: at least ${v.input.minHeight} px tall. It goes inside a shadcn.form (core refuses a field outside one). Settings: type (text, email, password, search, number, date), placeholder (also its name for a screen reader when it has no label), label, required, posts, disabled and invalid (they draw the look only: the control stays editable).`,
    looks: [
      {
        id: 'default',
        name: 'Default',
        tree: { id: 'root', kind: 'field', name: 'Input', slot: {}, props: { name: 'name', input: 'text', placeholder: 'Name' }, style: nodeStyle() },
      },
    ],
    settings: [
      // a date has no `::placeholder` (core refuses the decl on it): choosing it takes the placeholder colour away, any other type writes it back
      { key: 'type', label: 'Type', type: 'select', options: TYPES.map((value) => ({ label: value, value })), actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(TYPES.map((value) => [value, { '$root.props.input': value, ...(value === 'date' ? {} : { '$root.style.base.placeholder': c('muted-foreground') }) }]))), default: 'text' }] },
      { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
      { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: '$root.props.placeholder' }] },
      { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
      postsSetting(),
      toggle('disabled', 'Disabled', disabledFill.on, disabledFill.off),
      toggle('invalid', 'Invalid', invalidLayers, restOf(layers)),
    ],
  }
}

export const inputBlock: BlockDef = inputKit('new-york')
