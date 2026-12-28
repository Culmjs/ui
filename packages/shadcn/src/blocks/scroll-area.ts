import type { BlockDef, Node } from '@culmjs/core'
import { alpha, c, TRANSPARENT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.scroll-area: scroll-area.tsx at c666d3cf with the docs' demos (scroll-area-demo, scroll-area-horizontal-demo): `h-72 w-48 rounded-md border` over 50 tags, `w-96 rounded-md border whitespace-nowrap` over three 300 x 400 pictures.
// shadcn draws its own thumb (a 10 px track, a 7 px `bg-border` pill) with script, and so does the kit (`islands/scrollbar.ts`). The pictures have no address, as the kit's other picture blocks.
// New York is Radix's (the thumb shows under the pointer), Nova and Rhea Base UI's (always shown): the one difference between the styles.
const px = (n: number) => ({ n, unit: 'px' as const })
const TAGS = Array.from({ length: 50 }, (_, i) => `v1.2.0-beta.${50 - i}`)
const ARTISTS = ['Ornella Binni', 'Tom Byrom', 'Vladimir Malyavko']
const text = (id: string, name: string, level: string, words: string, base: Record<string, unknown>, dir?: 'rtl'): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }], ...(dir ? { dir } : {}) }, style: { base: base as never } })

/** shadcn's `focus-visible:ring-[3px] ring-ring/50` (its `outline-1` has no line style, so it draws nothing): core takes a focus layer on a link alone, so the module lays it on the box from a node that holds it. */
const RING = [{ x: 0, y: 0, blur: 0, spread: 3, color: alpha('ring', 0.5) }]

/**
 * The box that scrolls, and beside it shadcn's two tracks, each an island `shadcn-scrollbar` that sizes and moves its thumb; so the content is
 * core's own and may hold any block. Without script no bar is drawn (`scrollbar: none` here, so that nothing moves when the module starts).
 */
const area = (style: StyleName, width: number, height: number | undefined, axis: 'scroll-x' | 'scroll-y', children: Node[], rtl = false): Node => {
  // a track is 10 px, inside the box's border; the thumb 7 px of it: 1 px of padding and, toward the content, 1 px of clear border
  const bar = (x: boolean): Node => {
    // `place: end` is `margin-inline-start: auto`: the right on a left-to-right site, the left on a right-to-left one. The rtl look is at the left on both.
    const side = x || rtl ? { left: px(0), ...(x ? { right: px(0) } : {}) } : { left: px(0), right: px(0) }
    const off = x || rtl ? { left: px(1), ...(x ? { right: px(1) } : {}) } : { left: px(1), right: px(1) }
    const end = x || rtl ? {} : { place: 'end' }
    const thumb: Node = {
      id: x ? 'thumbx' : 'thumby',
      kind: 'box',
      name: 'Thumb',
      slot: {},
      // the clear border is what forced colours paint
      style: { base: { position: 'absolute', inset: x ? { left: px(1), bottom: px(1) } : { top: px(1), ...off }, ...end, ...(x ? { height: px(7), width: px(18) } : { width: px(7), height: px(18) }), radius: 999, bg: c('border'), border: { width: 1, color: TRANSPARENT } } as never },
      children: [],
    } as Node
    const ring: Node = { id: 'ring', kind: 'box', name: 'Focus ring', slot: {}, style: { base: { hidden: true, shadow: RING } as never }, children: [] } as Node
    return {
      id: x ? 'barx' : 'bary',
      kind: 'island',
      name: x ? 'Horizontal scrollbar' : 'Vertical scrollbar',
      slot: {},
      props: { island: 'shadcn-scrollbar' },
      style: {
        base: {
          hidden: true, position: 'absolute', inset: x ? { ...side, bottom: px(0) } : { top: px(0), bottom: px(0), ...side }, ...end,
          ...(x ? { height: px(10) } : { width: px(10) }), ...(style === 'new-york' ? { opacity: 0 } : {}),
        } as never,
      },
      children: x ? [thumb] : [thumb, ring],
    } as Node
  }
  const view: Node = {
    id: 'view',
    kind: 'column',
    name: 'Viewport',
    slot: {},
    props: { as: 'section', labelledBy: 'title' },
    style: {
      base: { width: 'fill', height: 'fill', radius: 8, overflow: axis, scrollbar: 'none', transition: { what: 'all', ms: 150, ease: 'smooth' } },
    } as never,
    children,
  }
  return {
    id: 'root',
    kind: 'column',
    name: 'Scroll area',
    slot: {},
    // the border is the box's, as shadcn's: the viewport and its ring stand inside it
    style: { base: { position: 'relative', width: px(width), maxWidth: 'fill', ...(height ? { height: px(height) } : {}), radius: 8, border: { width: 1, color: c('border') }, gap: 0 } as never },
    children: [view, bar(false), bar(true)],
  }
}

const tags = (title = 'Tags', dir?: 'rtl'): Node => ({
  id: 'list',
  kind: 'column',
  name: 'Tags',
  slot: {},
  style: { base: { width: 'fill', padding: 16 } },
  children: [
    text('title', 'Title', 'h4', title, { size: 14, lineHeight: 1, weight: 500, margin: [0, 0, 16, 0] }, dir),
    ...TAGS.flatMap((tag, i): Node[] => [
      text(`t${i}`, 'Tag', 'p', tag, { size: 14, lineHeight: 20 / 14, margin: 0 }, dir),
      { id: `s${i}`, kind: 'box', name: 'Separator', slot: {}, style: { base: { width: 'fill', height: px(1), bg: c('border'), margin: [8, 0, 8, 0] } }, children: [] } as Node,
    ]),
  ],
})

const works = (): Node => ({
  id: 'list',
  kind: 'row',
  name: 'Works',
  slot: {},
  style: { phone: { direction: 'row' }, base: { direction: 'row', gap: 16, padding: 16, width: px(964), align: 'start' } },
  children: ARTISTS.map((artist, i): Node => ({
    id: `f${i}`,
    kind: 'column',
    name: 'Figure',
    slot: {},
    style: { base: { width: px(300), minWidth: px(300) } },
    children: [
      { id: `p${i}`, kind: 'box', name: 'Frame', slot: {}, style: { base: { width: px(300), height: px(400), radius: 8, overflow: 'clip', bg: c('muted') } }, children: [{ id: `img${i}`, kind: 'image', name: 'Image', slot: {}, props: { alt: `Photo by ${artist}`, fit: 'cover' }, style: { base: { width: 'fill', height: 'fill', fit: 'cover' } } } as Node] } as Node,
      { id: `c${i}`, kind: 'text', name: 'Caption', slot: {}, props: { level: 'p', runs: [{ text: 'Photo by ' }, { text: artist, style: { weight: 600, color: c('foreground') } }] }, style: { base: { size: 12, lineHeight: 16 / 12, margin: [8, 0, 0, 0], color: c('muted-foreground'), nowrap: true } } } as Node,
    ],
  })),
})

export function scrollAreaKit(style: StyleName): BlockDef {
  return {
    id: 'shadcn.scroll-area',
    version: 1,
    name: 'Scroll area',
    category: 'content',
    guide: "shadcn's Scroll Area: a bordered box that scrolls, with shadcn's thumb (script). Without script no scrollbar is drawn: the box still scrolls by wheel, touch and keys, but does not pass the wheel on to the page at its end. Looks: vertical (192 x 288), rtl (the bar at the left), horizontal (three pictures). Settings: width, height, src1 to src3. Put anything into the Viewport.",
    looks: [
      { id: 'vertical', name: 'Vertical', tree: area(style, 192, 288, 'scroll-y', [tags()]) },
      // scroll-area-rtl.tsx: its words read from the right and the bar is at the left, on a site of either direction
      { id: 'rtl', name: 'Right to left', tree: area(style, 192, 288, 'scroll-y', [tags('العلامات', 'rtl')], true) },
      { id: 'horizontal', name: 'Horizontal', tree: area(style, 384, undefined, 'scroll-x', [text('title', 'Title', 'p', 'Works', { hidden: true, margin: 0 }), works()]) },
    ],
    settings: [
      { key: 'width', label: 'Width', type: 'number', min: 120, max: 1200, actions: [{ do: 'set', path: '$root.style.base.width', as: { unit: 'px' } }] },
      { key: 'height', label: 'Height', type: 'number', min: 80, max: 800, actions: [{ do: 'set', path: '$root.style.base.height', as: { unit: 'px' } }] },
      ...[0, 1, 2].map((i) => ({ key: `src${i + 1}`, label: `Picture ${i + 1} address`, type: 'text' as const, actions: [{ do: 'set' as const, path: `img${i}.props.src`, unsetWhenEmpty: true }] })),
    ],
  }
}

export const scrollAreaBlock: BlockDef = scrollAreaKit('new-york')
