import type { BlockDef, Node } from '@culmjs/core'
import { buttonKit } from './button.ts'
import { c } from '../palette.ts'
import { fieldKit } from './field.ts'
import { errorBase } from './field-text.ts'
import { controlKit } from './text-control.ts'
import { buttonValues } from '../styles/button.ts'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import type { StyleName } from '../styles/index.ts'

// A static form: it posts to its own page and the deploy host takes the POST. Core's `form` has only `formId`, so there is no success text or action.
// The look keeps core's default (no `required: false`), so a site refuses to remove it with rule `required`; setRequired false opts out.
// The submit is the style's default button, the fields the style's (fieldKit), and the gap between a failed control and its error is the style's Field gap (gap-3 in new-york and rhea, gap-2 in nova).
export function formKit(style: StyleName): BlockDef {
  const { buttonStyle } = buttonKit(style)
  const { fieldTree, textarea } = fieldKit(style)
  const { invalidLayers } = controlKit(style)
  const errorGap = fieldLayoutValues[style].field
  const submit = (): Node => ({
    id: 'submit',
    kind: 'button',
    name: 'Submit',
    slot: {},
    props: { label: 'Send' },
    // core's rule for a form's submit sets min-height 44px and a currentColor border, which the class does not unset by itself (nova and rhea draw their own 1 px transparent border, and keep it)
    style: { ...structuredClone(buttonStyle), base: { ...structuredClone(buttonStyle.base), minHeight: { n: 0, unit: 'px' }, ...(buttonValues[style].clip ? {} : { borderWidth: 0 }) } },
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

  // The email field as the field block's `invalid` setting leaves it (the destructive border, its focus ring and the label text), with a FieldError under it in a column of 12 px, shadcn's Field gap-3 between the control and the error. The error is a paragraph: core has no role="alert".
  const failedEmail = (): Node => {
    const n = email()
    // nova and rhea also set the dark twin of the ring and the border (dark:aria-invalid:ring-destructive/40, border /50)
    n.style = { ...n.style, base: { ...n.style!.base, ...invalidLayers.base, color: c('destructive'), input: { ...n.style!.base!.input, color: c('destructive') } }, focus: { ...n.style!.focus, ...invalidLayers.focus }, ...(invalidLayers.dark ? { dark: { ...n.style!.dark, ...invalidLayers.dark } } : {}) }
    return n
  }
  const emailError = (): Node => ({
    id: 'emailfield',
    kind: 'column',
    name: 'Email field',
    slot: {},
    style: { base: { gap: errorGap } },
    children: [
      failedEmail(),
      { id: 'emailerror', kind: 'text', name: 'Error', slot: {}, props: { level: 'p', runs: [{ text: 'Please enter a valid email address.' }] }, style: { base: structuredClone(errorBase) } },
    ],
  })

  return {
    id: 'shadcn.form',
    version: 4,
    name: 'Form',
    category: 'forms',
    guide:
      'A form that posts to its own page. Removing it from a site is refused until required is set false. contact uses name, email and message, so subject is free for a tick box or select; with-error is contact with a failed email and its error. formId tells forms apart. A surface needs the form, field and button kinds, plus row for signup and column and text for with-error.',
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
            // the row stays a row on a phone, as a `centreMaxWidth` site already draws it
            style: { base: { gap: 12, align: 'end', wrap: true }, phone: { direction: 'row' } },
            children: [{ ...email(), slot: { grow: 1 } }, submit()],
          },
        ]),
      },
      {
        id: 'with-error',
        name: 'With error',
        tree: form('with-error', 'Contact form with an error', [
          fieldTree('name', 'Name', { name: 'name', label: 'Name' }),
          emailError(),
          fieldTree('message', 'Message', { name: 'message', label: 'Message' }, textarea),
          submit(),
        ]),
      },
    ],
    settings: [
      { key: 'submit', label: 'Submit label', type: 'text', actions: [{ do: 'set', path: 'submit.props.label' }] },
      { key: 'emailLabel', label: 'Email label', type: 'text', actions: [{ do: 'set', path: 'email.props.label' }] },
      { key: 'formId', label: 'Form name', type: 'text', actions: [{ do: 'set', path: '$root.props.formId' }] },
    ],
  }
}

export const formBlock: BlockDef = formKit('new-york')
