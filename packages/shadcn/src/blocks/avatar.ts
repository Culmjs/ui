import type { BlockDef, Node, Size } from '@culmjs/core'
import { c } from '../palette.ts'
import { avatarValues, type AvatarValues } from '../styles/avatar.ts'
import type { StyleName } from '../styles/index.ts'
import { chooseOf, labels, type Decl } from './style.ts'

// shadcn.avatar: shadcn v4 (new-york) avatar.tsx at c666d3cf. Avatar is "relative flex size-8 shrink-0 overflow-hidden rounded-full" (size-10 at lg, size-6 at sm); AvatarImage "aspect-square size-full"; AvatarFallback "flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground" (text-xs at sm); AvatarBadge "absolute right-0 bottom-0 z-10 rounded-full bg-primary ring-2 ring-background", size-2.5 (size-2 at sm, size-3 at lg); AvatarGroup "flex -space-x-2" with ring-2 ring-background on each avatar; AvatarGroupCount the fallback's look with its own ring-2.
// Radix Avatar swaps the image for the fallback when the image fails to load. A block draws one or the other: `image` holds the picture (and, until it has an address, the initials on a plate), `fallback` the initials, with no load detection (the inventory row). The AvatarBadge's and the count's `[&>svg]` rules (an icon in the badge or the count) are not built: the row lists a badge and a group, not their icons.
// The size is fixed, never `height` on a wrapper of content: an avatar is a square of its own. min-width keeps it from shrinking in a narrow row (shrink-0).
// The fallback is its own node inside the avatar, with the fill: initials drawn straight on the clipped, rounded fill of the avatar are 17 to 102 px over (antialiasing), inside a child of it they are 0.
const px = (n: number): Size => ({ n, unit: 'px' })
const SIZES = { default: { box: 32, badge: 10, size: 14, line: 20 }, sm: { box: 24, badge: 8, size: 12, line: 16 }, lg: { box: 40, badge: 12, size: 14, line: 20 } } as const
const dim = (n: number): Decl => ({ width: px(n), minWidth: px(n), height: px(n) })
const phoneRow = { phone: { direction: 'row' as const } }
// ring-2 ring-background: a 2 px shadow
const ring = { shadow: [{ x: 0, y: 0, blur: 0, spread: 2, color: c('background') }] }

const text = (id: string, words: string, size: number, line: number): Node => ({
  id,
  kind: 'text',
  name: 'Initials',
  slot: {},
  props: { level: 'span', runs: [{ text: words }] },
  style: { base: { size, lineHeight: line / size, color: c('muted-foreground') } },
})

// A hidden badge, shown by the `badge` setting.
const badge = (): Node => ({
  id: 'badge',
  kind: 'box',
  name: 'Badge',
  slot: {},
  style: { base: { hidden: true, position: 'absolute', inset: { right: px(0), bottom: px(0) }, z: 10, ...dim(10), radius: 999, bg: c('primary'), ...ring } },
})

const avatar = (id: string, name: string, kind: 'box' | 'row', children: Node[], extra: Decl = {}): Node => ({
  id,
  kind,
  name,
  slot: {},
  style: { base: { position: 'relative', ...dim(32), radius: 999, overflow: 'clip', ...extra }, ...(kind === 'row' ? phoneRow : {}) },
  children,
})
// AvatarFallback: flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground
const fallback = (id: string, textId: string, words: string): Node => ({
  id,
  kind: 'row',
  name: 'Fallback',
  slot: {},
  style: { base: { width: 'fill', height: 'fill', radius: 999, bg: c('muted'), justify: 'center', align: 'center' }, ...phoneRow },
  children: [text(textId, words, 14, 20)],
})
// No `src`: core draws a photo plate for an image without one, or a bare span holding `props.fallback` that an image's style cannot centre or colour (kinds.ts:491-509 gives it BOX, PAINT, FX and fit only; compile/elementsText.ts:187-199). So the image look holds the initials in their own `plate` (the fallback look's node) and the picture, and the `src` setting shows exactly one: the picture when it has an address, the plate when it has none. An empty address is never an empty plate.
const picture = (cover: boolean, round: boolean): Node => ({ id: 'image', kind: 'image', name: 'Image', slot: {}, props: { alt: '' }, style: { base: { hidden: true, width: 'fill', height: 'fill', ...(round ? { radius: 999 } : {}), ...(cover ? { fit: 'cover' as const } : {}) } } })
// Nova and Rhea (Base's Avatar): `after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken dark:after:mix-blend-lighten`, a 1 px ring in the border colour over the picture or the fill, blended (darken; lighten in dark).
// A node of its own, drawn last, over the avatar's box (absolute, inset 0, so it follows the size setting). New York has none (STYLE_ONLY in styles.spec.ts).
const edge = (id: string): Node => ({
  id,
  kind: 'box',
  name: 'Edge',
  slot: {},
  style: { base: { position: 'absolute', inset: { top: px(0), left: px(0) }, width: 'fill', height: 'fill', radius: 999, border: { width: 1, color: c('border') }, blend: 'darken' }, dark: { blend: 'lighten' } },
})

// Deliberate departure from shadcn (the owner's ruling): shadcn's Avatar is `overflow-hidden rounded-full` and the AvatarBadge is its child, so the circle clips the badge and its ring to a crescent (reference/SOURCE.md, "avatar badge"). Here the avatar is an unclipped relative wrapper of the fixed size holding the clipped circle (the picture or the fallback) and the badge, which sits whole at the corner.
const wrapper = (kind: 'box' | 'row', children: Node[]): Node => ({
  id: 'root',
  kind,
  name: 'Avatar',
  slot: {},
  style: { base: { position: 'relative', ...dim(32) }, ...(kind === 'row' ? phoneRow : {}) },
  children,
})
// Base's Avatar (nova, rhea) has no overflow-hidden: the picture and the fill are each `rounded-full` themselves. A clip over a rounded fill antialiases the edge twice (dark fallbacks 47 to 102 px over), so a ringed avatar's circle does not clip and its picture takes the radius.
const circle = (kind: 'box' | 'row', children: Node[], clip: boolean): Node => ({
  id: 'circle',
  kind,
  name: 'Circle',
  slot: {},
  style: { base: { width: 'fill', height: 'fill', radius: 999, ...(clip ? { overflow: 'clip' as const } : {}) }, ...(kind === 'row' ? phoneRow : {}) },
  children,
})

// AvatarGroup: -space-x-2 (each avatar overlaps the next by 8 px), ring-2 ring-background on each avatar; the count is `relative flex size-8 ... bg-muted text-sm text-muted-foreground ring-2 ring-background`, with its words straight on the fill (no overflow clip on it).
const group = (ringed: boolean): Node => {
  const overlap: Decl = { margin: [0, -8, 0, 0], ...ring }
  const member = (n: number, words: string) => {
    const m = avatar(`a${n}`, 'Avatar', 'row', [fallback(`f${n}`, `a${n}t`, words), ...(ringed ? [edge(`r${n}`)] : [])], overlap)
    if (ringed) delete m.style!.base!.overflow // see circle: the fill is rounded itself
    return m
  }
  return {
    id: 'root',
    kind: 'row',
    name: 'Avatar group',
    slot: {},
    style: { base: {}, ...phoneRow },
    children: [
      member(1, 'CN'),
      member(2, 'LR'),
      member(3, 'ER'),
      {
        id: 'count',
        kind: 'row',
        name: 'Count',
        slot: {},
        style: { base: { position: 'relative', ...dim(32), radius: 999, bg: c('muted'), justify: 'center', align: 'center', ...ring }, ...phoneRow },
        children: [{ ...text('countt', '+3', 14, 20), name: 'Count text' }],
      },
    ],
  }
}

const sizeWrites = (nodes: string[], texts: string[], badgeToo: boolean) =>
  Object.fromEntries(
    Object.entries(SIZES).map(([k, s]) => [
      k,
      {
        ...Object.fromEntries(nodes.flatMap((n) => Object.entries(dim(s.box)).map(([p, v]) => [`${n}.style.base.${p}`, v]))),
        ...Object.fromEntries(texts.flatMap((n) => [[`${n}.style.base.size`, s.size], [`${n}.style.base.lineHeight`, s.line / s.size]])),
        ...(badgeToo ? Object.fromEntries(Object.entries(dim(s.badge)).map(([p, v]) => [`badge.style.base.${p}`, v])) : {}),
      },
    ]),
  )

const sizeSetting = (writes: ReturnType<typeof sizeWrites>) => ({
  key: 'size',
  label: 'Size',
  type: 'select' as const,
  options: labels(SIZES),
  actions: [{ do: 'choose' as const, options: chooseOf(writes), default: 'default' }],
})

const avatarOf = (v: AvatarValues): BlockDef => ({
  id: 'shadcn.avatar',
  version: 2,
  name: 'Avatar',
  category: 'content',
  guide:
    'A round avatar, its badge whole (shadcn clips it). Looks: image (a picture; src, alt; with no src its initials) and fallback (initials; setting initials). Settings: size (default 32 px, sm 24, lg 40), badge (a small dot at the bottom right). It does not swap the picture for the initials on a load error: choose one. Safe in a surface: the profile needs the box, image, row and text kinds for image, the box, row and text kinds for fallback, and shadcn.avatar in blocks.',
  looks: [
    { id: 'image', name: 'Image', tree: wrapper('box', [circle('box', [picture(v.cover, v.ring), { ...fallback('plate', 'plateinitials', 'CN') }], !v.ring), badge(), ...(v.ring ? [edge('ring')] : [])]) },
    { id: 'fallback', name: 'Fallback', tree: wrapper('row', [circle('row', [fallback('fb', 'initials', 'CN')], !v.ring), badge(), ...(v.ring ? [edge('ring')] : [])]) },
  ],
  settings: [
    sizeSetting(sizeWrites(['$root'], ['initials', 'plateinitials'], true)),
    {
      key: 'badge',
      label: 'Badge',
      type: 'select',
      options: [
        { label: 'Show', value: 'show' },
        { label: 'Hide', value: '' },
      ],
      actions: [{ do: 'show', nodes: ['badge'] }],
    },
    { key: 'initials', label: 'Initials', type: 'text', actions: [{ do: 'set', path: ['initials.props.runs', 'plateinitials.props.runs'] }] },
    { key: 'src', label: 'Image address', type: 'text', actions: [{ do: 'set', path: 'image.props.src', unsetWhenEmpty: true }, { do: 'show', nodes: ['image'] }, { do: 'show', nodes: ['plate'], emptyIs: 'shown' }] },
    { key: 'alt', label: 'Image description', type: 'text', actions: [{ do: 'set', path: 'image.props.alt' }] },
  ],
})

const groupOf = (v: AvatarValues): BlockDef => ({
  id: 'shadcn.avatar-group',
  version: 1,
  name: 'Avatar group',
  category: 'content',
  guide:
    'Three overlapping avatars (initials, a ring in the page colour) and a +3 count, as shadcn\'s AvatarGroup and AvatarGroupCount. Setting size (default 32 px, sm 24, lg 40) sizes all four. Edit the initials and the count on their text nodes. Safe in a surface: the profile needs the row and text kinds and shadcn.avatar-group in blocks.',
  looks: [{ id: 'default', name: 'Default', tree: group(v.ring) }],
  settings: [sizeSetting(sizeWrites(['a1', 'a2', 'a3', 'count'], ['a1t', 'a2t', 'a3t'], false))],
})

/** shadcn.avatar and shadcn.avatar-group in a style (two blocks, one table: styles/avatar.ts). */
export function avatarKit(style: StyleName): { avatar: BlockDef; group: BlockDef } {
  const v = avatarValues[style]
  return { avatar: avatarOf(v), group: groupOf(v) }
}

export const avatarBlock: BlockDef = avatarKit('new-york').avatar
export const avatarGroupBlock: BlockDef = avatarKit('new-york').group
