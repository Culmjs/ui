import type { BlockDef } from '@culmjs/core'
import { fieldNode, postsSetting } from './control.ts'

const look = (id: string, name: string, props: Record<string, unknown>) => ({ id, name, tree: fieldNode('root', props, 'Field') })

export const fieldBlock: BlockDef = {
  id: 'shadcn.field',
  version: 1,
  name: 'Field',
  category: 'forms',
  guide:
    'A text, email, message, number or date field. It goes inside a shadcn.form; core refuses a field outside one. Tier: surface-safe when the profile lists form and field; a min, max or step on it makes it site-only (surface.control). Posts as: text posts as name, email as email, message as message, number and date as subject. Text fields may share a posted name, but each then posts its own value. A tick box needs a posted name no other field in the form uses; contact uses name, email and message.',
  looks: [
    look('text', 'Text', { name: 'name', label: 'Name' }),
    look('email', 'Email', { name: 'email', input: 'email', label: 'Email', placeholder: 'you@example.com' }),
    look('message', 'Message', { name: 'message', label: 'Message' }),
    look('number', 'Number', { name: 'subject', input: 'number', label: 'Number' }),
    look('date', 'Date', { name: 'subject', input: 'date', label: 'Date' }),
  ],
  settings: [
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
    { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: '$root.props.placeholder' }] },
    { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
    postsSetting,
  ],
}
