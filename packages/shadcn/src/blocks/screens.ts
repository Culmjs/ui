import type { BlockDef, Color, Node, SettingFn } from '@culmjs/core'
import { buttonKit } from './button.ts'
import { c, TRANSPARENT, LINK_OUTLINE } from '../palette.ts'
import { cardKit } from './card.ts'
import { fieldKit } from './field.ts'
import { fieldSeparatorKit } from './field-separator.ts'
import { fieldTextKit } from './field-text.ts'
import { MARKS, type MarkName } from './marks.ts'
import { buttonValues } from '../styles/button.ts'
import { cardValues } from '../styles/card.ts'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import type { StyleName } from '../styles/index.ts'
import { screenValues } from '../styles/screens.ts'

// The screens of shadcn's blocks (login-01 to login-05, signup-01 to signup-05): apps/v4/registry/new-york-v4/blocks/<name> at c666d3cf, and bases/base/blocks/<name> for Nova and Rhea.
// Every part is the style's own kit: the card (cardKit), the button (buttonKit), the Field and its control (fieldKit), the Field's text and gaps (fieldTextKit, fieldLayoutValues), the separator (fieldSeparatorKit).
// This file holds only what the screens write themselves: their layout classes, the same in every style (p-6 24, md:p-10 40, max-w-sm 384, max-w-xs 320, gap-6 24, text-sm 14 over 20), and the one number that differs by style (styles/screens.ts).
const px = (n: number) => ({ n, unit: 'px' as const })
type Base = NonNullable<NonNullable<Node['style']>['base']>
const MUTED = 'muted'

/** What a Culm form does with a password (README, Notes). Core beta.10 does not compile a static form that holds a password when the host gives a form address (`links.form`), unless the host sets `links.passwords: true`, which a host that mails its forms must never do. With no form address a static form posts to its own page. A screen ships its submit and every other button as `type: 'button'`, so nothing is posted as inserted, and it compiles once its form is live. */
export const CONNECT =
  'Sends nothing until connected: declare backends and a liveSources entry with method POST, give the form live {source, load: "submit", send}, set submit\'s type to submit. Unconnected, it does not compile on a host with a form address: never set links.passwords to silence that on a host that mails forms.'

/** The pieces the ten screens are made of, in a style. */
export function partsOf(style: StyleName) {
  const { buttonStyle, styleOf } = buttonKit(style)
  const { fieldTree } = fieldKit(style)
  const layout = fieldLayoutValues[style]
  const description = fieldTextKit(style).looks.find((l) => l.id === 'description')!.tree.style!.base!
  const labelBase = fieldTree('l', 'l', {}).style!.base!
  const values = screenValues[style]

  const text = (id: string, name: string, level: string, runs: unknown[], base: Base): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: runs as never }, style: { base } })
  const column = (id: string, name: string, base: Base, children: Node[], more: Partial<NonNullable<Node['style']>> = {}): Node => ({ id, kind: 'column', name, slot: {}, style: { base, ...more }, children })
  const rowOf = (id: string, name: string, base: Base, children: Node[], more: Partial<NonNullable<Node['style']>> = {}): Node => ({ id, kind: 'row', name, slot: {}, style: { base, ...more, phone: { direction: 'row', ...more.phone } }, children })

  /** The screen's frame: `flex min-h-svh w-full items-center justify-center p-6 md:p-10`, a column or a row, with a fill and a gap where the screen has them. core has no `svh`: 100vh (gap min-height-svh). */
  const frame = (o: { column?: boolean; bg?: string; gap?: number }, children: Node[]): Node => {
    const base: Base = { width: 'fill', minHeight: { n: 100, unit: 'vh' }, align: 'center', justify: 'center', padding: 40, ...(o.gap ? { gap: o.gap } : {}), ...(o.bg ? { bg: c(o.bg) } : {}) }
    return o.column ? column('root', 'Screen', base, children, { md: { padding: 24 } }) : rowOf('root', 'Screen', base, children, { md: { padding: 24 } })
  }
  /** The two-column page of login-02 and signup-02: `grid min-h-svh lg:grid-cols-2`. The root asks the width of its own block (`queryWidth`): one column, and two from 1024 px (`atWidth`), as `lg:` is, at exactly 1024 px too. */
  const split = (children: Node[]): Node => ({
    id: 'root',
    kind: 'column',
    name: 'Screen',
    slot: {},
    style: { base: { width: 'fill', queryWidth: true } },
    children: [
      {
        id: 'grid',
        kind: 'grid',
        name: 'Grid',
        slot: {},
        style: { base: { width: 'fill', minHeight: { n: 100, unit: 'vh' }, columns: [{ fr: 1 }] }, atWidth: [{ min: 1024, decl: { columns: [{ fr: 1 }, { fr: 1 }] } }] },
        children,
      },
    ],
  })
  /** `w-full max-w-sm` (384), `max-w-xs` (320): the column the form sits in. `wide` is login-04's `md:max-w-4xl`, which is 384 under md. */
  const narrow = (id: string, maxWidth: number, children: Node[], o: { gap?: number; wide?: number; centre?: boolean } = {}): Node =>
    column(id, 'Column', { width: 'fill', maxWidth: px(o.wide ?? maxWidth), ...(o.gap ? { gap: o.gap } : {}), ...(o.centre ? { align: 'center' as const } : {}) }, children, o.wide ? { md: { maxWidth: px(maxWidth) } } : {})

  /** The style's card with its words and children. `centred` is `CardHeader className="text-center"`, `titleSize` `CardTitle className="text-xl"` (which also sets its line height). The title is the page's h1: the card's own is an h3, and shadcn's a div. */
  const card = (o: { title: string; description: string; centred?: boolean; titleSize?: { size: number; line: number } }, children: Node[]): Node => {
    const tree = structuredClone(cardKit(style).looks.find((l) => l.id === 'plain')!.tree)
    tree.id = 'card'
    tree.name = 'Card'
    const [head, content] = tree.children!
    const [title, desc] = head.children!
    title.props = { ...title.props, level: 'h1', runs: [{ text: o.title }] }
    desc.props = { ...desc.props, runs: [{ text: o.description }] }
    if (o.centred) for (const t of [title, desc]) t.style = { base: { ...t.style!.base, textAlign: 'center' } }
    if (o.titleSize) title.style = { base: { ...title.style!.base, size: o.titleSize.size, lineHeight: o.titleSize.line } }
    content.children = children
    return tree
  }
  /** login-04's and signup-04's card: `overflow-hidden p-0` around a grid of the form and a picture (two columns from md). The edge, radius, fill and shadow are the card's own. */
  const splitCard = (children: Node[]): Node => {
    const tree = structuredClone(cardKit(style).looks.find((l) => l.id === 'plain')!.tree)
    tree.id = 'card'
    tree.name = 'Card'
    tree.style = { ...tree.style, base: { ...tree.style!.base, padding: 0, overflow: 'clip' } }
    // the grid is the card's only child (shadcn's CardContent is a grid of its own): one level less, a page nests at most 12 deep
    tree.children = [{ id: 'grid', kind: 'grid', name: 'Grid', slot: {}, style: { base: { columns: [{ fr: 1 }, { fr: 1 }] }, md: { columns: [{ fr: 1 }] }, phone: { columns: [{ fr: 1 }] } }, children }]
    return tree
  }

  /** The form, a FieldGroup (`flex w-full flex-col gap-7`: the style's gap). Its padding is the split card's (`p-6 md:p-8`). */
  const form = (children: Node[], o: { pad?: boolean } = {}): Node => ({
    id: 'form',
    kind: 'form',
    name: 'Form',
    slot: {},
    props: { formId: 'screen' },
    style: { base: { width: 'fill', gap: layout.group, ...(o.pad ? { padding: 32 } : {}) }, ...(o.pad ? { md: { padding: 24 } } : {}) },
    children,
  })
  /** Field: the style's label gap (core's `gap` on a field), `text-base md:text-sm` (`input.size`), the placeholder's colour. Every field is the same style, so the page's css shares one class. */
  const styled = (n: Node, fill = false): Node => {
    n.style = { ...n.style, base: { ...n.style!.base, gap: layout.field, input: { size: 14 }, placeholder: c(MUTED + '-foreground'), ...(fill ? { bg: c('background') } : {}) }, md: { input: { size: 16 } } }
    return n
  }
  /** A Field with a label of its own, a control, and the key an author's `send` names it by. */
  const field = (id: string, name: string, props: Record<string, unknown>, o: { fill?: boolean } = {}): Node => styled(fieldTree(id, name, { key: id, ...props }), o.fill)
  /** A Field with a FieldDescription under its control (the Field's gap sits between them). */
  const described = (id: string, f: Node, words: string): Node => column(`${id}group`, 'Field', { width: 'fill', gap: layout.field }, [f, note(`${id}note`, [{ text: words }], { left: true })])
  /** `Field className="grid grid-cols-2 gap-4"`: two fields side by side; core folds a grid on a phone, as `grid-cols-2` does not (columns kept). */
  const pair = (id: string, kids: Node[], cols = 2, o: { sm?: boolean } = {}): Node => ({
    id,
    kind: 'grid',
    name: 'Fields',
    slot: {},
    style: { base: { width: 'fill', gap: 16, columns: Array.from({ length: cols }, () => ({ fr: 1 })) }, ...(o.sm ? { sm: { columns: [{ fr: 1 }] }, phone: { columns: [{ fr: 1 }] } } : { phone: { columns: Array.from({ length: cols }, () => ({ fr: 1 })) } }) },
    // a grid's `fr` track is minmax(auto, 1fr) (core has no minmax(0, 1fr): gap grid-fr-min): a child with no minimum lets the track be its share, as `grid-cols-2` does
    children: kids.map((k) => ({ ...k, style: { ...k.style, base: { ...k.style?.base, minWidth: px(0) } } })),
  })
  /** Field: a stack of parts under one another with the style's gap (`[&>*]:w-full`). */
  const stack = (id: string, children: Node[]): Node => column(id, 'Field', { width: 'fill', gap: layout.field }, children)

  /** The password with "Forgot your password?" at the end of its label's line: a row of the label's words and the link, which shrink as shadcn's flex row does, and then a field with no label of its own whose placeholder is the word, so core writes `aria-label` (the word is read twice by a screen reader and a click on it does not focus the field: gap field-label-end). */
  const passwordRow = (o: { label: string; forgot: string; underline: number }): Node => {
    // no `minWidth: 'fit'`: the words wrap, so a site's long label and link share the line, as shadcn's flex row does
    const word: Base = { size: labelBase.size as number, lineHeight: labelBase.lineHeight as number, weight: labelBase.weight as number }
    const f = field('password', 'Password', { input: 'password', placeholder: o.label, required: true })
    f.style!.base = { ...f.style!.base, placeholder: TRANSPARENT as unknown as Color }
    return column('passwordgroup', 'Password', { width: 'fill', gap: layout.field }, [
      rowOf('passwordrow', 'Label row', { width: 'fill', align: 'center', justify: 'between' }, [
        text('passwordlabel', 'Label', 'span', [{ text: o.label }], word),
        { id: 'forgot', kind: 'button', name: 'Forgot link', slot: {}, // type: 'button': a button in a form with no link and no type is a submit button, and an author who deletes the link (a site with no reset page) would post the password
        props: { label: o.forgot, link: { page: '/' }, type: 'button' }, style: { base: { size: 14, lineHeight: 20 / 14, weight: 400, padding: 0, minHeight: px(0), color: c('foreground'), underlineOffset: o.underline }, hover: { underline: true }, focus: { outline: LINK_OUTLINE } } },
      ]),
      f,
    ])
  }
  /** A password with no link (a sign-up's, and its confirmation). */
  const passwordField = (id: string, label: string, fill = false): Node => field(id, label, { input: 'password', label, required: true }, { fill })

  /** The default button as the submit. Its type is `button` (see CONNECT); the min height and the border cancel core's rule for a submit button, for the author who flips the type. */
  const submit = (label: string): Node => {
    const s = structuredClone(buttonStyle)
    s.base = { ...s.base, minHeight: px(0), width: 'fill', ...(buttonValues[style].clip ? {} : { borderWidth: 0 }) }
    return { id: 'submit', kind: 'button', name: 'Submit', slot: {}, props: { label, type: 'button' }, style: s }
  }
  /** A provider: the outline button. With a mark it is a link (a row, so the mark sits beside the words in flow, as shadcn's svg does; an address is what a sign-in redirect needs, and `{page: '/'}` is a placeholder the author replaces); without one it is a button that does nothing until it has an address (`providerLink`). `iconOnly` keeps the words as the mark's name. */
  const provider = (id: string, label: string, mark?: MarkName, o: { iconOnly?: boolean } = {}): Node => {
    const s = styleOf('outline')
    s.base = { ...s.base, width: 'fill' }
    if (!mark) return { id, kind: 'button', name: 'Provider', slot: {}, props: { label, type: 'button' }, style: s }
    const shape: Node = { id: `${id}mark`, kind: 'shape', name: 'Mark', slot: {}, props: { geometry: { type: 'path', d: MARKS[mark], view: [24, 24] }, fill: 'currentColor', ...(o.iconOnly ? { label } : {}) }, style: { base: { width: px(16), height: px(16) } } }
    // a row takes no `pressed` layer: Nova's and Rhea's button press (gap provider-pressed)
    delete s.pressed
    return { id, kind: 'row', name: 'Provider', slot: {}, props: { link: { page: '/' } }, style: { ...s, phone: { direction: 'row' } }, children: o.iconOnly ? [shape] : [shape, text(`${id}label`, 'Label', 'span', [{ text: label }], { minWidth: 'fit' })] }
  }
  /** FieldSeparator with its words: the kit's own, its ids prefixed. */
  const separator = (id: string, words: string): Node => {
    const tree = structuredClone(fieldSeparatorKit(style).looks.find((l) => l.id === 'with-content')!.tree)
    const name = (n: Node): Node => ({ ...n, id: n.id === 'root' ? id : `${id}${n.id}`, ...(n.children ? { children: n.children.map(name) } : {}) })
    const out = name(tree)
    out.children![1].props = { ...out.children![1].props, runs: [{ text: words }] }
    return out
  }
  /** FieldDescription with runs (words and links): muted, 14 over 21, centred (`text-center`) and padded (`px-6`) where the screen says. */
  const note = (id: string, runs: unknown[], o: { left?: boolean; padded?: boolean } = {}): Node =>
    text(id, 'Note', 'p', runs, { ...description, ...(o.left ? {} : { textAlign: 'center' as const }), ...(o.padded ? { padding: [0, 24, 0, 24] as [number, number, number, number] } : {}) })
  const link = { page: '/' }
  const linked = (words: string, style: Base = {}) => ({ text: words, link, style: { underline: true, underlineOffset: 4, color: c(MUTED + '-foreground'), ...style } })
  /** "Don't have an account? Sign up": the prompt is run 0, a space run 1 and the link run 2. */
  const prompt = (id: string, before: string, after: string, o: { padded?: boolean } = {}): Node => note(id, [{ text: before }, { text: ' ' }, linked(after)], o)
  /** "By clicking continue, you agree to our Terms of Service and Privacy Policy.": two links. */
  const terms = (): Node => note('terms', [{ text: 'By clicking continue, you agree to our ' }, linked('Terms of Service'), { text: ' and ' }, linked('Privacy Policy'), { text: '.' }], { padded: true })

  /** The logo of login-02, 03 and signup-02, 03: a link of a 24 px mark and the name (`flex items-center gap-2 font-medium`). */
  const logo = (): Node => {
    const mark = rowOf('logomark', 'Mark', { width: px(24), height: px(24), align: 'center', justify: 'center', radius: 8, bg: c('primary') }, [gallery('logoicon', 16, c('primary-foreground'))])
    return withLink(rowOf('logo', 'Logo', { align: 'center', gap: 8, weight: 500, color: c('foreground') }, [mark, text('logoname', 'Name', 'span', [{ text: 'Acme Inc.' }], { size: 16, lineHeight: 1.5, weight: 500 })]))
  }
  const withLink = (n: Node): Node => ({ ...n, props: { ...n.props, link }, style: { ...n.style, focus: { outline: LINK_OUTLINE } } })
  /** lucide's GalleryVerticalEnd as a shape, stroked `color`. */
  const gallery = (id: string, size: number, color: Color): Node => ({
    id,
    kind: 'shape',
    name: 'Logo',
    slot: {},
    props: { geometry: { type: 'path', d: 'M7 2h10M5 6h14M5 10h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z', view: [24, 24] }, fill: 'none', stroke: { color, width: 2 } as never },
    style: { base: { width: px(size), height: px(size) } },
  })
  /** `<h1 className="text-2xl font-bold">` and its text, centred, `gap` apart (`flex flex-col items-center gap-1 text-center`). */
  const heading = (o: { title: string; words: string; gap: number; size?: number; line?: number; inherited?: boolean }): Node => {
    // login-04's words have no size of their own: they are the card's text (16 px in New York, 14 in Nova and Rhea), the others are `text-sm`
    const words = o.inherited ? cardValues[style].body : { size: 14, lineHeight: 20 / 14 }
    return column('heading', 'Heading', { width: 'fill', align: 'center', gap: o.gap }, [
      text('title', 'Title', 'h1', [{ text: o.title }], { size: o.size ?? 24, weight: 700, lineHeight: o.line ?? 32 / 24, textAlign: 'center' }),
      text('description', 'Description', 'p', [{ text: o.words }], { size: words.size, lineHeight: words.lineHeight, color: c(MUTED + '-foreground'), textAlign: 'center', balance: true }),
    ])
  }
  /** The picture half: `relative hidden bg-muted lg:block` (hidden up to `layer`). The picture covers it and is dimmed and grey in dark. */
  const photo = (layer: 'width' | 'md'): Node => ({
    id: 'photo',
    kind: 'box',
    name: 'Picture',
    slot: {},
    style: layer === 'width' ? { base: { position: 'relative', bg: c(MUTED), hidden: true }, atWidth: [{ min: 1024, decl: { hidden: false } }] } : { base: { position: 'relative', bg: c(MUTED) }, md: { hidden: true } },
    children: [
      {
        id: 'image',
        kind: 'image',
        name: 'Image',
        slot: {},
        props: { alt: 'Image', fit: 'cover' },
        style: { base: { position: 'absolute', inset: { top: px(0), left: px(0) }, width: 'fill', height: 'fill', fit: 'cover' }, dark: { filter: { brightness: 0.2, grayscale: 1 } } },
      },
    ],
  })

  return { link: withLink, frame, split, narrow, card, splitCard, form, field, described, pair, stack, passwordRow, passwordField, submit, provider, separator, note, prompt, terms, logo, heading, photo, column, rowOf, text, grow: (n: Node): Node => ({ ...n, slot: { grow: 1 } }), fill: values.signup02InputFill }
}

// ---------------------------------------------------------------- the settings
type Setting = NonNullable<BlockDef['settings']>[number]
const word = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })
const address = (key: string, label: string, path: string): Setting => ({ key, label, type: 'link', actions: [{ do: 'set', path }] })
/** The words of a `prompt` (run 0 the prompt, run 2 the link's words) and its address. */
const promptSettings = (id: string, key: string, label: string): Setting[] => [
  word(`${key}Prompt`, `${label} prompt`, `${id}.props.runs.0.text`),
  word(`${key}Label`, `${label} link words`, `${id}.props.runs.2.text`),
  address(`${key}Link`, `${label} link`, `${id}.props.runs.2.link`),
]
const termsSettings = (): Setting[] => [
  word('termsPrompt', 'Terms prompt', 'terms.props.runs.0.text'),
  word('termsLabel', 'Terms of Service words', 'terms.props.runs.1.text'),
  word('termsAnd', 'Terms joining words', 'terms.props.runs.2.text'),
  word('privacyLabel', 'Privacy Policy words', 'terms.props.runs.3.text'),
  address('termsLink', 'Terms of Service link', 'terms.props.runs.1.link'),
  address('privacyLink', 'Privacy Policy link', 'terms.props.runs.3.link'),
]
/** A provider's words and its address: a button with no mark does nothing until it has an address; a mark's row is a link already (`{page: '/'}` until the author sets it). An icon-only mark's words are its name. */
const providerSettings = (id: string, key: string, label: string, how: 'button' | 'row' | 'icon' = 'row'): Setting[] => [
  word(`${key}Label`, `${label} words`, how === 'button' ? `${id}.props.label` : how === 'icon' ? `${id}mark.props.label` : `${id}label.props.runs`),
  address(`${key}Link`, `${label} address`, `${id}.props.link`),
]
const imageSettings = (): Setting[] => [
  { key: 'src', label: 'Image address', type: 'text', actions: [{ do: 'set', path: 'image.props.src', unsetWhenEmpty: true }] },
  word('alt', 'Image description', 'image.props.alt'),
]
const logoSettings = (icon = false): Setting[] => [word('logoName', 'Logo name', icon ? 'logoicon.props.label' : 'logoname.props.runs'), address('logoLink', 'Logo link', 'logo.props.link')]
const separatorSetting = word('separatorLabel', 'Separator words', 'seplabel.props.runs')
const emailPlaceholder = word('emailPlaceholder', 'Email placeholder', 'email.props.placeholder')
const namePlaceholder = word('namePlaceholder', 'Name placeholder', 'name.props.placeholder')

const guide = (what: string, settings: Setting[]) => `shadcn's ${what} Addresses are the settings ending in Link${settings.some((x) => x.key === 'src') ? '; src and alt are the picture' : ''}. ${CONNECT}`

type Kit = (style: StyleName) => BlockDef
const make = (id: string, name: string, what: string, tree: (p: ReturnType<typeof partsOf>) => Node, setters: Setting[], version = 1): Kit => (style) => {
  const p = partsOf(style)
  return { id: `shadcn.${id}`, version, name, category: 'screens', guide: guide(what, setters), looks: [{ id: 'default', name: 'Default', tree: tree(p) }], settings: setters }
}

const account = (): Setting[] => [
  word('title', 'Title', 'title.props.runs'),
  word('description', 'Description', 'description.props.runs'),
]
/** The password's words: the visible word and the field's name for a screen reader (its placeholder, core's aria-label) are one setting: `shadcn.screens.password` writes both. */
const emailPassword: Setting[] = [
  word('emailLabel', 'Email label', 'email.props.label'),
  emailPlaceholder,
  { key: 'passwordLabel', label: 'Password label', type: 'text', fn: 'shadcn.screens.password' },
  word('forgotLabel', 'Forgot link words', 'forgot.props.label'),
  address('forgotLink', 'Forgot link', 'forgot.props.link'),
]
const submitSetting = word('submitLabel', 'Submit words', 'submit.props.label')
const nameEmailPassword: Setting[] = [
  word('nameLabel', 'Name label', 'name.props.label'),
  namePlaceholder,
  word('emailLabel', 'Email label', 'email.props.label'),
  emailPlaceholder,
  word('emailNote', 'Email note', 'emailnote.props.runs'),
  word('passwordLabel', 'Password label', 'password.props.label'),
  word('passwordNote', 'Password note', 'passwordnote.props.runs'),
  word('confirmLabel', 'Confirm label', 'confirm.props.label'),
  word('confirmNote', 'Confirm note', 'confirmnote.props.runs'),
]

export const login01Kit = make(
  'login-01', 'Login 01', 'login-01: a card with an email and a password, Login, a provider button and Sign up.',
  (p) =>
    p.frame({}, [
      p.narrow('column', 384, [
        p.card({ title: 'Login to your account', description: 'Enter your email below to login to your account' }, [
          p.form([
            p.field('email', 'Email', { input: 'email', label: 'Email', placeholder: 'm@example.com', required: true }),
            p.passwordRow({ label: 'Password', forgot: 'Forgot your password?', underline: 4 }),
            p.stack('actions', [p.submit('Login'), p.provider('provider', 'Login with Google'), p.prompt('signup', "Don't have an account?", 'Sign up')]),
          ]),
        ]),
      ]),
    ]),
  [...account(), ...emailPassword, submitSetting, ...providerSettings('provider', 'provider', 'Provider', 'button'), ...promptSettings('signup', 'signup', 'Sign up')],
  2,
)

export const login02Kit = make(
  'login-02', 'Login 02', 'login-02: two columns, the form with a logo and GitHub on one, a picture on the other.',
  (p) =>
    p.split([
      p.column('left', 'Form side', { padding: 40, gap: 16 }, [
        p.rowOf('logorow', 'Logo row', { width: 'fill', justify: 'start', gap: 8 }, [p.logo()], { md: { justify: 'center' } }),
        p.grow(p.rowOf('center', 'Centre', { align: 'center', justify: 'center' }, [
          p.narrow('column', 320, [
            p.form([
              p.heading({ title: 'Login to your account', words: 'Enter your email below to login to your account', gap: 4 }),
              p.field('email', 'Email', { input: 'email', label: 'Email', placeholder: 'm@example.com', required: true }),
              p.passwordRow({ label: 'Password', forgot: 'Forgot your password?', underline: 4 }),
              p.stack('submitfield', [p.submit('Login')]),
              p.separator('sep', 'Or continue with'),
              p.stack('actions', [p.provider('github', 'Login with GitHub', 'github'), p.prompt('signup', "Don't have an account?", 'Sign up')]),
            ]),
          ]),
        ])),
      ], { md: { padding: 24 } }),
      p.photo('width'),
    ]),
  [...account(), ...emailPassword, submitSetting, ...providerSettings('github', 'github', 'GitHub'), ...promptSettings('signup', 'signup', 'Sign up'), ...imageSettings(), ...logoSettings(), separatorSetting],
  2,
)

const providers2 = (p: ReturnType<typeof partsOf>, verb: string) => [p.provider('apple', `${verb} with Apple`, 'apple'), p.provider('google', `${verb} with Google`, 'google')]
const providers3 = (p: ReturnType<typeof partsOf>, verb: string) => p.pair('providers', [p.provider('apple', `${verb} with Apple`, 'apple', { iconOnly: true }), p.provider('google', `${verb} with Google`, 'google', { iconOnly: true }), p.provider('meta', `${verb} with Meta`, 'meta', { iconOnly: true })], 3)
const appleGoogle = (): Setting[] => [...providerSettings('apple', 'apple', 'Apple'), ...providerSettings('google', 'google', 'Google')]
const appleGoogleMeta = (): Setting[] => [...providerSettings('apple', 'apple', 'Apple', 'icon'), ...providerSettings('google', 'google', 'Google', 'icon'), ...providerSettings('meta', 'meta', 'Meta', 'icon')]

export const login03Kit = make(
  'login-03', 'Login 03', 'login-03: a muted page, a logo, a card with Apple and Google, then email and password, and the terms.',
  (p) =>
    p.frame({ column: true, bg: 'muted', gap: 24 }, [
      p.narrow('column', 384, [
        p.logo(),
        p.column('wrap', 'Form', { width: 'fill', gap: 24 }, [
          p.card({ title: 'Welcome back', description: 'Login with your Apple or Google account', centred: true, titleSize: { size: 20, line: 28 / 20 } }, [
            p.form([
              p.stack('providers', providers2(p, 'Login')),
              p.separator('sep', 'Or continue with'),
              p.field('email', 'Email', { input: 'email', label: 'Email', placeholder: 'm@example.com', required: true }),
              p.passwordRow({ label: 'Password', forgot: 'Forgot your password?', underline: 4 }),
              p.stack('actions', [p.submit('Login'), p.prompt('signup', "Don't have an account?", 'Sign up')]),
            ]),
          ]),
          p.terms(),
        ]),
      ], { gap: 24, centre: true }),
    ]),
  [...account(), ...emailPassword, submitSetting, ...appleGoogle(), ...promptSettings('signup', 'signup', 'Sign up'), ...termsSettings(), ...logoSettings(), separatorSetting],
  2,
)

export const login04Kit = make(
  'login-04', 'Login 04', 'login-04: a muted page, a card of the form and a picture, three icon providers, and the terms.',
  (p) =>
    p.frame({ column: true, bg: 'muted' }, [
      p.narrow('column', 384, [
          p.splitCard([
            p.form(
              [
                p.heading({ title: 'Welcome back', words: 'Login to your Acme Inc account', gap: 8, inherited: true }),
                p.field('email', 'Email', { input: 'email', label: 'Email', placeholder: 'm@example.com', required: true }),
                p.passwordRow({ label: 'Password', forgot: 'Forgot your password?', underline: 2 }),
                p.stack('submitfield', [p.submit('Login')]),
                p.separator('sep', 'Or continue with'),
                providers3(p, 'Login'),
                p.prompt('signup', "Don't have an account?", 'Sign up'),
              ],
              { pad: true },
            ),
            p.photo('md'),
          ]),
          p.terms(),
      ], { wide: 896, gap: 24 }),
    ]),
  [...account(), ...emailPassword, submitSetting, ...appleGoogleMeta(), ...promptSettings('signup', 'signup', 'Sign up'), ...termsSettings(), ...imageSettings(), separatorSetting],
  2,
)

export const login05Kit = make(
  'login-05', 'Login 05', 'login-05: the page with a logo, an email, Login, Or, Apple and Google, and the terms.',
  (p) =>
    p.frame({ column: true, bg: 'background', gap: 24 }, [
      p.narrow('column', 384, [
        p.column('wrap', 'Form', { width: 'fill', gap: 24 }, [
          p.form([
            p.column('heading', 'Heading', { width: 'fill', align: 'center', gap: 8 }, [
              p.link(p.rowOf('logo', 'Logo', { width: px(32), height: px(32), align: 'center', justify: 'center', color: c('foreground') }, [{ id: 'logoicon', kind: 'shape', name: 'Acme Inc.', slot: {}, props: { geometry: { type: 'path', d: 'M7 2h10M5 6h14M5 10h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z', view: [24, 24] }, fill: 'none', stroke: { color: c('foreground'), width: 2 } as never, label: 'Acme Inc.' }, style: { base: { width: px(24), height: px(24) } } }])),
              p.text('title', 'Title', 'h1', [{ text: 'Welcome to Acme Inc.' }], { size: 20, weight: 700, lineHeight: 28 / 20, textAlign: 'center' }),
              p.prompt('signup', "Don't have an account?", 'Sign up'),
            ]),
            p.field('email', 'Email', { input: 'email', label: 'Email', placeholder: 'm@example.com', required: true }),
            p.stack('submitfield', [p.submit('Login')]),
            p.separator('sep', 'Or'),
            p.pair('providers', providers2(p, 'Continue'), 2, { sm: true }),
          ]),
          p.terms(),
        ]),
      ]),
    ]),
  [word('title', 'Title', 'title.props.runs'), word('emailLabel', 'Email label', 'email.props.label'), submitSetting, ...appleGoogle(), ...promptSettings('signup', 'signup', 'Sign up'), ...termsSettings(), emailPlaceholder, separatorSetting, ...logoSettings(true)],
)

const emailField = (p: ReturnType<typeof partsOf>, note: boolean) => {
  const f = p.field('email', 'Email', { input: 'email', label: 'Email', placeholder: 'm@example.com', required: true })
  return note ? p.described('email', f, "We'll use this to contact you. We will not share your email with anyone else.") : f
}
const nameField = (p: ReturnType<typeof partsOf>, fill: boolean) => p.field('name', 'Full Name', { label: 'Full Name', placeholder: 'John Doe', required: true }, { fill })

export const signup01Kit = make(
  'signup-01', 'Signup 01', 'signup-01: a card with a name, an email, a password and its confirmation, Create Account, Google and Sign in.',
  (p) =>
    p.frame({}, [
      p.narrow('column', 384, [
        p.card({ title: 'Create an account', description: 'Enter your information below to create your account' }, [
          p.form([
            nameField(p, false),
            emailField(p, true),
            p.described('password', p.passwordField('password', 'Password'), 'Must be at least 8 characters long.'),
            p.described('confirm', p.passwordField('confirm', 'Confirm Password'), 'Please confirm your password.'),
            p.stack('actions', [p.submit('Create Account'), p.provider('provider', 'Sign up with Google'), p.prompt('signin', 'Already have an account?', 'Sign in', { padded: true })]),
          ]),
        ]),
      ]),
    ]),
  [...account(), ...nameEmailPassword, submitSetting, ...providerSettings('provider', 'provider', 'Provider', 'button'), ...promptSettings('signin', 'signin', 'Sign in')],
)

export const signup02Kit = make(
  'signup-02', 'Signup 02', 'signup-02: two columns, the sign-up form with a logo and GitHub on one, a picture on the other.',
  (p) =>
    p.split([
      p.column('left', 'Form side', { padding: 40, gap: 16 }, [
        p.rowOf('logorow', 'Logo row', { width: 'fill', justify: 'start', gap: 8 }, [p.logo()], { md: { justify: 'center' } }),
        p.grow(p.rowOf('center', 'Centre', { align: 'center', justify: 'center' }, [
          p.narrow('column', 320, [
            p.form([
              p.heading({ title: 'Create your account', words: 'Fill in the form below to create your account', gap: 4 }),
              nameField(p, p.fill),
              p.described('email', p.field('email', 'Email', { input: 'email', label: 'Email', placeholder: 'm@example.com', required: true }, { fill: p.fill }), "We'll use this to contact you. We will not share your email with anyone else."),
              p.described('password', p.passwordField('password', 'Password', p.fill), 'Must be at least 8 characters long.'),
              p.described('confirm', p.passwordField('confirm', 'Confirm Password', p.fill), 'Please confirm your password.'),
              p.stack('submitfield', [p.submit('Create Account')]),
              p.separator('sep', 'Or continue with'),
              p.stack('actions', [p.provider('github', 'Sign up with GitHub', 'github'), p.prompt('signin', 'Already have an account?', 'Sign in', { padded: true })]),
            ]),
          ]),
        ])),
      ], { md: { padding: 24 } }),
      p.photo('width'),
    ]),
  [...account(), ...nameEmailPassword, submitSetting, ...providerSettings('github', 'github', 'GitHub'), ...promptSettings('signin', 'signin', 'Sign in'), ...imageSettings(), ...logoSettings(), separatorSetting],
)

export const signup03Kit = make(
  'signup-03', 'Signup 03', 'signup-03: a muted page, a logo, a card with name, email, password and confirmation side by side, and the terms.',
  (p) =>
    p.frame({ column: true, bg: 'muted', gap: 24 }, [
      p.narrow('column', 384, [
        p.logo(),
        p.column('wrap', 'Form', { width: 'fill', gap: 24 }, [
          p.card({ title: 'Create your account', description: 'Enter your email below to create your account', centred: true, titleSize: { size: 20, line: 28 / 20 } }, [
            p.form([
              nameField(p, false),
              p.field('email', 'Email', { input: 'email', label: 'Email', placeholder: 'm@example.com', required: true }),
              p.stack('passwords', [p.pair('pair', [p.passwordField('password', 'Password'), p.passwordField('confirm', 'Confirm Password')]), p.note('passwordnote', [{ text: 'Must be at least 8 characters long.' }], { left: true })]),
              p.stack('actions', [p.submit('Create Account'), p.prompt('signin', 'Already have an account?', 'Sign in')]),
            ]),
          ]),
          p.terms(),
        ]),
      ], { gap: 24, centre: true }),
    ]),
  [...account(), word('nameLabel', 'Name label', 'name.props.label'), word('emailLabel', 'Email label', 'email.props.label'), word('passwordLabel', 'Password label', 'password.props.label'), word('confirmLabel', 'Confirm label', 'confirm.props.label'), word('passwordNote', 'Password note', 'passwordnote.props.runs'), submitSetting, ...promptSettings('signin', 'signin', 'Sign in'), ...termsSettings(), ...logoSettings(), namePlaceholder, emailPlaceholder],
)

export const signup04Kit = make(
  'signup-04', 'Signup 04', 'signup-04: a muted page, a card of the sign-up form and a picture, three icon providers, and the terms.',
  (p) =>
    p.frame({ column: true, bg: 'muted' }, [
      p.narrow('column', 384, [
          p.splitCard([
            p.form(
              [
                p.heading({ title: 'Create your account', words: 'Enter your email below to create your account', gap: 8 }),
                emailField(p, true),
                p.stack('passwords', [p.pair('pair', [p.passwordField('password', 'Password'), p.passwordField('confirm', 'Confirm Password')]), p.note('passwordnote', [{ text: 'Must be at least 8 characters long.' }], { left: true })]),
                p.stack('submitfield', [p.submit('Create Account')]),
                p.separator('sep', 'Or continue with'),
                providers3(p, 'Sign up'),
                p.prompt('signin', 'Already have an account?', 'Sign in'),
              ],
              { pad: true },
            ),
            p.photo('md'),
          ]),
          p.terms(),
      ], { wide: 896, gap: 24 }),
    ]),
  [...account(), word('emailLabel', 'Email label', 'email.props.label'), word('emailNote', 'Email note', 'emailnote.props.runs'), word('passwordLabel', 'Password label', 'password.props.label'), word('confirmLabel', 'Confirm label', 'confirm.props.label'), word('passwordNote', 'Password note', 'passwordnote.props.runs'), submitSetting, ...appleGoogleMeta(), ...promptSettings('signin', 'signin', 'Sign in'), ...termsSettings(), ...imageSettings(), emailPlaceholder, separatorSetting],
)

export const signup05Kit = make(
  'signup-05', 'Signup 05', 'signup-05: the page with a logo, an email, Create Account, Or, Apple and Google, and the terms.',
  (p) =>
    p.frame({ column: true, bg: 'background', gap: 24 }, [
      p.narrow('column', 384, [
        p.column('wrap', 'Form', { width: 'fill', gap: 24 }, [
          p.form([
            p.column('heading', 'Heading', { width: 'fill', align: 'center', gap: 8 }, [
              p.link(p.rowOf('logo', 'Logo', { width: px(32), height: px(32), align: 'center', justify: 'center', color: c('foreground') }, [{ id: 'logoicon', kind: 'shape', name: 'Acme Inc.', slot: {}, props: { geometry: { type: 'path', d: 'M7 2h10M5 6h14M5 10h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z', view: [24, 24] }, fill: 'none', stroke: { color: c('foreground'), width: 2 } as never, label: 'Acme Inc.' }, style: { base: { width: px(24), height: px(24) } } }])),
              p.text('title', 'Title', 'h1', [{ text: 'Welcome to Acme Inc.' }], { size: 20, weight: 700, lineHeight: 28 / 20, textAlign: 'center' }),
              p.prompt('signin', 'Already have an account?', 'Sign in'),
            ]),
            p.field('email', 'Email', { input: 'email', label: 'Email', placeholder: 'm@example.com', required: true }),
            p.stack('submitfield', [p.submit('Create Account')]),
            p.separator('sep', 'Or'),
            p.pair('providers', providers2(p, 'Continue'), 2, { sm: true }),
          ]),
          p.terms(),
        ]),
      ]),
    ]),
  [word('title', 'Title', 'title.props.runs'), word('emailLabel', 'Email label', 'email.props.label'), submitSetting, ...appleGoogle(), ...promptSettings('signin', 'signin', 'Sign in'), ...termsSettings(), emailPlaceholder, separatorSetting, ...logoSettings(true)],
)

export const SCREEN_KITS: Record<string, Kit> = {
  'login-01': login01Kit, 'login-02': login02Kit, 'login-03': login03Kit, 'login-04': login04Kit, 'login-05': login05Kit,
  'signup-01': signup01Kit, 'signup-02': signup02Kit, 'signup-03': signup03Kit, 'signup-04': signup04Kit, 'signup-05': signup05Kit,
}
export const SCREEN_BLOCKS: BlockDef[] = Object.values(SCREEN_KITS).map((k) => k('new-york'))
export const login01Block = SCREEN_BLOCKS[0]

/** `passwordLabel`: the visible word of the password row and the placeholder that names the field for a screen reader, written together (core's text settings write one value to one kind of path). */
export const screenSettingFns = (): Record<string, SettingFn> => ({
  'shadcn.screens.password': {
    read: (root) => {
      let out: string | undefined
      walkNodes(root, (n) => { if (n.id.endsWith('.passwordlabel')) out = (n.props as { runs?: { text?: string }[] }).runs?.[0]?.text })
      return out
    },
    apply: (root, value) => {
      const next = structuredClone(root)
      walkNodes(next, (n) => {
        if (n.id.endsWith('.passwordlabel')) (n.props as { runs: unknown }).runs = [{ text: String(value) }]
        if (n.id.endsWith('.password') && n.kind === 'field') (n.props as { placeholder?: string }).placeholder = String(value)
      })
      return next
    },
  },
})
const walkNodes = (n: Node, f: (n: Node) => void) => { f(n); n.children?.forEach((c) => walkNodes(c, f)) }
