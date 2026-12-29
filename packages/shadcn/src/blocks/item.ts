import type { BlockDef, Node } from '@culmjs/core'
import { TRANSPARENT, c, RING_ELSEWHERE } from '../palette.ts'
import { buttonKit } from './button.ts'
import { chooseOf, labels, paths } from './style.ts'
import type { Decl, Layers } from './style.ts'
import { itemValues } from '../styles/item.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn's Item (item.tsx): `group/item flex flex-wrap items-center rounded-md border border-transparent text-sm`; variants default (`bg-transparent`), outline (`border-border`), muted (`bg-muted/50`);
// sizes default (`gap-4 p-4`) and sm (`gap-2.5 px-4 py-3`). ItemMedia: `flex shrink-0 items-center justify-center gap-2`, 2 px down and self-start when the item has a description (always here);
// variants default, icon (`size-8 rounded-sm border bg-muted`, its icon 16 px) and image (`size-10 overflow-hidden rounded-sm`, `object-cover`). ItemContent `flex flex-1 flex-col gap-1`;
// ItemTitle `text-sm leading-snug font-medium`; ItemDescription `line-clamp-2 text-sm leading-normal text-balance text-muted-foreground`; ItemActions `flex items-center gap-2`.
// The link form (`asChild` on an `a`: hover `bg-accent/50`, focus-visible border and ring): core's containers take no link, so `linked` shows a transparent link over the whole item (inset -1 px: the item's border box)
// and gives the item the hover fill. New York's ring is drawn by the link over the item's own border, whose corners are antialiased twice: a few pixels over (gap item-link-focus). Nova and Rhea draw it with `focusWithin` on the item,
// written by the `link` option (limit: `:focus-within` also shows on a mouse press on the link, where shadcn's `focus-visible` does not).
const px = (n: number) => ({ n, unit: 'px' as const })
const phoneRow = { phone: { direction: 'row' as const } }
const down = { x: px(0), y: px(2) }

const text = (id: string, name: string, words: string, base: Decl): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }] }, style: { base } })

const icon = (size: number): Node => ({ id: 'icon', kind: 'icon', name: 'Icon', slot: {}, props: { name: 'mail' }, style: { base: { size } } })

// The numbers come from the style's table (styles/item.ts); the tree is the same in every style.

const mediaOf = (base: Decl, kind: 'row' | 'box', children: Node[]): Node => ({
  id: 'media',
  kind,
  name: 'Media',
  slot: { align: 'start' },
  style: { base: { move: down, ...base }, ...(kind === 'row' ? phoneRow : {}) },
  children,
})


// ItemHeader and ItemFooter: `flex basis-full items-center justify-between gap-2`, a full line of the wrapping item; hidden until shown.
const band = (id: 'header' | 'footer', name: string, left: string, right: string): Node => ({
  id,
  kind: 'row',
  name,
  slot: { basis: { n: 100, unit: '%' } },
  style: { base: { hidden: true, gap: 8, align: 'center', justify: 'between' }, ...phoneRow },
  children: [text(`${id}start`, `${name} start`, left, {}), text(`${id}end`, `${name} end`, right, {})],
})

// The link of the link form, hidden until `linked` is on. Its label is its accessible name: an `iconOnly` icon (drawn transparent, like the link) puts the label in a visually hidden span, so culm check reads no text at 1:1 (core compile/elementsText.ts:339-345).
// `ring`: the cover draws the ring itself (new-york); else the item does (`focusWithin`)
const cover = (radius: number, ring: boolean): Node => ({
  id: 'cover',
  kind: 'button',
  name: 'Link',
  slot: {},
  props: { label: 'Open', link: { page: '/' }, icon: 'chevron-right', iconOnly: true },
  style: {
    base: { hidden: true, position: 'absolute', inset: { top: px(-1), right: px(-1), bottom: px(-1), left: px(-1) }, radius, border: { width: 1, color: TRANSPARENT }, color: TRANSPARENT },
    // shortcut: a ring nothing shows, so core lets the outline go while an ancestor draws the real one (gap focus-mark-on-ancestor); drop it when core counts an ancestor's focusWithin ring
    focus: ring ? { borderColor: c('ring'), outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }] } : RING_ELSEWHERE,
  },
})


/** A style's item: the trees of its media, its root and its block. */
export type ItemKit = {
  media: { default: () => Node; icon: () => Node; image: () => Node }
  item: (m: Node) => Node
  variants: Record<string, Layers>
  sizes: Record<string, Layers>
  sizeNodes: Record<string, Record<string, unknown>>
  block: BlockDef
}
export function itemKit(style: StyleName): ItemKit {
  const v = itemValues[style]
  const { buttonStyle } = buttonKit(style)
  const media = {
    default: () => mediaOf({ gap: 8, justify: 'center', align: 'center' }, 'row', [icon(20)]),
    // new-york draws the icon in a bordered, muted 32 px square; nova and rhea draw the bare svg
    icon: () =>
      mediaOf(
        v.iconBox ? { width: px(32), minWidth: px(32), height: px(32), radius: 6, border: { width: 1, color: c('border') }, bg: c('muted'), justify: 'center', align: 'center' } : { gap: 8, justify: 'center', align: 'center' },
        'row',
        [icon(16)],
      ),
    // nova and rhea: the size is on the picture (the box hugs it), so the size option can write it where only this look has a node
    image: () =>
      mediaOf(v.imageSized ? { radius: v.imageRadius, overflow: 'clip' } : { width: px(40), minWidth: px(40), height: px(40), radius: v.imageRadius, overflow: 'clip' }, 'box', [
        { id: 'image', kind: 'image', name: 'Image', slot: {}, props: { alt: '' }, style: { base: v.imageSized ? { width: px(40), height: px(40), fit: 'cover' } : { width: 'fill', height: 'fill', fit: 'cover' } } },
      ]),
  }

  const content = (): Node => ({
    id: 'content',
    kind: 'column',
    name: 'Content',
    slot: { grow: 1 },
    style: { base: { gap: 4 } },
    children: [
      // Nova's and Rhea's ItemTitle says `line-clamp-1 flex`: `flex` sets the display, so nothing is clamped and a long title wraps (exact-item's long title)
      text('title', 'Title', 'Project update', { size: 14, lineHeight: 1.375, weight: 500 }),
      text('description', 'Description', 'A short note about the project, long enough to take a second line on a narrow screen.', { size: 14, lineHeight: v.description.lineHeight, color: c('muted-foreground'), clampLines: 2, minWidth: { n: 0, unit: 'px' }, ...(v.description.balance ? { balance: true } : {}) }),
    ],
  })

  // ItemActions: the button is shadcn.button's default (R6). The link defaults to the home page: a button with no link compiles to an <a> with no href on a site.
  const actions = (): Node => ({
    id: 'actions',
    kind: 'row',
    name: 'Actions',
    slot: {},
    style: { base: { gap: 8, align: 'center' }, ...phoneRow },
    children: [{ id: 'action', kind: 'button', name: 'Action', slot: {}, props: { label: 'Open', link: { page: '/' } }, style: structuredClone(buttonStyle) }],
  })


  const item = (m: Node): Node => ({
    id: 'root',
    kind: 'row',
    name: 'Item',
    slot: {},
    // `transition-colors duration-100`: the item's own 100 ms, not Tailwind's 150 (item.tsx)
    style: { base: { position: 'relative', wrap: true, align: 'center', gap: v.sizes.default.gap, padding: v.sizes.default.padding, radius: v.radius, border: { width: 1, color: TRANSPARENT }, size: 14, lineHeight: 20 / 14, transition: { what: 'colour', ms: 100, ease: 'smooth' } }, ...phoneRow },
    children: [band('header', 'Header', 'Header', 'Status'), m, content(), actions(), band('footer', 'Footer', 'Footer', 'Updated today'), cover(v.radius, v.linkFocus === 'cover')],
  })

  const variants: Record<string, Layers> = {
    default: { base: { border: { width: 1, color: TRANSPARENT } } },
    outline: { base: { border: { width: 1, color: c('border') } } },
    muted: { base: { border: { width: 1, color: TRANSPARENT }, bg: c('muted-50') } },
  }
  // shortcut: nova's sm is default's gap and padding exactly (the picture is the only difference, written on the image node), so a choose on a look with no picture could not tell them apart on read-back: sm also writes a margin of 0, which draws nothing.
  const same = JSON.stringify([v.sizes.sm.gap, v.sizes.sm.padding]) === JSON.stringify([v.sizes.default.gap, v.sizes.default.padding])
  const sizes: Record<string, Layers> = Object.fromEntries(
    Object.entries(v.sizes).map(([k, z]) => [k, { base: { gap: z.gap, padding: z.padding, ...(k === 'sm' && same ? { margin: 0 } : {}) } }]),
  )
  // What a size writes beyond the item's own gap and padding (nova and rhea): the content's gap, the description's type, the picture. Keys are `<node>.style.base.<decl>`; the group prefixes its members' ids.
  const sizeNodes: Record<string, Record<string, unknown>> = v.imageSized
    ? Object.fromEntries(
        Object.entries(v.sizes).map(([k, z]) => [
          k,
          {
            'content.style.base.gap': z.contentGap,
            'description.style.base.size': z.descSize,
            'description.style.base.lineHeight': z.descLine,
            'image.style.base.width': px(z.image),
            'image.style.base.height': px(z.image),
            ...(v.imageRadiusXs ? { 'media.style.base.radius': k === 'xs' ? v.imageRadiusXs : v.imageRadius } : {}),
          },
        ]),
      )
    : {}
  const sizeOptions = chooseOf(Object.fromEntries(Object.entries(sizes).map(([k, l]) => [k, { ...paths(l), ...sizeNodes[k] }])))

  const block: BlockDef = {
    id: 'shadcn.item',
    version: 3,
    name: 'Item',
    category: 'content',
    guide:
      `A row with a media, title, description and action. Looks: default (bare icon), icon (${v.iconBox ? 'icon in a square' : 'a bare icon'}), image (src, alt). Settings: variant, size (${Object.keys(v.sizes).join(', ')}), title, description, icon, actionLabel, actionLink, showAction, linked (whole item links to linkTo, named linkLabel), showHeader and showFooter (headerStart, headerEnd, footerStart, footerEnd), descriptionShown (hide). Safe in a surface: needs the row, column, icon, text, button kinds (box, image for image) and shadcn.item.`,
    looks: [
      { id: 'default', name: 'Default media', tree: item(media.default()) },
      { id: 'icon', name: 'Icon media', tree: item(media.icon()) },
      { id: 'image', name: 'Image media', tree: item(media.image()) },
    ],
    settings: [
      { key: 'variant', label: 'Variant', type: 'select', options: labels(variants), actions: [{ do: 'choose', options: chooseOf(Object.fromEntries(Object.entries(variants).map(([k, l]) => [k, paths(l)]))), default: 'default' }] },
      { key: 'size', label: 'Size', type: 'select', options: labels(sizes), actions: [{ do: 'choose', options: sizeOptions, default: 'default' }] },
      { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
      { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
      { key: 'icon', label: 'Icon', type: 'text', actions: [{ do: 'set', path: 'icon.props.name' }] },
      { key: 'src', label: 'Image address', type: 'text', actions: [{ do: 'set', path: 'image.props.src', unsetWhenEmpty: true }] },
      { key: 'alt', label: 'Image description', type: 'text', actions: [{ do: 'set', path: 'image.props.alt' }] },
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
        actions: [{ do: 'show', nodes: ['actions'] }],
      },
      // ItemHeader and ItemFooter: a full line above and below (hidden until shown).
      { key: 'showHeader', label: 'Header', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'show', nodes: ['header'] }] },
      { key: 'showFooter', label: 'Footer', type: 'select', options: [{ label: 'Hide', value: '' }, { label: 'Show', value: 'show' }], actions: [{ do: 'show', nodes: ['footer'] }] },
      { key: 'headerStart', label: 'Header start', type: 'text', actions: [{ do: 'set', path: 'headerstart.props.runs' }] },
      { key: 'headerEnd', label: 'Header end', type: 'text', actions: [{ do: 'set', path: 'headerend.props.runs' }] },
      { key: 'footerStart', label: 'Footer start', type: 'text', actions: [{ do: 'set', path: 'footerstart.props.runs' }] },
      { key: 'footerEnd', label: 'Footer end', type: 'text', actions: [{ do: 'set', path: 'footerend.props.runs' }] },
      // shadcn moves the media 2 px down and to the start only when the item has a description (`group-has-[[data-slot=item-description]]/item`): without one, both go.
      {
        key: 'descriptionShown',
        label: 'Description',
        type: 'select',
        options: [{ label: 'Show', value: 'show' }, { label: 'Hide', value: 'hide' }],
        actions: [{ do: 'choose', options: chooseOf({ show: { 'media.style.base.move': down, 'media.slot.align': 'start' }, hide: { 'description.style.base.hidden': true } }), default: 'show' }],
      },
      // focusWithin is written property by property: core never takes a whole layer for a setting's write (safeDropPath), and the item would no longer be as inserted.
      // The link form: the cover is shown, the action is hidden (it would sit under the cover, still reachable by Tab) and the item takes the hover fill (`[a]:hover:bg-accent/50`). A choose clears what every option writes first, so none hides the cover and takes the fill off.
      {
        key: 'linked',
        label: 'Link form',
        type: 'select',
        options: [
          { label: 'None', value: 'none' },
          { label: 'Link', value: 'link' },
        ],
        actions: [{ do: 'choose', options: chooseOf({ none: { 'cover.style.base.hidden': true }, link: { '$root.style.hover.bg': c(v.linkHover), 'actions.style.base.hidden': true, ...(v.linkFocus === 'within' ? { '$root.style.focusWithin.borderColor': c('ring'), '$root.style.focusWithin.shadow': [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }] } : {}) } }), default: 'none' }],
      },
      { key: 'linkTo', label: 'Link', type: 'link', actions: [{ do: 'set', path: 'cover.props.link' }] },
      { key: 'linkLabel', label: 'Link name', type: 'text', actions: [{ do: 'set', path: 'cover.props.label' }] },
    ],
  }
  return { media, item, variants, sizes, sizeNodes, block }
}

const newYork = itemKit('new-york')
export const media = newYork.media
export const item = newYork.item
export const variants: Record<string, Layers> = newYork.variants
export const sizes: Record<string, Layers> = newYork.sizes
export const itemBlock: BlockDef = newYork.block
