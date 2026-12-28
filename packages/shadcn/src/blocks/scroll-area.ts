import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.scroll-area: scroll-area.tsx at c666d3cf with the docs' demos (scroll-area-demo, scroll-area-horizontal-demo): `h-72 w-48 rounded-md border` over 50 tags, `w-96 rounded-md border whitespace-nowrap` over three 300 x 400 pictures.
// shadcn draws its own thumb (a 10 px track, a 7 px `bg-border` pill) with script, and so does the kit (`islands/scrollbar.ts`). The pictures have no address, as the kit's other picture blocks.
// New York is Radix's (the thumb shows under the pointer), Nova and Rhea Base UI's (always shown): the one difference between the styles.
const px = (n: number) => ({ n, unit: 'px' as const })
const TAGS = Array.from({ length: 50 }, (_, i) => `v1.2.0-beta.${50 - i}`)
const ARTISTS = ['Ornella Binni', 'Tom Byrom', 'Vladimir Malyavko']
const text = (id: string, name: string, level: string, words: string, base: Record<string, unknown>, dir?: 'rtl'): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }], ...(dir ? { dir } : {}) }, style: { base: base as never } })

/**
 * The viewport with its border, and over it shadcn's track and thumb, which the island `shadcn-scrollbar` sizes and moves; without script they
 * are not drawn and the browser's thin bar is. Core takes a focus layer on a link alone, so a tabbed-to box shows the browser's outline (gap scroll-area-focus).
 */
const area = (style: StyleName, width: number, height: number | undefined, axis: 'scroll-x' | 'scroll-y', child: Node, rtl = false): Node => {
  const x = axis === 'scroll-x'
  // the track is 10 px inside the border, the thumb 7 px of it: 1 px of padding and, toward the content, 1 px of clear border
  const track = x ? { left: px(1), right: px(1), bottom: px(1) } : { top: px(1), bottom: px(1), left: px(1), ...(rtl ? {} : { right: px(1) }) }
  // `place: end` is `margin-inline-start: auto`: the right on a left-to-right site, the left on a right-to-left one. The rtl look is at the left on both.
  const end = x || rtl ? {} : { place: 'end' }
  const bar: Node = {
    id: 'bar',
    kind: 'box',
    name: 'Scrollbar',
    slot: {},
    style: { base: { hidden: true, position: 'absolute', inset: track, ...(x ? { height: px(10) } : { width: px(10) }), ...end, ...(style === 'new-york' ? { opacity: 0 } : {}) } as never },
    children: [
      { id: 'thumb', kind: 'box', name: 'Thumb', slot: {}, style: { base: { position: 'absolute', inset: x ? { left: px(1), bottom: px(1) } : { top: px(1), left: px(1), ...(rtl ? {} : { right: px(1) }) }, ...end, ...(x ? { height: px(7), width: px(18) } : { width: px(7), height: px(18) }), radius: 999, bg: c('border') } as never }, children: [] } as Node,
    ],
  }
  const view: Node = {
    id: 'view',
    kind: 'column',
    name: 'Viewport',
    slot: {},
    style: {
      base: { width: 'fill', ...(height ? { height: px(height) } : {}), radius: 8, border: { width: 1, color: c('border') }, overflow: axis, scrollbar: 'thin', transition: { what: 'all', ms: 150, ease: 'smooth' } },
    } as never,
    children: [child],
  }
  return {
    id: 'root',
    kind: 'column',
    name: 'Scroll area',
    slot: {},
    style: { base: { position: 'relative', width: px(width), maxWidth: 'fill' } as never },
    children: [{ id: 'island', kind: 'island', name: 'Scroll script', slot: {}, props: { island: 'shadcn-scrollbar' }, children: [view, bar] } as Node],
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
    guide: "shadcn's Scroll Area: a bordered box that scrolls, with shadcn's thumb (script; without it the browser's thin bar). Looks: vertical (192 x 288, 50 lines), rtl (right to left: the bar at the left) and horizontal (384 wide, three pictures). Settings: width and height (vertical), src1 to src3 (horizontal). Edit the lines, pictures and captions as nodes.",
    looks: [
      { id: 'vertical', name: 'Vertical', tree: area(style, 192, 288, 'scroll-y', tags()) },
      // scroll-area-rtl.tsx: its words read from the right and the bar is at the left, on a site of either direction
      { id: 'rtl', name: 'Right to left', tree: area(style, 192, 288, 'scroll-y', tags('العلامات', 'rtl'), true) },
      { id: 'horizontal', name: 'Horizontal', tree: area(style, 384, undefined, 'scroll-x', works()) },
    ],
    settings: [
      { key: 'width', label: 'Width', type: 'number', min: 120, max: 1200, actions: [{ do: 'set', path: '$root.style.base.width', as: { unit: 'px' } }] },
      { key: 'height', label: 'Height', type: 'number', min: 80, max: 800, actions: [{ do: 'set', path: 'view.style.base.height', as: { unit: 'px' } }] },
      ...[0, 1, 2].map((i) => ({ key: `src${i + 1}`, label: `Picture ${i + 1} address`, type: 'text' as const, actions: [{ do: 'set' as const, path: `img${i}.props.src`, unsetWhenEmpty: true }] })),
    ],
  }
}

export const scrollAreaBlock: BlockDef = scrollAreaKit('new-york')
