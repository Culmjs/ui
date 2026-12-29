import type { BlockDef, Node } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT, TRANSPARENT, RING_ELSEWHERE } from '../palette.ts'
import { attachmentValues } from '../styles/attachment.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { spinnerBlock } from './spinner.ts'
import { chooseOf, type Decl } from './style.ts'

// shadcn.attachment: shadcn v4 (new-york) attachment.tsx at c666d3cf. Attachment `group/attachment relative flex w-fit max-w-full min-w-0 shrink-0 flex-wrap rounded-xl border bg-card text-card-foreground focus-within:ring-1 focus-within:ring-ring/50
// has-[>a,>button]:hover:bg-muted/50 data-[state=error]:border-destructive/30 data-[state=idle]:border-dashed`; sizes default (`gap-2 text-sm px-2.5 py-2`), sm (`gap-2.5 text-xs px-2 py-1.5`), xs (`gap-1.5 rounded-lg text-xs px-1.5 py-1`);
// horizontal `min-w-40 items-center`, vertical `w-24 flex-col`, `w-30` with content. AttachmentMedia `relative flex aspect-square w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-foreground` (w-8 sm, w-7 xs
// with `rounded-md`, `w-full` vertical; the error state `bg-destructive/10 text-destructive`; its svg size-4, size-6 vertical, size-3.5 xs); the `image` variant `opacity-60`, 1 when done or idle. AttachmentContent `max-w-full min-w-0 flex-1
// leading-tight` (`px-1` vertical); title `block max-w-full min-w-0 truncate font-medium` (`shimmer` while uploading or processing); description `mt-0.5 block min-w-0 truncate text-xs text-muted-foreground` (`text-destructive/80` in error);
// actions `relative z-20 flex shrink-0 items-center` (vertical `absolute top-3 right-3 gap-1`); action shadcn's ghost icon-xs button; trigger `absolute inset-0 z-10 outline-none`; group `flex min-w-0 snap-x ... gap-3 overflow-x-auto py-1`.
// Settings do not write one path from two settings: the media is drawn twice, once for each orientation (the horizontal one in `hbox`, the vertical one in `vbox`, the orientation hides one), so `size` writes only the horizontal media's width.
// The state and the media variant (a look: `default` holds an icon, `image` a picture) are orthogonal too. The title shimmers (uploading, processing) and the uploading icon spins with core's CSS loops (`animate: 'shimmer'` on the title, `animate: 'spin'` on the spinner: beta10 Task 1.10), each written by the state setting on the base layer; no script.
export const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
// a fresh object each time: the gallery look writes the vertical orientation into its items' styles
export const phoneRow = () => ({ phone: { direction: 'row' as const } })
const tint = DESTRUCTIVE_TINT
const ring = (color: ReturnType<typeof c>, spread: number) => ({ x: 0, y: 0, blur: 0, spread, color })
const rest = { width: 1, color: c('border') }

type SizeName = 'default' | 'sm' | 'xs'
const SIZE_NAMES: readonly SizeName[] = ['default', 'sm', 'xs']
const sizesOf = (radius: Record<SizeName, number>) =>
  ({
    default: { gap: 8, size: 14, line: 20, pad: [8, 8, 8, 8], radius: radius.default, media: 40, mediaRadius: 10, icon: 16 },
    sm: { gap: 10, size: 12, line: 16, pad: [6, 6, 6, 6], radius: radius.sm, media: 32, mediaRadius: 10, icon: 16 },
    xs: { gap: 6, size: 12, line: 16, pad: [4, 4, 4, 4], radius: radius.xs, media: 28, mediaRadius: 8, icon: 14 },
  }) as const
const STATES = ['idle', 'uploading', 'processing', 'error', 'done'] as const
const ICONS: Record<(typeof STATES)[number], string> = { idle: 'clock', uploading: 'clock', processing: 'file', error: 'alert-circle', done: 'check' }

const text = (id: string, name: string, words: string, base: Decl): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base, dark: {} } })
const iconNode = (id: string, size: number): Node => ({ id, kind: 'icon', name: 'Icon', slot: {}, props: { name: 'check' }, style: { base: { size, width: px(size), minWidth: px(size) } } })
const spinnerNode = (id: string, size: number): Node => {
  // without the spinner block's `animate`: only the uploading state turns it (stateWrites)
  const tree = structuredClone(spinnerBlock.looks![0].tree) as Node
  return { ...tree, id, style: { base: { width: px(size), height: px(size), hidden: true } } } as Node
}
const picture = (id: string): Node => ({ id, kind: 'image', name: 'Image', slot: {}, props: { alt: '' }, style: { base: { width: 'fill', height: 'fill', fit: 'cover' } } })

// The media: a fixed square (aspect-square at w-10: a square of its own, so height is its width). The vertical one is `w-full aspect-square` of a 120 px card: the card's content width, a square of 102 px (106 at sm, 110 at xs): `aspect: 1` on a flex container
// is not counted in its parent's height (24 px, the icon), so the size is written.
const media = (kind: 'icon' | 'image', vertical: boolean): Node => ({
  id: `${vertical ? 'v' : ''}${kind === 'icon' ? 'media' : 'photo'}`,
  kind: kind === 'icon' ? 'row' : 'box',
  name: 'Media',
  slot: {},
  style: {
    base: { ...(vertical ? { width: px(102), height: px(102) } : { width: px(40), minWidth: px(40), height: px(40) }), radius: 10, bg: c('muted'), color: c('foreground'), overflow: 'clip', ...(kind === 'icon' ? { align: 'center', justify: 'center' } : {}) },
    ...(kind === 'icon' ? phoneRow() : {}),
    dark: {},
  },
  children: kind === 'icon' ? [iconNode(vertical ? 'vicon' : 'icon', vertical ? 24 : 16), spinnerNode(vertical ? 'vspinner' : 'spinner', vertical ? 24 : 16)] : [picture(vertical ? 'vimage' : 'image')],
})
const box = (id: string, vertical: boolean, kind: 'icon' | 'image'): Node => ({
  id,
  kind: vertical ? 'box' : 'row',
  name: vertical ? 'Vertical media' : 'Horizontal media',
  slot: {},
  style: { base: { ...(vertical ? { hidden: true } : {}), ...(vertical ? { minWidth: px(0) } : {}) }, ...(vertical ? {} : phoneRow()) },
  children: [media(kind, vertical)],
})

// `minWidth: 0` on a clamped text, here and in the other blocks: a `centreMaxWidth` site makes a text as wide as its longest word, so a long file name runs out of the card (centred-site.spec)
const content = (title: string, description: string): Node => ({
  id: 'content',
  kind: 'column',
  name: 'Content',
  slot: { grow: 1 },
  style: { base: { maxWidth: pct(100) } },
  children: [
    text('title', 'Title', title, { size: 14, lineHeight: 1.25, weight: 500, clampLines: 1, minWidth: px(0) }),
    text('description', 'Description', description, { size: 12, lineHeight: 16 / 12, color: c('muted-foreground'), margin: [2, 0, 0, 0], clampLines: 1, minWidth: px(0) }),
  ],
})

// A choose clears every path any option writes, so each option writes back what the other one clears.
export const orientationWrites = (o: 'horizontal' | 'vertical') =>
  o === 'horizontal'
    ? { '$root.style.phone.direction': 'row', '$root.style.base.width': 'fit', '$root.style.base.minWidth': px(160), '$root.style.base.align': 'center', 'vbox.style.base.hidden': true, 'actions.style.base.position': 'relative' }
    : {
        '$root.style.base.direction': 'column',
        '$root.style.phone.direction': 'column',
        '$root.style.base.width': px(120),
        '$root.style.base.minWidth': px(0),
        'hbox.style.base.hidden': true,
        'content.style.base.padding': [0, 4, 0, 4],
        'actions.style.base.position': 'absolute',
        'actions.style.base.inset': { top: px(12), right: px(12) },
        'actions.style.base.gap': 4,
      }

/** The pieces of the attachment in a style: its tree, the writes of its size setting, and the block. shadcn.attachment-group draws the same cards. */
export type AttachmentKit = {
  root: (kind: 'icon' | 'image', title: string, description: string) => Node
  sizeWrites: (k: SizeName) => Record<string, unknown>
  block: BlockDef
}
export function attachmentKit(style: StyleName): AttachmentKit {
  const v = attachmentValues[style]
  const { styleOf } = buttonKit(style)
  const SIZES = sizesOf(v.radius)
  // AttachmentAction is shadcn's ghost icon-xs button (R6): the same style as shadcn.button with variant ghost and size icon-xs.
  const action = (id: string, label: string, icon: string, hidden = false): Node => ({
    id,
    kind: 'button',
    name: label,
    slot: {},
    props: { label, link: { page: '/' }, icon, iconOnly: true },
    style: (() => {
      const s = styleOf('ghost', 'icon-xs')
      if (hidden) s.base!.hidden = true
      return s
    })(),
  })
  const actions = (): Node => ({
    id: 'actions',
    kind: 'row',
    name: 'Actions',
    slot: {},
    style: { base: { position: 'relative', z: 20, align: 'center' }, ...phoneRow() },
    children: [action('a1', 'Copy link', 'copy', true), action('a2', 'Remove', 'close')],
  })
  // AttachmentTrigger: a transparent link over the card's padding box (`absolute inset-0`, its label its accessible name: an `iconOnly` icon, drawn transparent, puts the label in a visually hidden span, so culm check reads no text at 1:1). The ring is the card's `focus-within:ring-1 ring-ring/50`, the root's `focusWithin` layer (core 1.18), so it rings when the trigger or an action has focus.
  // shadcn's trigger is `outline-none`, and so is this one (`RING_ELSEWHERE`).
  const trigger = (): Node => ({
    id: 'trigger',
    kind: 'button',
    name: 'Trigger',
    slot: {},
    props: { label: 'Open', link: { page: '/' }, icon: 'chevron-right', iconOnly: true },
    style: {
      base: { hidden: true, position: 'absolute', z: 10, inset: { top: px(0), right: px(0), bottom: px(0), left: px(0) }, radius: v.radius.default - 1, color: TRANSPARENT },
      // shortcut: a ring nothing shows, so core lets the outline go while an ancestor draws the real one (gap focus-mark-on-ancestor); drop it when core counts an ancestor's focusWithin ring
      focus: RING_ELSEWHERE,
    },
  })

  const root = (kind: 'icon' | 'image', title: string, description: string): Node => ({
    id: 'root',
    kind: 'row',
    name: 'Attachment',
    // `w-fit max-w-full` at the start: with no align of its own a `centreMaxWidth` site puts a max-width block in the middle (centred-site.spec)
    slot: { align: 'start' },
    style: {
      base: { position: 'relative', wrap: true, width: 'fit', maxWidth: pct(100), minWidth: px(160), gap: 8, align: 'center', size: 14, lineHeight: 20 / 14, color: c('card-foreground'), bg: c('card'), radius: v.radius.default, border: rest, padding: [8, 8, 8, 8], transition: { what: 'colour', ms: 150, ease: 'smooth' } },
      ...phoneRow(),
      dark: {},
      focusWithin: { shadow: [ring(c(v.ring), 1)] },
    },
    children: [box('hbox', false, kind), box('vbox', true, kind), content(title, description), actions(), trigger()],
  })

  // the block is the card in a column of its own: the card's `align: start` is a position that a box and a grid refuse on a block's root
  // the column holds the card's `min-w-40` too, or a row too narrow shrinks it under its card and the cards overlap
  const placed = (card: Node): Node => ({ id: 'root', kind: 'column', name: 'Attachment', slot: {}, style: { base: { gap: 0, align: 'start', minWidth: px(160) } }, children: [{ ...card, id: 'card', name: 'Card' }] })
  // the writes are said of the card as `$root` (shadcn.attachment-group writes them on its cards): here the card is `card`
  const onCard = (writes: Record<string, unknown>) => Object.fromEntries(Object.entries(writes).map(([path, value]) => [path.replace('$root.', 'card.'), value]))

  // ---- the settings' writes
  const stateWrites = (s: (typeof STATES)[number]) => {
    const err = s === 'error'
    const w: Record<string, unknown> = {
      '$root.style.base.border': s === 'idle' ? { ...rest, style: 'dashed' } : err ? { width: 1, color: tint[30].light } : rest,
      ...(err ? { '$root.style.dark.borderColor': tint[30].dark } : {}),
      'description.style.base.color': err ? tint[80].light : c('muted-foreground'),
      ...(err ? { 'description.style.dark.color': tint[80].dark } : {}),
    }
    for (const m of ['media', 'vmedia', 'photo', 'vphoto']) {
      w[`${m}.style.base.bg`] = err ? tint[10].light : c('muted')
      w[`${m}.style.base.color`] = err ? c('destructive') : c('foreground')
      if (err) w[`${m}.style.dark.bg`] = tint[10].dark
    }
    // the title shimmers while uploading and processing (shadcn's `shimmer` utility): core's CSS loop, a highlight sweeping the letters
    if (s === 'uploading' || s === 'processing') w['title.style.base.animate'] = 'shimmer'
    // the image variant: opacity-60, 1 when done or idle
    for (const m of ['photo', 'vphoto']) w[`${m}.style.base.opacity`] = s === 'done' || s === 'idle' ? 1 : 0.6
    for (const [i, sp] of [['icon', 'spinner'], ['vicon', 'vspinner']]) {
      w[`${i}.props.name`] = ICONS[s]
      w[s === 'uploading' ? `${i}.style.base.hidden` : `${sp}.style.base.hidden`] = true
      // animate-spin on the uploading icon: core's CSS loop, the spinner block's own
      if (s === 'uploading') w[`${sp}.style.base.animate`] = 'spin'
    }
    return w
  }

  // in shadcn the vertical media is `w-full` at the default size, but `group-data-[size=sm]:w-8` and `xs:w-7` come after it in the css, so at sm and xs it keeps its horizontal width
  const sizeWrites = (k: SizeName) => {
    const s = SIZES[k]
    const vertical = k === 'default' ? 120 - 2 - 2 * s.pad[0] : s.media
    return {
      '$root.style.base.gap': s.gap,
      '$root.style.base.size': s.size,
      '$root.style.base.lineHeight': s.line / s.size,
      '$root.style.base.padding': s.pad,
      '$root.style.base.radius': s.radius,
      // the trigger is the card's padding box: its radius is the card's less the 1 px border
      'trigger.style.base.radius': s.radius - 1,
      'title.style.base.size': s.size,
      'media.style.base.width': px(s.media),
      'media.style.base.minWidth': px(s.media),
      'media.style.base.height': px(s.media),
      'photo.style.base.width': px(s.media),
      'photo.style.base.minWidth': px(s.media),
      'photo.style.base.height': px(s.media),
      'media.style.base.radius': s.mediaRadius,
      'photo.style.base.radius': s.mediaRadius,
      'vmedia.style.base.width': px(vertical),
      'vmedia.style.base.height': px(vertical),
      'vphoto.style.base.width': px(vertical),
      'vphoto.style.base.height': px(vertical),
      'vmedia.style.base.radius': s.mediaRadius,
      'vphoto.style.base.radius': s.mediaRadius,
      // xs's `size-3.5` icon comes after the vertical orientation's `size-6` in shadcn's css, so it wins there too (the vertical spinner is `size-6!`, important, and stays 24)
      'vicon.style.base.size': k === 'xs' ? s.icon : 24,
      'vicon.style.base.width': px(k === 'xs' ? s.icon : 24),
      'vicon.style.base.minWidth': px(k === 'xs' ? s.icon : 24),
      'icon.style.base.size': s.icon,
      'icon.style.base.width': px(s.icon),
      'icon.style.base.minWidth': px(s.icon),
      // the spinner carries `size-4` itself, so the xs `size-3.5` icon rule does not reach it
      'spinner.style.base.width': px(16),
      'spinner.style.base.height': px(16),
    }
  }

  const showHide = [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }]
  const set = (key: string, label: string, path: string) => ({ key, label, type: 'text' as const, actions: [{ do: 'set' as const, path }] })

  const block: BlockDef = {
    id: 'shadcn.attachment',
    version: 7,
    name: 'Attachment',
    category: 'content',
    guide:
      'A file attachment card. Looks: default (icon) and image. Settings: state (idle, uploading, processing, error, done), size (default, sm, xs), orientation (horizontal, vertical), width (fit, fill; set after orientation), title, description, src, trigger, actions. The uploading spinner turns and the title shimmers (uploading, processing), in css with no script. Rows: shadcn.attachment-group. Safe in a surface: row, column, box, text, icon, image, shape, button and shadcn.attachment.',
    looks: [
      { id: 'default', name: 'Default', tree: placed(root('icon', 'sales-dashboard.pdf', 'PDF \u00b7 2.4 MB')) },
      { id: 'image', name: 'Image', tree: placed(root('image', 'workspace.jpg', 'JPEG \u00b7 1.2 MB')) },
    ],
    settings: [
      { key: 'state', label: 'State', type: 'select', options: STATES.map((v) => ({ label: v, value: v })), actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(STATES.map((st) => [st, onCard(stateWrites(st))]))), default: 'done' }] },
      { key: 'size', label: 'Size', type: 'select', options: SIZE_NAMES.map((value) => ({ label: value, value })), actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(SIZE_NAMES.map((k) => [k, onCard(sizeWrites(k))]))), default: 'default' }] },
      { key: 'orientation', label: 'Orientation', type: 'select', options: [{ label: 'Horizontal', value: 'horizontal' }, { label: 'Vertical', value: 'vertical' }], actions: [{ do: 'choose', options: chooseOf({ horizontal: { ...onCard(orientationWrites('horizontal')), '$root.style.base.minWidth': px(160) }, vertical: { ...onCard(orientationWrites('vertical')), '$root.style.base.minWidth': px(0) } }), default: 'horizontal' }] },
      { key: 'width', label: 'Width', type: 'select', options: [{ label: 'Fit', value: 'fit' }, { label: 'Fill', value: 'fill' }], actions: [{ do: 'choose', options: chooseOf({ fit: { 'card.style.base.width': 'fit' }, fill: { 'card.style.base.width': 'fill', '$root.style.base.width': 'fill' } }), default: 'fit' }] },
      set('title', 'Title', 'title.props.runs'),
      set('description', 'Description', 'description.props.runs'),
      { key: 'src', label: 'Image address', type: 'text', actions: [{ do: 'set', path: ['image.props.src', 'vimage.props.src'], unsetWhenEmpty: true }] },
      {
        key: 'trigger',
        label: 'Trigger',
        type: 'select',
        options: showHide,
        // has-[>a,>button]:hover:bg-muted/50: the card takes the hover fill when it holds a trigger
        actions: [{ do: 'show', nodes: ['trigger'] }, { do: 'choose', options: chooseOf({ show: { 'card.style.hover.bg': c('muted-50') }, '': {} }), default: '' }],
      },
      set('triggerLabel', 'Trigger label', 'trigger.props.label'),
      { key: 'triggerLink', label: 'Trigger link', type: 'link', actions: [{ do: 'set', path: 'trigger.props.link' }] },
      { key: 'descriptionShown', label: 'Description shown', type: 'select', options: showHide, actions: [{ do: 'show', nodes: ['description'] }] },
      { key: 'actions', label: 'Actions', type: 'select', options: showHide, actions: [{ do: 'show', nodes: ['actions'] }] },
      { key: 'copy', label: 'Copy action', type: 'select', options: showHide, actions: [{ do: 'show', nodes: ['a1'] }] },
      { key: 'remove', label: 'Remove action', type: 'select', options: showHide, actions: [{ do: 'show', nodes: ['a2'] }] },
      set('a1Label', 'Copy action label', 'a1.props.label'),
      { key: 'a1Link', label: 'Copy action link', type: 'link', actions: [{ do: 'set', path: 'a1.props.link' }] },
      set('a2Label', 'Remove action label', 'a2.props.label'),
      { key: 'a2Link', label: 'Remove action link', type: 'link', actions: [{ do: 'set', path: 'a2.props.link' }] },
    ],
  }

  return { root, sizeWrites, block }
}

/** shadcn.attachment in New York. */
const newYork = attachmentKit('new-york')
export const attachmentBlock: BlockDef = newYork.block
