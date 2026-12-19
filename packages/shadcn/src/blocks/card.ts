import type { BlockDef, Color, Node } from '@culmjs/core'
import { c, ringOf } from '../palette.ts'
import { cardValues } from '../styles/card.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'

// shadcn.card, built from the style's table (styles/card.ts).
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

export function cardKit(style: StyleName): BlockDef {
  const v = cardValues[style]
  const { styleOf, buttonStyle } = buttonKit(style)
  // The one place a style changes the tree and not only its numbers: nova and rhea put the horizontal padding on the parts, and nova's footer is a band.
  const parts = v.padOn === 'parts'
  const sides = { padding: [0, v.pad, 0, v.pad] as [number, number, number, number] }

  // CardTitle, then CardDescription: text-sm text-muted-foreground.
  const title = () => text('title', 'h3', 'Card title', { size: v.title.size, weight: v.title.weight, lineHeight: v.title.lineHeight })
  const description = () => text('description', 'p', 'Card description', { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') })

  // CardHeader: a grid, a gap between its rows.
  const head = (): Node => ({
    id: 'head',
    kind: 'column',
    name: 'Head',
    slot: {},
    style: { base: { gap: v.headGap, ...(parts ? sides : {}) } },
    children: [title(), description()],
  })

  // CardHeader holding a CardAction: grid-cols-[1fr_auto], the action in column 2 over both rows, at the top and the end.
  const headWithAction = (): Node => ({
    id: 'head',
    kind: 'row',
    name: 'Head',
    slot: {},
    style: { base: { gap: v.headGap, justify: 'between', align: 'start', ...(parts ? sides : {}) }, ...phoneRow },
    children: [
      { id: 'heading', kind: 'column', name: 'Heading', slot: {}, style: { base: { gap: v.headGap } }, children: [title(), description()] },
      // The link variant, as in shadcn's login-form block. The link defaults to the home page: a button with no link compiles to an <a> with no href on a site.
      { id: 'cardaction', kind: 'button', name: 'Header action', slot: {}, props: { label: 'Sign up', link: { page: '/' } }, style: styleOf('link') },
    ],
  })

  // CardContent: the card's type size.
  const content = (): Node => ({
    id: 'content',
    kind: 'column',
    name: 'Content',
    slot: {},
    ...(parts ? { style: { base: sides } } : {}),
    children: [text('body', 'p', 'Card content', { size: v.body.size, lineHeight: v.body.lineHeight })],
  })

  // CardFooter: flex items-center. Its one child (a note or a button) is the same pixels in a column as in a row, and a column keeps the card inside a surface that lists no row kind.
  const footerOf = (child: Node): Node => ({ id: 'footer', kind: 'column', name: 'Footer', slot: {}, ...(parts ? { style: { base: v.footer === 'band' ? band() : sides } } : {}), children: [child] })
  // The band: bg-muted/50 rounded-b-xl border-t p-(--card-spacing). The card keeps its bottom padding (pb-0 only where a footer is drawn), and the band takes it back with a negative margin, so a hidden footer leaves the padding.
  const band = () => ({ padding: v.pad, bg: c('muted-50'), borderTop: { width: 1, color: c('border') }, radius: [0, 0, v.radius, v.radius] as [number, number, number, number], margin: [0, 0, -v.pad, 0] as [number, number, number, number] })

  const footer = footerOf(text('note', 'p', 'Card footer', { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') }))

  // The footer button is shadcn.button's default (R6). The link defaults to the home page, as above.
  const action = footerOf({ id: 'action', kind: 'button', name: 'Action', slot: {}, props: { label: 'Continue', link: { page: '/' } }, style: structuredClone(buttonStyle) })

  // ring-1, then shadow-sm where the style has it (Tailwind lists the ring before the shadow)
  const ring = v.edge === 'ring' ? ringOf(v.ring as 'card-ring') : undefined
  const ringShadow = (color: Color) => [{ x: 0, y: 0, blur: 0, spread: 1, color }, ...(v.shadow ? [{ style: 'shadcn-shadow-sm' }] : [])]

  const root = (children: Node[]): Node => ({
    id: 'root',
    kind: 'column',
    name: 'Card',
    slot: {},
    style: {
      base:
        v.edge === 'border'
          ? { padding: v.pad, gap: v.gap, radius: v.radius, border: { width: 1, color: c('border') }, bg: c('card'), color: c('card-foreground'), shadow: { style: 'shadcn-shadow-sm' } }
          : { padding: [v.pad, 0, v.pad, 0] as [number, number, number, number], gap: v.gap, radius: v.radius, bg: c('card'), color: c('card-foreground'), shadow: ringShadow(ring!.light) },
      ...(ring?.dark ? { dark: { shadow: ringShadow(ring.dark) } } : {}),
    },
    children,
  })

  return {
    id: 'shadcn.card',
    version: 3,
    name: 'Card',
    category: 'containers',
    guide:
      'A titled box. Safe in a surface: column and text kinds, plus the button kind for the actions (row too for with-card-action), and shadcn.card in blocks. Settings title, description, showFooter (hides the action too), actionLabel and actionLink (ignored on plain and with-footer), cardActionLabel and cardActionLink (with-card-action only). A link is {url}, {page} or {email}, never a bare string. For a surface action, first clear its link with setProps {link: null} (else surface.buttonAction).',
    looks: [
      { id: 'plain', name: 'Plain', tree: root([head(), content()]) },
      { id: 'with-footer', name: 'With footer', tree: root([head(), content(), footer]) },
      { id: 'with-action', name: 'With action', tree: root([head(), content(), action]) },
      { id: 'with-card-action', name: 'With card action', tree: root([headWithAction(), content(), action]) },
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
}

export const cardBlock: BlockDef = cardKit('new-york')
