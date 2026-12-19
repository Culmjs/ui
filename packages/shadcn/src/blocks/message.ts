import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { avatarBlock } from './avatar.ts'
import type { StyleName } from '../styles/index.ts'
import { bubbleId, bubbleKit, contentId } from './bubble.ts'
import { buttonKit } from './button.ts'
import { chooseOf, labels, type Decl } from './style.ts'

// shadcn.message: shadcn v4 (new-york) message.tsx at c666d3cf. MessageGroup `flex min-w-0 flex-col gap-2`; Message `group/message relative flex w-full min-w-0 gap-2 text-sm data-[align=end]:flex-row-reverse`;
// MessageAvatar `flex w-fit min-w-8 shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-muted`, `-translate-y-8` when the message has a footer; MessageContent `flex w-full min-w-0 flex-col gap-2.5`,
// `self-end` on every child at align end; MessageHeader and MessageFooter `flex max-w-full min-w-0 items-center px-3 text-xs font-medium text-muted-foreground`, `px-0` when the message holds a ghost bubble, the footer `justify-end` at align end.
// The root is a MessageGroup of one or two messages (the same pixels as a bare Message): one root keeps every look's settings on one set of ids.
// `self-end` on the avatar has no decl in core (no align-self): the avatar sits in a column that stretches the row's height and pushes it to the bottom (`justify: end`). `flex-row-reverse` is `order` on the avatar column.
// The avatar is shadcn.avatar's fallback look (its tree, ids renamed): the same 32 px fallback circle. The bubbles are shadcn.bubble's nodes. Footer buttons are shadcn's ghost icon button (R6).
const px = (n: number) => ({ n, unit: 'px' as const })
const phoneRow = { phone: { direction: 'row' as const } }
const sfx = (n: number) => (n === 1 ? '' : String(n))
const text = (id: string, name: string, words: string): Node => ({
  id,
  kind: 'text',
  name,
  slot: {},
  props: { level: 'span', runs: [{ text: words }] },
  style: { base: { size: 12, lineHeight: 16 / 12, weight: 500, color: c('muted-foreground') } },
})
// px-3, or px-0 with a ghost bubble (the variant setting writes it); hidden until shown
const edge = (id: string, name: string, words: string): Node => ({
  id,
  kind: 'row',
  name,
  slot: {},
  style: { base: { hidden: true, maxWidth: { n: 100, unit: '%' }, minWidth: px(0), align: 'center', padding: [0, 12, 0, 12] }, ...phoneRow },
  children: [text(`${id}text`, `${name} text`, words)],
})

const avatarTree = (n: number): Node => {
  const look = avatarBlock.looks!.find((l) => l.id === 'fallback')!
  const rename: Record<string, string> = { root: `avatar${sfx(n)}`, fb: `fb${sfx(n)}`, initials: `initials${sfx(n)}` }
  const walk = (x: Node): Node => ({ ...x, id: rename[x.id] ?? x.id, children: x.children?.map(walk) })
  // the avatar is an unclipped wrapper of a clipped circle and a badge (avatar.ts); here there is no badge and the box clips, so the wrapper is the clipped circle holding the fallback
  const root = structuredClone(look.tree) as Node
  const circle = root.children!.find((k) => k.id === 'circle')!
  return walk({ ...root, style: { ...root.style, base: { ...root.style!.base, radius: 999, overflow: 'clip' } }, children: circle.children })
}
const avatarOf = (n: number, shown: boolean): Node => ({
  id: `avatarcol${sfx(n)}`,
  kind: 'column',
  name: 'Avatar',
  slot: {},
  style: { base: { justify: 'end', minWidth: px(32), ...(shown ? {} : { hidden: true }) } },
  children: [
    {
      id: `avatarbox${sfx(n)}`,
      kind: 'row',
      name: 'Message avatar',
      slot: {},
      // w-fit min-w-8 overflow-hidden rounded-full bg-muted; the 32 px circle of the avatar fills it
      style: { base: { width: 'fit', minWidth: px(32), align: 'center', justify: 'center', overflow: 'clip', radius: 999, bg: c('muted') }, ...phoneRow },
      children: [avatarTree(n)],
    },
  ],
})

type Part = { avatar?: boolean; header?: boolean; footer?: boolean; text?: string; bubbles?: number[]; actions?: boolean }
const WORDS = 'The build failed during dependency installation.'
const MORE = 'Something went wrong with the build. The libraries are not installed correctly. Try running the build again.'
// lucide 0.474.0 thumbs-up and thumbs-down (24-unit view, stroke 2), `d` verbatim; core's icon table has neither, so each is a `shape` as the spinner's ring is (a shape's stroke has butt caps, lucide's are round). Copy is core's `copy` icon.
// shadcn's message-actions example is Copy, Like and Dislike at `size="icon"`; its Retry (refresh-ccw at icon-xs beside "Failed to send", in a separate end message) is not built.
const THUMBS_UP = 'M7 10v12 M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z'
const THUMBS_DOWN = 'M17 14V2 M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z'
const ACTIONS = [['a1', 'Copy', 'copy'], ['a2', 'Like', THUMBS_UP], ['a3', 'Dislike', THUMBS_DOWN]] as const
const shown = (n: Node): Node => {
  delete n.style!.base!.hidden
  return n
}

const IDS = [1, 2]
const BUBBLES = [1, 2, 3]
const edges = (f: (k: string, n: number) => [string, unknown]) => IDS.flatMap((n) => ['header', 'footer'].map((k) => f(k, n)))
const showHide = [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }]
const choose = (writes: Record<string, Record<string, unknown>>, dflt: string) => ({ do: 'choose' as const, options: chooseOf(writes), default: dflt })

/** The message in a style: the style's bubbles and ghost icon buttons. */
export function messageKit(style: StyleName): BlockDef {
  const { VARIANTS, writesOf, content, bubbleOf } = bubbleKit(style)
  const { styleOf } = buttonKit(style)
  // the muted variant of a bubble node from shadcn.bubble (its default look is the default variant)
  const muted = (b: Node): Node => {
    const v = VARIANTS.muted
    const ct = b.children![0]
    const base = { ...ct.style!.base } as Decl
    delete base.bg
    delete base.color
    return { ...b, style: { ...b.style, base: { ...b.style!.base, ...v.bubble } }, children: [{ ...ct, style: { ...ct.style, base: { ...base, ...v.content.base } } }, ...b.children!.slice(1)] }
  }
  // shadcn's ghost button sets no text colour, so in the footer it takes the footer's `text-muted-foreground`; the block's ghost sets `foreground`, so only `base.color` differs from the block's style (the hover layer is the same).
  const ghostIcon = (): NonNullable<Node['style']> => {
    const style = styleOf('ghost', 'icon')
    style.base!.color = c('muted-foreground')
    return style
  }
  // A shape button's own label is empty (a label shows beside a shape); the shape carries shadcn's aria-label, which the `<id>Label` setting writes. The 16 px icon sits 10 px in from the 36 px button's edges.
  // A shape takes an explicit stroke, so unlike shadcn's currentColor icon it stays muted-foreground on hover (the button's hover colour does not reach it).
  // The 16 px icon is centred in the button: its width less 16, halved (a Nova button is 30 px inside its edge, a New York one 36), read from the style's ghost icon button.
  const inset = ((styleOf('ghost', 'icon').base!.width as { n: number }).n - 16) / 2
  const actionButtons = (): Node[] =>
    ACTIONS.map(([id, label, what]) => {
      const copy = what === 'copy'
      return {
        id,
        kind: 'button',
        name: label,
        slot: {},
        props: copy ? { label, link: { page: '/' }, icon: 'copy', iconOnly: true } : { label: '', link: { page: '/' } },
        style: ghostIcon(),
        ...(copy ? {} : { children: [{ id: `${id}s`, kind: 'shape', name: label, slot: {}, placement: { mode: 'behind', x: inset, y: inset }, props: { geometry: { type: 'path', d: what, view: [24, 24] }, fill: 'none', stroke: { color: c('muted-foreground'), width: 2 } as never, label }, style: { base: { width: px(16), height: px(16) } } }] }),
      } as Node
    })
  const message = (n: number, p: Part): Node => {
    const bubbles = (p.bubbles ?? [n]).map((b, i) => muted(bubbleOf(b, content(contentId(b), i === 0 ? (p.text ?? WORDS) : MORE))))
    const header = edge(`header${sfx(n)}`, 'Header', 'Olivia')
    const footer = edge(`footer${sfx(n)}`, 'Footer', 'Delivered')
    if (p.header) shown(header)
    if (p.footer) shown(footer)
    if (p.actions) shown(Object.assign(footer, { children: actionButtons() }))
    return {
      id: `message${sfx(n)}`,
      kind: 'row',
      name: 'Message',
      slot: {},
      style: { base: { minWidth: px(0), gap: 8, size: 14, lineHeight: 20 / 14 }, ...phoneRow },
      children: [
        avatarOf(n, p.avatar !== false),
        {
          id: `body${sfx(n)}`,
          kind: 'column',
          name: 'Content',
          slot: {},
          style: { base: { width: 'fill', minWidth: px(0), gap: 10 } },
          children: [header, bubbles.length > 1 ? { id: `bubblegroup${sfx(n)}`, kind: 'column', name: 'Bubble group', slot: {}, style: { base: { gap: 8, minWidth: px(0) } }, children: bubbles } : bubbles[0], footer],
        },
      ],
    }
  }
  const group = (messages: Node[]): Node => ({ id: 'root', kind: 'column', name: 'Message', slot: {}, style: { base: { gap: 8, minWidth: px(0) } }, children: messages })
  const variantWrites = (v: (typeof VARIANTS)[string]) => ({
    ...writesOf(v, BUBBLES, false),
    // a ghost bubble takes the edges' px-3 to px-0 (group-has-data-[variant=ghost]/message:px-0)
    ...Object.fromEntries(edges((k, n) => [`${k}${sfx(n)}.style.base.padding`, v === VARIANTS.ghost ? [0, 0, 0, 0] : [0, 12, 0, 12]])),
  })

  const block: BlockDef = {
    id: 'shadcn.message',
    version: 2,
    name: 'Message',
    category: 'content',
    guide:
      'A chat message: an avatar (shadcn.avatar, initials), a bubble (shadcn.bubble nodes), an optional header and footer. Looks: default, bubbles (two bubbles), header-footer, actions (footer of copy, thumbs-up and thumbs-down ghost icon buttons) and group (two messages). Settings: align, variant, avatar, initials, text, header, headerText, footer, footerText, and the label and link of each footer button. Safe in a surface: row, column, text, button, shape, shadcn.message.',
    looks: [
      { id: 'default', name: 'Default', tree: group([message(1, {})]) },
      { id: 'bubbles', name: 'Bubbles', tree: group([message(1, { bubbles: [1, 2] })]) },
      { id: 'header-footer', name: 'Header and footer', tree: group([message(1, { avatar: false, header: true, footer: true })]) },
      { id: 'actions', name: 'Actions', tree: group([message(1, { avatar: false, actions: true })]) },
      { id: 'group', name: 'Group', tree: group([message(1, {}), message(2, { text: 'The component and example JSON now live under the UI registry.' })]) },
    ],
    settings: [
      {
        key: 'align',
        label: 'Align',
        type: 'select',
        options: [{ label: 'Start', value: 'start' }, { label: 'End', value: 'end' }],
        // flex-row-reverse is the avatar after the content; self-end on the bubbles, header and footer
        actions: [
          choose(
            {
              start: {},
              end: Object.fromEntries([
                ...IDS.map((n) => [`avatarcol${sfx(n)}.style.base.order`, 1]),
                ...BUBBLES.map((b) => [`${bubbleId(b)}.style.base.place`, 'end']),
                ...edges((k, n) => [`${k}${sfx(n)}.style.base.place`, 'end']),
                ...IDS.map((n) => [`footer${sfx(n)}.style.base.justify`, 'end']),
              ]),
            },
            'start',
          ),
        ],
      },
      { key: 'variant', label: 'Bubble variant', type: 'select', options: labels(VARIANTS), actions: [choose(Object.fromEntries(Object.entries(VARIANTS).map(([k, v]) => [k, variantWrites(v)])), 'muted')] },
      { key: 'avatar', label: 'Avatar', type: 'select', options: showHide, actions: [{ do: 'show', nodes: IDS.map((n) => `avatarcol${sfx(n)}`) }] },
      { key: 'initials', label: 'Initials', type: 'text', actions: [{ do: 'set', path: IDS.map((n) => `initials${sfx(n)}.props.runs`) }] },
      { key: 'text', label: 'Text', type: 'text', actions: [{ do: 'set', path: 'content.props.runs' }] },
      { key: 'header', label: 'Header', type: 'select', options: showHide, actions: [{ do: 'show', nodes: IDS.map((n) => `header${sfx(n)}`) }] },
      { key: 'headerText', label: 'Header text', type: 'text', actions: [{ do: 'set', path: IDS.map((n) => `header${sfx(n)}text.props.runs`) }] },
      {
        key: 'footer',
        label: 'Footer',
        type: 'select',
        options: showHide,
        // the avatar is lifted 32 px when the message has a footer (group-has-data-[slot=message-footer]/message:-translate-y-8)
        actions: [{ do: 'show', nodes: IDS.map((n) => `footer${sfx(n)}`) }, choose({ show: Object.fromEntries(IDS.map((n) => [`avatarbox${sfx(n)}.style.base.move`, { x: px(0), y: px(-32) }])), '': {} }, '')],
      },
      { key: 'footerText', label: 'Footer text', type: 'text', actions: [{ do: 'set', path: IDS.map((n) => `footer${sfx(n)}text.props.runs`) }] },
      ...ACTIONS.flatMap(([id, label]) => [
        { key: `${id}Label`, label: `${label} label`, type: 'text' as const, actions: [{ do: 'set' as const, path: id === 'a1' ? 'a1.props.label' : `${id}s.props.label` }] },
        { key: `${id}Link`, label: `${label} link`, type: 'link' as const, actions: [{ do: 'set' as const, path: `${id}.props.link` }] },
      ]),
    ],
  }
  return block
}

export const messageBlock: BlockDef = messageKit('new-york')
