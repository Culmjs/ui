import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { buttonStyle, styleOf } from './button.ts'

// shadcn.card: shadcn v4 (new-york) card.tsx at c666d3cf. Every number is one of its Tailwind classes (py-6 and gap-6 are 24, rounded-xl is 14, gap-2 is 8, px-6 is 24).
// The px-6 of CardHeader, CardContent and CardFooter is the card's own left and right padding here: the same pixels, and three padding rules fewer in a page that holds only 16,000 bytes of css.
// A row folds to a column on a phone unless its phone layer says row; shadcn's header never folds.
const phoneRow = { phone: { direction: 'row' as const } }

const text = (id: string, level: string, words: string, base: Record<string, unknown>): Node => ({
  id,
  kind: 'text',
  name: id[0].toUpperCase() + id.slice(1),
  slot: {},
  props: { level, runs: [{ text: words }] },
  style: { base },
})

// CardTitle: leading-none font-semibold, at the 16 px it inherits. CardDescription: text-sm text-muted-foreground.
const title = () => text('title', 'h3', 'Card title', { size: 16, weight: 600, lineHeight: 1 })
const description = () => text('description', 'p', 'Card description', { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') })

// CardHeader: a grid, gap-2 between its rows, px-6.
const head = (): Node => ({
  id: 'head',
  kind: 'column',
  name: 'Head',
  slot: {},
  style: { base: { gap: 8 } },
  children: [title(), description()],
})

// CardHeader holding a CardAction: grid-cols-[1fr_auto], the action in column 2 over both rows, at the top and the end.
const headWithAction = (): Node => ({
  id: 'head',
  kind: 'row',
  name: 'Head',
  slot: {},
  style: { base: { gap: 8, justify: 'between', align: 'start' }, ...phoneRow },
  children: [
    { id: 'heading', kind: 'column', name: 'Heading', slot: {}, style: { base: { gap: 8 } }, children: [title(), description()] },
    // The link variant, as in shadcn's login-form block. The link defaults to the home page: a button with no link compiles to an <a> with no href on a site.
    { id: 'cardaction', kind: 'button', name: 'Header action', slot: {}, props: { label: 'Sign up', link: { page: '/' } }, style: styleOf('link') },
  ],
})

// CardContent: px-6, at the 16 px / 1.5 it inherits.
const content = (): Node => ({
  id: 'content',
  kind: 'column',
  name: 'Content',
  slot: {},
  children: [text('body', 'p', 'Card content', { size: 16, lineHeight: 1.5 })],
})

// CardFooter: flex items-center px-6. Its one child (a note or a button) is the same pixels in a column as in a row, and a column keeps the card inside a surface that lists no row kind.
const footerOf = (child: Node): Node => ({ id: 'footer', kind: 'column', name: 'Footer', slot: {}, children: [child] })

const footer = footerOf(text('note', 'p', 'Card footer', { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') }))

// The footer button is shadcn.button's default (R6). The link defaults to the home page, as above.
const action = footerOf({ id: 'action', kind: 'button', name: 'Action', slot: {}, props: { label: 'Continue', link: { page: '/' } }, style: structuredClone(buttonStyle) })

// Card: flex flex-col gap-6 rounded-xl border bg-card py-6 text-card-foreground shadow-sm.
const card = (children: Node[]): Node => ({
  id: 'root',
  kind: 'column',
  name: 'Card',
  slot: {},
  style: {
    base: {
      padding: 24,
      gap: 24,
      radius: 14,
      border: { width: 1, color: c('border') },
      bg: c('card'),
      color: c('card-foreground'),
      shadow: { style: 'shadcn-shadow-sm' },
    },
  },
  children,
})

export const cardBlock: BlockDef = {
  id: 'shadcn.card',
  version: 1,
  name: 'Card',
  category: 'containers',
  guide:
    'A titled box. Safe in a surface: column and text kinds, plus the button kind for the actions (row too for with-card-action), and shadcn.card in blocks. Settings title, description, showFooter (hides the action too), actionLabel and actionLink (ignored on plain and with-footer), cardActionLabel and cardActionLink (with-card-action only). A link is {url}, {page} or {email}, never a bare string. For a surface action, first clear its link with setProps {link: null} (else surface.buttonAction).',
  looks: [
    { id: 'plain', name: 'Plain', tree: card([head(), content()]) },
    { id: 'with-footer', name: 'With footer', tree: card([head(), content(), footer]) },
    { id: 'with-action', name: 'With action', tree: card([head(), content(), action]) },
    { id: 'with-card-action', name: 'With card action', tree: card([headWithAction(), content(), action]) },
  ],
  settings: [
    { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
    { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
    // `show` hides the footer when the value is empty. It acts on with-footer and with-action (its action section is also `footer`), and a `show` has no read-back.
    {
      key: 'showFooter',
      label: 'Footer',
      type: 'select',
      options: [
        { label: 'Show', value: 'show' },
        { label: 'Hide', value: '' },
      ],
      actions: [{ do: 'show', nodes: ['footer'] }],
    },
    // Like showFooter, these skip a look that lacks the node: they act on with-action only.
    { key: 'actionLabel', label: 'Action label', type: 'text', actions: [{ do: 'set', path: 'action.props.label' }] },
    { key: 'actionLink', label: 'Action link', type: 'link', actions: [{ do: 'set', path: 'action.props.link' }] },
    // The CardAction of with-card-action; the other looks lack the node and skip these.
    { key: 'cardActionLabel', label: 'Card action label', type: 'text', actions: [{ do: 'set', path: 'cardaction.props.label' }] },
    { key: 'cardActionLink', label: 'Card action link', type: 'link', actions: [{ do: 'set', path: 'cardaction.props.link' }] },
  ],
}
