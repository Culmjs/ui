import type { BlockDef, Node } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT, TRANSPARENT } from '../palette.ts'
import { styleOf } from './button.ts'
import { spinnerBlock } from './spinner.ts'
import { chooseOf, labels, type Decl } from './style.ts'

// shadcn.attachment: shadcn v4 (new-york) attachment.tsx at c666d3cf. Attachment `group/attachment relative flex w-fit max-w-full min-w-0 shrink-0 flex-wrap rounded-xl border bg-card text-card-foreground focus-within:ring-1 focus-within:ring-ring/50
// has-[>a,>button]:hover:bg-muted/50 data-[state=error]:border-destructive/30 data-[state=idle]:border-dashed`; sizes default (`gap-2 text-sm px-2.5 py-2`), sm (`gap-2.5 text-xs px-2 py-1.5`), xs (`gap-1.5 rounded-lg text-xs px-1.5 py-1`);
// horizontal `min-w-40 items-center`, vertical `w-24 flex-col`, `w-30` with content. AttachmentMedia `relative flex aspect-square w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-foreground` (w-8 sm, w-7 xs
// with `rounded-md`, `w-full` vertical; the error state `bg-destructive/10 text-destructive`; its svg size-4, size-6 vertical, size-3.5 xs); the `image` variant `opacity-60`, 1 when done or idle. AttachmentContent `max-w-full min-w-0 flex-1
// leading-tight` (`px-1` vertical); title `block max-w-full min-w-0 truncate font-medium` (`shimmer` while uploading or processing); description `mt-0.5 block min-w-0 truncate text-xs text-muted-foreground` (`text-destructive/80` in error);
// actions `relative z-20 flex shrink-0 items-center` (vertical `absolute top-3 right-3 gap-1`); action shadcn's ghost icon-xs button; trigger `absolute inset-0 z-10 outline-none`; group `flex min-w-0 snap-x ... gap-3 overflow-x-auto py-1`.
// Settings do not write one path from two settings: the media is drawn twice, once for each orientation (the horizontal one in `hbox`, the vertical one in `vbox`, the orientation hides one), so `size` writes only the horizontal media's width.
// The state and the media variant (a look: `default` holds an icon, `image` a picture) are orthogonal too. The shimmer on the title (uploading, processing) and the spinner's spin are animations core has not: the gate freezes shadcn's at t=0 (gap animate-spin in SOURCE.md).
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
// a fresh object each time: the gallery look writes the vertical orientation into its items' styles
const phoneRow = () => ({ phone: { direction: 'row' as const } })
const tint = DESTRUCTIVE_TINT
const ring = (color: ReturnType<typeof c>, spread: number) => ({ x: 0, y: 0, blur: 0, spread, color })
const rest = { width: 1, color: c('border') }

const SIZES = {
  default: { gap: 8, size: 14, line: 20, pad: [8, 8, 8, 8], radius: 14, media: 40, mediaRadius: 10, icon: 16 },
  sm: { gap: 10, size: 12, line: 16, pad: [6, 6, 6, 6], radius: 14, media: 32, mediaRadius: 10, icon: 16 },
  xs: { gap: 6, size: 12, line: 16, pad: [4, 4, 4, 4], radius: 10, media: 28, mediaRadius: 8, icon: 14 },
} as const
const STATES = ['idle', 'uploading', 'processing', 'error', 'done'] as const
const ICONS: Record<(typeof STATES)[number], string> = { idle: 'clock', uploading: 'clock', processing: 'file', error: 'alert-circle', done: 'check' }

const text = (id: string, name: string, words: string, base: Decl): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base, dark: {} } })
const iconNode = (id: string, size: number): Node => ({ id, kind: 'icon', name: 'Icon', slot: {}, props: { name: 'check' }, style: { base: { size, width: px(size), minWidth: px(size) } } })
const spinnerNode = (id: string, size: number): Node => {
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

const content = (title: string, description: string): Node => ({
  id: 'content',
  kind: 'column',
  name: 'Content',
  slot: { grow: 1 },
  style: { base: { maxWidth: pct(100), minWidth: px(0) } },
  children: [
    text('title', 'Title', title, { size: 14, lineHeight: 1.25, weight: 500, clampLines: 1 }),
    text('description', 'Description', description, { size: 12, lineHeight: 16 / 12, color: c('muted-foreground'), margin: [2, 0, 0, 0], clampLines: 1 }),
  ],
})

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
// AttachmentTrigger: a transparent link over the card's padding box (`absolute inset-0`, its label its accessible name). The ring is the attachment's `focus-within:ring-1 ring-ring/50`, 1 px outside its border box; the trigger is a child, so it draws the ring from
// its own edge: three shadow layers on its focus (the border redrawn over an opaque card colour, so a translucent border in dark is not drawn twice, and the 1 px ring beyond it). Its corners are the one inexact part (gap attachment-focus-ring).
const trigger = (): Node => ({
  id: 'trigger',
  kind: 'button',
  name: 'Trigger',
  slot: {},
  props: { label: 'Open', link: { page: '/' } },
  style: {
    base: { hidden: true, position: 'absolute', z: 10, inset: { top: px(0), right: px(0), bottom: px(0), left: px(0) }, radius: 13, color: TRANSPARENT },
    focus: { shadow: [ring(c('border'), 1), ring(c('card'), 1), ring(c('ring-50'), 2)] },
  },
})

const root = (kind: 'icon' | 'image', title: string, description: string): Node => ({
  id: 'root',
  kind: 'row',
  name: 'Attachment',
  slot: {},
  style: {
    base: { position: 'relative', wrap: true, width: 'fit', maxWidth: pct(100), minWidth: px(160), gap: 8, align: 'center', size: 14, lineHeight: 20 / 14, color: c('card-foreground'), bg: c('card'), radius: 14, border: rest, padding: [8, 8, 8, 8] },
    ...phoneRow(),
    dark: {},
  },
  children: [box('hbox', false, kind), box('vbox', true, kind), content(title, description), actions(), trigger()],
})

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
  // the title shimmers while uploading and processing: its text is a gradient clipped to the letters (still, at t=0 it is the plain colour, drawn through the same clip as the reference)
  if (s === 'uploading' || s === 'processing') w['title.style.base.textFill'] = { from: c('card-foreground'), to: c('card-foreground'), angle: 0 }
  // the image variant: opacity-60, 1 when done or idle
  for (const m of ['photo', 'vphoto']) w[`${m}.style.base.opacity`] = s === 'done' || s === 'idle' ? 1 : 0.6
  for (const [i, sp] of [['icon', 'spinner'], ['vicon', 'vspinner']]) {
    w[`${i}.props.name`] = ICONS[s]
    w[s === 'uploading' ? `${i}.style.base.hidden` : `${sp}.style.base.hidden`] = true
  }
  return w
}

// in shadcn the vertical media is `w-full` at the default size, but `group-data-[size=sm]:w-8` and `xs:w-7` come after it in the css, so at sm and xs it keeps its horizontal width
const sizeWrites = (k: keyof typeof SIZES) => {
  const s = SIZES[k]
  const vertical = k === 'default' ? 120 - 2 - 2 * s.pad[0] : s.media
  return {
    '$root.style.base.gap': s.gap,
    '$root.style.base.size': s.size,
    '$root.style.base.lineHeight': s.line / s.size,
    '$root.style.base.padding': s.pad,
    '$root.style.base.radius': s.radius,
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
    'spinner.style.base.width': px(s.icon),
    'spinner.style.base.height': px(s.icon),
  }
}

// A choose clears every path any option writes, so each option writes back what the other one clears.
const orientationWrites = (o: 'horizontal' | 'vertical') =>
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

// The looks that hold several attachments: each is the single look's tree with its ids numbered, and the gallery's the vertical orientation written the way the setting writes it.
const numbered = (n: Node, k: number): Node => ({ ...n, id: n.id === 'root' ? `att${k}` : `${n.id}${k}`, children: n.children?.map((x) => numbered(x, k)) })
const write = (n: Node, k: number, path: string, value: unknown): void => {
  const [id, ...keys] = path.split('.')
  const target = (x: Node): Node | undefined => (x.id === (id === '$root' ? `att${k}` : `${id}${k}`) ? x : x.children?.map(target).find(Boolean))
  let o = target(n) as unknown as Record<string, Record<string, unknown>> | undefined
  if (!o) return
  for (const key of keys.slice(0, -1)) o = (o[key] ??= {}) as Record<string, Record<string, unknown>>
  if (value === undefined) delete (o as Record<string, unknown>)[keys[keys.length - 1]]
  else (o as Record<string, unknown>)[keys[keys.length - 1]] = value
}
const item = (k: number, kind: 'icon' | 'image', title: string, description: string, vertical: boolean): Node => {
  const n = numbered(root(kind, title, description), k)
  if (vertical) {
    // the size's media writes and the orientation's: the settings' own, as a choose leaves them
    for (const [path, v] of Object.entries({ ...sizeWrites('default'), ...orientationWrites('vertical') })) if (!/^(\$root\.style\.base\.(size|lineHeight|gap|padding|radius)|title|media|photo|icon|spinner)\./.test(path)) write(n, k, path, v)
    for (const path of Object.keys(orientationWrites('horizontal'))) if (!(path in orientationWrites('vertical'))) write(n, k, path, undefined)
    write(n, k, 'actions.style.base.hidden', true)
  } else Object.assign(n.style!.base!, { width: px(256), minWidth: px(256) })
  return n
}
// AttachmentGroup: `flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto py-1`, its attachments `flex-none snap-start` (a fixed width: w-64).
const group = (items: Node[]): Node => ({ id: 'root', kind: 'row', name: 'Attachment group', slot: {}, style: { base: { minWidth: px(0), gap: 12, padding: [4, 0, 4, 0], overflow: 'scroll-x', snap: true }, ...phoneRow() }, children: items })

const showHide = [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }]
const set = (key: string, label: string, path: string) => ({ key, label, type: 'text' as const, actions: [{ do: 'set' as const, path }] })

export const attachmentBlock: BlockDef = {
  id: 'shadcn.attachment',
  version: 1,
  name: 'Attachment',
  category: 'content',
  guide:
    'A file attachment card. Looks: default (icon), image, group (three cards) and gallery (five pictures). Settings: state (idle, uploading, processing, error, done), size (default, sm, xs), orientation (horizontal, vertical; after size), width (fit, fill; last), title, description, src, trigger, actions. The title does not shimmer and the spinner does not turn. Safe in a surface: row, column, box, text, icon, image, shape, button and shadcn.attachment.',
  looks: [
    { id: 'default', name: 'Default', tree: root('icon', 'sales-dashboard.pdf', 'PDF \u00b7 2.4 MB') },
    { id: 'image', name: 'Image', tree: root('image', 'workspace.jpg', 'JPEG \u00b7 1.2 MB') },
    { id: 'group', name: 'Group', tree: group([item(1, 'icon', 'research-summary.pdf', 'PDF \u00b7 1.1 MB', false), item(2, 'image', 'workspace.jpg', 'JPEG \u00b7 1.2 MB', false), item(3, 'icon', 'notes.md', 'Markdown \u00b7 4 KB', false)]) },
    { id: 'gallery', name: 'Gallery', tree: group(['one', 'two', 'three', 'four', 'five'].map((t, i) => item(i + 1, 'image', `${t}.jpg`, 'JPEG \u00b7 1.2 MB', true))) },
  ],
  settings: [
    { key: 'state', label: 'State', type: 'select', options: STATES.map((v) => ({ label: v, value: v })), actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(STATES.map((st) => [st, stateWrites(st)]))), default: 'done' }] },
    { key: 'size', label: 'Size', type: 'select', options: labels(SIZES), actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(Object.keys(SIZES).map((k) => [k, sizeWrites(k as keyof typeof SIZES)]))), default: 'default' }] },
    { key: 'orientation', label: 'Orientation', type: 'select', options: [{ label: 'Horizontal', value: 'horizontal' }, { label: 'Vertical', value: 'vertical' }], actions: [{ do: 'choose', options: chooseOf({ horizontal: orientationWrites('horizontal'), vertical: orientationWrites('vertical') }), default: 'horizontal' }] },
    { key: 'width', label: 'Width', type: 'select', options: [{ label: 'Fit', value: 'fit' }, { label: 'Fill', value: 'fill' }], actions: [{ do: 'choose', options: chooseOf({ fit: { '$root.style.base.width': 'fit' }, fill: { '$root.style.base.width': 'fill' } }), default: 'fit' }] },
    set('title', 'Title', 'title.props.runs'),
    set('description', 'Description', 'description.props.runs'),
    { key: 'src', label: 'Image address', type: 'text', actions: [{ do: 'set', path: ['image.props.src', 'vimage.props.src', ...[1, 2, 3, 4, 5].flatMap((k) => [`image${k}.props.src`, `vimage${k}.props.src`])], unsetWhenEmpty: true }] },
    {
      key: 'trigger',
      label: 'Trigger',
      type: 'select',
      options: showHide,
      // has-[>a,>button]:hover:bg-muted/50: the card takes the hover fill when it holds a trigger
      actions: [{ do: 'show', nodes: ['trigger'] }, { do: 'choose', options: chooseOf({ show: { '$root.style.hover.bg': c('muted-50') }, '': {} }), default: '' }],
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
