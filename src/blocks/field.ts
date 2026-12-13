import type { BlockDef } from '@culmjs/core'
import { fieldNode } from './control.ts'

const look = (id: string, name: string, props: Record<string, unknown>) => ({ id, name, tree: fieldNode('root', props) })

export const fieldBlock: BlockDef = {
  id: 'ui.field',
  version: 1,
  name: 'Field',
  category: 'forms',
  guide:
    'A text, email or message field. It goes inside a ui.form; core refuses a field outside one. Tier: surface-safe when the profile lists form and field. It posts as name, email, subject or message (Posts as). Text fields may share a posted name, but each then posts its own value under that key. A tick box needs a posted name no other field in the form uses; contact uses name, email and message.',
  looks: [
    look('text', 'Text', { name: 'name', label: 'Name' }),
    look('email', 'Email', { name: 'email', input: 'email', label: 'Email', placeholder: 'you@example.com' }),
    look('message', 'Message', { name: 'message', label: 'Message' }),
  ],
  settings: [
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
    { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: '$root.props.placeholder' }] },
    { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
    {
      key: 'posts',
      label: 'Posts as',
      type: 'select',
      options: ['name', 'email', 'subject', 'message'].map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value })),
      actions: [{ do: 'set', path: '$root.props.name' }],
    },
  ],
}
