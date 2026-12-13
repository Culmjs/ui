import type { BlockDef } from '@culmjs/core'
import { fieldNode } from './control.ts'

const options = ['one', 'two', 'three'].map((value) => ({ value, label: `Option ${value}` }))

// Option lists are not a setting (a text setting cannot carry a list), so the look ships three and the guide sends an agent to props.options.
const OPTIONS = 'Its choices are not a setting: edit props.options on the node ({ value, label }, 1 to 50).'
const TIER = 'It goes inside a ui.form (core refuses it elsewhere). Tier: site-only, a surface refuses it (surface.control).'
const TICK = 'A static form holds one tick box or radio group per free posted name, and posts as subject by default; contact uses name, email and message.'

const settings = (placeholder: boolean): NonNullable<BlockDef['settings']> => [
  { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
  ...(placeholder ? [{ key: 'placeholder', label: 'Placeholder', type: 'text' as const, actions: [{ do: 'set' as const, path: '$root.props.placeholder' }] }] : []),
  { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
  {
    key: 'posts',
    label: 'Posts as',
    type: 'select',
    options: ['name', 'email', 'subject', 'message'].map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value })),
    actions: [{ do: 'set', path: '$root.props.name' }],
  },
]

const block = (id: string, name: string, guide: string, props: Record<string, unknown>, placeholder = false): BlockDef => ({
  id,
  version: 1,
  name,
  category: 'forms',
  guide,
  looks: [{ id: 'default', name: 'Default', tree: fieldNode('root', { name: 'subject', ...props }) }],
  settings: settings(placeholder),
})

export const selectBlock = block(
  'ui.select',
  'Select',
  `A drop-down list. ${TIER} ${OPTIONS} A select may share a posted name with text fields; a tick box may not share one with it. It posts as subject by default; contact uses name, email and message.`,
  { input: 'select', label: 'Topic', placeholder: 'Choose one', options },
  true,
)

export const checkboxBlock = block(
  'ui.checkbox',
  'Checkbox',
  `A single tick box, e.g. "I agree". ${TIER} ${TICK}`,
  { input: 'checkbox', label: 'I agree' },
)

export const radioGroupBlock = block(
  'ui.radio-group',
  'Radio group',
  `A group of radio buttons, one choice. ${TIER} ${OPTIONS} ${TICK}`,
  { input: 'radio', label: 'Choose one', options },
)
