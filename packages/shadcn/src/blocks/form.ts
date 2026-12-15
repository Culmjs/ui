import type { BlockDef, Node } from '@culmjs/core'
import { buttonStyle } from './button.ts'
import { fieldTree, textarea } from './field.ts'

// A static form: it posts to its own page and the deploy host takes the POST. Core's `form` has only `formId`, so there is no success text or action.
// The look keeps core's default (no `required: false`), so a site refuses to remove it with rule `required`; setRequired false opts out.
const submit = (): Node => ({
  id: 'submit',
  kind: 'button',
  name: 'Submit',
  slot: {},
  props: { label: 'Send' },
  // core's rule for a form's submit sets min-height 44px and a currentColor border, which the class does not unset by itself
  style: { ...structuredClone(buttonStyle), base: { ...structuredClone(buttonStyle.base), minHeight: { n: 0, unit: 'px' }, borderWidth: 0 } },
})

const form = (formId: string, name: string, children: Node[]): Node => ({
  id: 'root',
  kind: 'form',
  name,
  slot: {},
  props: { formId },
  style: { base: { gap: 12 } },
  children,
})

const email = () => fieldTree('email', 'Email', { name: 'email', input: 'email', label: 'Email', placeholder: 'you@example.com', required: true })

export const formBlock: BlockDef = {
  id: 'shadcn.form',
  version: 1,
  name: 'Form',
  category: 'forms',
  guide:
    'A form that posts to its own page. Removing it from a site is refused until required is set false. contact uses name, email and message, so subject is free for a tick box or select. formId tells forms apart. A surface needs the form, field and button kinds, plus row for signup. Its fields are sized only on a site with centreMaxWidth (every culm init site has it).',
  looks: [
    {
      id: 'contact',
      name: 'Contact',
      tree: form('contact', 'Contact form', [
        fieldTree('name', 'Name', { name: 'name', label: 'Name' }),
        email(),
        fieldTree('message', 'Message', { name: 'message', label: 'Message' }, textarea),
        submit(),
      ]),
    },
    {
      id: 'signup',
      name: 'Signup',
      tree: form('signup', 'Signup form', [
        {
          id: 'line',
          kind: 'row',
          name: 'Line',
          slot: {},
          style: { base: { gap: 12, align: 'end', wrap: true } },
          children: [{ ...email(), slot: { grow: 1 } }, submit()],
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
