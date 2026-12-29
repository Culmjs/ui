import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { buttonKit } from './button.ts'
import type { Decl } from './style.ts'
import { emptyValues, type EmptyValues } from '../styles/empty.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn's Empty (empty.tsx): `flex min-w-0 flex-1 flex-col items-center justify-center gap-6 rounded-lg border-dashed p-6 text-center text-balance md:p-12`, a header
// (`max-w-sm gap-2`), a media (`mb-2`; the icon variant `size-10 rounded-lg bg-muted text-foreground`, its svg 24 px), a title (`text-lg font-medium tracking-tight`),
// a description (`text-sm/relaxed text-muted-foreground`) and a content (`w-full max-w-sm gap-4 text-sm text-balance`) holding the action.
// min-w-0 is every node's default in core. `border-dashed` sets a style and no width, so nothing is drawn. `p-12` is from 768 px: core's layers are tablet (to 1024 px) and phone (to 600 px), so the base is 48 px and the phone 24 px; 601 to 767 px differs (gap empty-md-breakpoint).
// The numbers come from the style's table (styles/empty.ts); the tree is the same in every style.
const px = (n: number) => ({ n, unit: 'px' as const })
const phoneRow = { phone: { direction: 'row' as const } }

const text = (id: string, name: string, words: string, base: Decl): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base } })

const icon = (size: number): Node => ({ id: 'icon', kind: 'icon', name: 'Icon', slot: {}, props: { name: 'mail' }, style: { base: { size } } })

export function emptyKit(style: StyleName): BlockDef {
  const v: EmptyValues = emptyValues[style]
  const { buttonStyle } = buttonKit(style)

  const media = (variant: 'default' | 'icon'): Node => ({
    id: 'media',
    kind: 'row',
    name: 'Media',
    slot: {},
    style: { base: { margin: [0, 0, 8, 0], justify: 'center', align: 'center', ...(variant === 'icon' && { width: px(v.icon.box), minWidth: px(v.icon.box), height: px(v.icon.box), radius: v.icon.radius, bg: c('muted'), color: c('foreground') }) }, ...phoneRow },
    children: [icon(variant === 'icon' ? v.icon.svg : 24)],
  })

  const header = (variant: 'default' | 'icon'): Node => ({
    id: 'header',
    kind: 'column',
    name: 'Header',
    slot: {},
    style: { base: { maxWidth: px(384), gap: 8, align: 'center', textAlign: 'center' } },
    children: [
      media(variant),
      text('title', 'Title', 'No messages', { size: v.title.size, lineHeight: v.title.line / v.title.size, weight: 500, letterSpacing: -0.025 }),
      text('description', 'Description', 'You have no new messages. Check back later, or send one to get the conversation started.', { size: 14, lineHeight: 1.625, color: c('muted-foreground'), balance: true }),
    ],
  })

  // The action is shadcn.button's default (R6). The link defaults to the home page: a button with no link compiles to an <a> with no href on a site.
  const content = (): Node => ({
    id: 'content',
    kind: 'column',
    name: 'Content',
    slot: {},
    style: { base: { width: 'fill', maxWidth: px(384), gap: v.contentGap, align: 'center', size: 14, lineHeight: 20 / 14, balance: true } },
    children: [{ id: 'action', kind: 'button', name: 'Action', slot: {}, props: { label: 'Send message', link: { page: '/' } }, style: structuredClone(buttonStyle) }],
  })

  const empty = (variant: 'default' | 'icon'): Node => ({
    id: 'root',
    kind: 'column',
    name: 'Empty',
    // `flex-1` as sizes, not as a place in a flex parent: a box and a grid refuse a root that grows
    slot: {},
    style: { base: { width: 'fill', height: 'fill', padding: v.pad, gap: v.gap, radius: v.radius, align: 'center', justify: 'center', textAlign: 'center', balance: true }, phone: { padding: v.phonePad } },
    children: [header(variant), content()],
  })

  return {
    id: 'shadcn.empty',
    version: 3,
    name: 'Empty state',
    category: 'content',
    // the icon square's size is the style's
    guide: `A centred empty state: an icon, a title, a description and an action. Looks: default (the bare icon) and icon (the icon in a muted ${v.icon.box} px square). Settings: title, description, icon (a name), actionLabel, actionLink, showAction (hides the action). Safe in a surface: the profile needs the column, row, icon, text and button kinds and shadcn.empty in blocks. For a surface action, first clear its link with setProps {link: null} (else surface.buttonAction).`,
    looks: [
      { id: 'default', name: 'Default', tree: empty('default') },
      { id: 'icon', name: 'Icon', tree: empty('icon') },
    ],
    settings: [
      { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
      { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
      { key: 'icon', label: 'Icon', type: 'text', actions: [{ do: 'set', path: 'icon.props.name' }] },
      { key: 'actionLabel', label: 'Action label', type: 'text', actions: [{ do: 'set', path: 'action.props.label' }] },
      { key: 'actionLink', label: 'Action link', type: 'link', actions: [{ do: 'set', path: 'action.props.link' }] },
      {
        key: 'showAction',
        label: 'Action',
        type: 'select',
        options: [
          { label: 'Show', value: 'show' },
          { label: 'Hide', value: '' },
        ],
        actions: [{ do: 'show', nodes: ['content'] }],
      },
    ],
  }
}

export const emptyBlock: BlockDef = emptyKit('new-york')
