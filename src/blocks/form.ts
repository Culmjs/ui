import type { BlockDef, Node } from '@culmjs/core'
import { buttonStyle } from './button.ts'
import { fieldNode } from './control.ts'

// A static form: it posts to its own page and the deploy host takes the POST. Core's `form` has only `formId`, so there is no success text or action.
// The look keeps core's default (no `required: false`), so a site refuses to remove it with rule `required`; setRequired false opts out.
const submit = (): Node => ({
  id: 'submit',
  kind: 'button',
  name: 'Submit',
  slot: {},
  props: { label: 'Send' },
  style: structuredClone(buttonStyle),
})

const form = (name: string, children: Node[]): Node => ({
  id: 'root',
  kind: 'form',
  name,
  slot: {},
  props: { formId: 'contact' },
  style: { base: { gap: 12 } },
  children,
})

const email = () => fieldNode('email', { name: 'email', input: 'email', label: 'Email', placeholder: 'you@example.com', required: true })

export const formBlock: BlockDef = {
  id: 'ui.form',
  version: 1,
  name: 'Form',
  category: 'forms',
  looks: [
    {
      id: 'contact',
      name: 'Contact',
      tree: form('Contact form', [
        fieldNode('name', { name: 'name', label: 'Name' }),
        email(),
        fieldNode('message', { name: 'message', label: 'Message' }),
        submit(),
      ]),
    },
    {
      id: 'signup',
      name: 'Signup',
      tree: form('Signup form', [
        {
          id: 'line',
          kind: 'row',
          name: 'Line',
          slot: {},
          style: { base: { gap: 12, align: 'end', wrap: true } },
          children: [email(), submit()],
        },
      ]),
    },
  ],
  settings: [
    { key: 'submit', label: 'Submit label', type: 'text', actions: [{ do: 'set', path: 'submit.props.label' }] },
    { key: 'emailLabel', label: 'Email label', type: 'text', actions: [{ do: 'set', path: 'email.props.label' }] },
    { key: 'formId', label: 'Form name', type: 'text', actions: [{ do: 'set', path: '$root.props.formId' }] },
  ],
}
