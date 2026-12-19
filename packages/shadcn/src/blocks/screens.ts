import type { BlockDef, Node } from '@culmjs/core'
import { buttonKit } from './button.ts'
import { c } from '../palette.ts'
import { cardKit } from './card.ts'
import { fieldKit } from './field.ts'
import { fieldTextKit } from './field-text.ts'
import { buttonValues } from '../styles/button.ts'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import type { StyleName } from '../styles/index.ts'

// The screens of shadcn's blocks (login-01 to login-05, signup-01 to signup-05): apps/v4/registry/new-york-v4/blocks/<name> at c666d3cf, and bases/base/blocks/<name> for Nova and Rhea (the same markup, over the style's own parts).
// Every part is the style's own kit: the card (cardKit), the button (buttonKit), the Field and its control (fieldKit), the Field's text and gaps (fieldTextKit, fieldLayoutValues). This file holds only what the screens themselves write: their layout classes, which are the same in every style
// (p-6 is 24, md:p-10 is 40, max-w-sm is 384, gap-6 is 24, text-sm is 14 over 20).
const px = (n: number) => ({ n, unit: 'px' as const })

/** What a Culm form does with a password (README, Screens): nothing keeps it from the host. A static form posts every field, a password too, in the body of a POST to the build's form address (the deploy host's form mail) or, with none, to its own page; core accepts it, writes autocomplete="current-password", and refuses it only in a surface and in a live form's address. */
export const PASSWORD_WARNING = 'The password field is posted like any field: to the form-mail address of the build, or to the page itself. Never publish this with form mail; point the form at a sign-in service you run.'

type Parts = ReturnType<typeof partsOf>

/** The pieces the ten screens are made of, in a style. */
export function partsOf(style: StyleName) {
  const { buttonStyle, styleOf } = buttonKit(style)
  const { fieldTree } = fieldKit(style)
  const layout = fieldLayoutValues[style]
  const description = fieldTextKit(style).looks.find((l) => l.id === 'description')!.tree.style!.base!

  /** The screen's frame: `flex min-h-svh w-full items-center justify-center p-6 md:p-10`. A row folds to a column on a phone unless its phone layer says row. */
  const frame = (child: Node): Node => ({
    id: 'root',
    kind: 'row',
    name: 'Screen',
    slot: {},
    // core has no `svh`: 100vh is the same where the browser's bars do not move (gap min-height-svh)
    style: { base: { width: 'fill', minHeight: { n: 100, unit: 'vh' }, align: 'center', justify: 'center', padding: 40 }, md: { padding: 24 }, phone: { direction: 'row' } },
    children: [child],
  })
  /** `w-full max-w-sm`: the column the form sits in. */
  const column = (children: Node[]): Node => ({ id: 'column', kind: 'column', name: 'Column', slot: {}, style: { base: { width: 'fill', maxWidth: px(384) } }, children })

  /** The style's card with a form in its content: the title and description are the card's, so are their settings. */
  const card = (form: Node): Node => {
    const tree = structuredClone(cardKit(style).looks.find((l) => l.id === 'plain')!.tree)
    tree.id = 'card'
    tree.name = 'Card'
    const content = tree.children!.find((n) => n.id === 'content')!
    content.children = [form]
    return tree
  }
  const retext = (tree: Node, title: string, words: string) => {
    const set = (n: Node, id: string, text: string) => (n.id === id ? ((n.props as { runs: unknown }).runs = [{ text }]) : n.children?.forEach((k) => set(k, id, text)))
    set(tree, 'title', title)
    set(tree, 'description', words)
  }

  /** FieldGroup: `flex w-full flex-col gap-7` (the style's gap). */
  const group = (id: string, children: Node[]): Node => ({ id, kind: 'form', name: 'Form', slot: {}, props: { formId: 'login' }, style: { base: { width: 'fill', gap: layout.group } }, children })
  /** Field: the style's label gap, which core takes since its field has a `gap`. */
  const field = (id: string, name: string, props: Record<string, unknown>): Node => {
    const n = fieldTree(id, name, props)
    // text-base md:text-sm: 14 px from 768 px, 16 px below (core's `input.size` closes field-font-floor here), and placeholder:text-muted-foreground (closes placeholder-colour)
    n.style = { ...n.style, base: { ...n.style!.base, gap: layout.field, input: { size: 14 }, placeholder: c('muted-foreground') }, md: { input: { size: 16 } } }
    return n
  }
  const LABEL_LINE = 14 * 1.375
  const inRow = (n: Node): Node => ({ ...n, style: { ...n.style, base: { ...n.style!.base, margin: [(20 - LABEL_LINE) / 2, 0, 0, 0], gap: layout.field + (20 - LABEL_LINE) / 2 } } })
  /** Field with a few parts under one another (the buttons and the sign-up line): `[&>*]:w-full`. */
  const stack = (id: string, children: Node[]): Node => ({ id, kind: 'column', name: 'Field', slot: {}, style: { base: { width: 'fill', gap: layout.field } }, children })

  const full = (n: Node): Node => ({ ...n, style: { ...n.style, base: { ...n.style!.base, width: 'fill' } } })
  // core's rule for a button in a form sets min-height 44px and a currentColor border, which the class does not unset by itself (nova and rhea draw their own 1 px transparent border, and keep it): form.ts does the same
  const submit = (label: string): Node => {
    const s = structuredClone(buttonStyle)
    s.base = { ...s.base, minHeight: px(0), ...(buttonValues[style].clip ? {} : { borderWidth: 0 }) }
    return full({ id: 'submit', kind: 'button', name: 'Submit', slot: {}, props: { label, type: 'submit' }, style: s })
  }
  const provider = (label: string): Node => full({ id: 'provider', kind: 'button', name: 'Provider', slot: {}, props: { label, type: 'button' }, style: styleOf('outline') })

  /** FieldDescription with a link: `text-sm`, muted, centred, the link underlined (`[&>a]:underline [&>a]:underline-offset-4`); its hover colour is a gap (run-link-hover). */
  const note = (id: string, before: string, link: string): Node => ({
    id,
    kind: 'text',
    name: 'Note',
    slot: {},
    props: { level: 'p', runs: [{ text: `${before} ` }, { text: link, link: { page: '/' }, style: { underline: true, underlineOffset: 4, color: c('muted-foreground') } }] },
    style: { base: { ...description, textAlign: 'center' } },
  })

  /** The password Field with its "Forgot your password?" link at the end of the label's line (`flex items-center` around the label and an `ml-auto` link). The Field's label is core's own, tied to its input, so the link floats over the end of the label's line. */
  const password = (): Node => ({
    id: 'passwordgroup',
    kind: 'column',
    name: 'Password',
    slot: {},
    style: { base: { width: 'fill' } },
    children: [
      {
        id: 'forgot',
        kind: 'button',
        name: 'Forgot link',
        slot: {},
        props: { label: 'Forgot your password?', link: { page: '/' } },
        placement: { mode: 'front', x: 0, y: 0, from: 'end' },
        style: { base: { size: 14, lineHeight: 20 / 14, weight: 400, padding: 0, minHeight: px(0), color: c('foreground'), underlineOffset: 4 }, hover: { underline: true } },
      },
      // the label's row is the link's 20 px (`flex items-center` takes the taller of the two and centres the 19.25 px label in it): half of the difference above the label and half under it
      inRow(field('password', 'Password', { name: 'name', post: 'password', input: 'password', label: 'Password', required: true })),
    ],
  })

  return { frame, column, card, retext, group, field, stack, submit, provider, note, password }
}

/** login-01: a card with the form, in the middle of the page. */
export function login01Kit(style: StyleName): BlockDef {
  const p: Parts = partsOf(style)
  const tree = p.frame(
    p.column([
      p.card(
        p.group('form', [
          p.field('email', 'Email', { name: 'email', input: 'email', label: 'Email', placeholder: 'm@example.com', required: true }),
          p.password(),
          p.stack('actions', [p.submit('Login'), p.provider('Login with Google'), p.note('signup', "Don't have an account?", 'Sign up')]),
        ]),
      ),
    ]),
  )
  p.retext(tree, 'Login to your account', 'Enter your email below to login to your account')
  return {
    id: 'shadcn.login-01',
    version: 1,
    name: 'Login 01',
    category: 'screens',
    guide: `shadcn's login-01: a card with an email and a password field, Login and "Login with Google" buttons and a Sign up link. Settings: title, description, submit, provider, forgot and signup (links: {page}, {url} or {email}). ${PASSWORD_WARNING} Site only (a surface has no password).`,
    looks: [{ id: 'default', name: 'Default', tree }],
    settings: [
      { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
      { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
      { key: 'submit', label: 'Login button', type: 'text', actions: [{ do: 'set', path: 'submit.props.label' }] },
      { key: 'provider', label: 'Provider button', type: 'text', actions: [{ do: 'set', path: 'provider.props.label' }] },
      { key: 'forgot', label: 'Forgot link', type: 'link', actions: [{ do: 'set', path: 'forgot.props.link' }] },
      { key: 'signup', label: 'Sign up link', type: 'link', actions: [{ do: 'set', path: 'signup.props.runs.1.link' }] },
    ],
  }
}

export const login01Block: BlockDef = login01Kit('new-york')
