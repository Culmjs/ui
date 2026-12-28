import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.scroll-area: scroll-area.tsx at c666d3cf with the docs' demos (scroll-area-demo, scroll-area-horizontal-demo): `h-72 w-48 rounded-md border` over 50 tags, `w-96 rounded-md border whitespace-nowrap` over three 300 x 400 pictures.
// shadcn draws its own thumb (a 10 px track, a 7 px `bg-border` pill) with script; core has `scrollbar: thin`, the browser's own thin bar (gap scroll-area-thumb). The pictures have no address, as the kit's other picture blocks.
// The classes that differ between the styles (cn-scroll-area-*) are the thumb's alone, so the three styles are one tree.
const px = (n: number) => ({ n, unit: 'px' as const })
const TAGS = Array.from({ length: 50 }, (_, i) => `v1.2.0-beta.${50 - i}`)
const ARTISTS = ['Ornella Binni', 'Tom Byrom', 'Vladimir Malyavko']
const text = (id: string, name: string, level: string, words: string, base: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base: base as never } })

/** The viewport with its border. Core takes a focus layer on a link alone, so a browser that tabs to a scrolling box draws its own outline (gap scroll-area-focus). */
const area = (width: number, height: number | undefined, axis: 'scroll-x' | 'scroll-y', child: Node): Node => ({
  id: 'root',
  kind: 'column',
  name: 'Scroll area',
  slot: {},
  style: {
    base: { width: px(width), maxWidth: 'fill', ...(height ? { height: px(height) } : {}), radius: 8, border: { width: 1, color: c('border') }, overflow: axis, scrollbar: 'thin', transition: { what: 'all', ms: 150, ease: 'smooth' } },
  } as never,
  children: [child],
})

const tags = (): Node => ({
  id: 'list',
  kind: 'column',
  name: 'Tags',
  slot: {},
  style: { base: { width: 'fill', padding: 16 } },
  children: [
    text('title', 'Title', 'h4', 'Tags', { size: 14, lineHeight: 1, weight: 500, margin: [0, 0, 16, 0] }),
    ...TAGS.flatMap((tag, i): Node[] => [
      text(`t${i}`, 'Tag', 'p', tag, { size: 14, lineHeight: 20 / 14, margin: 0 }),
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

export function scrollAreaKit(_style: StyleName): BlockDef {
  return {
    id: 'shadcn.scroll-area',
    version: 1,
    name: 'Scroll area',
    category: 'content',
    guide: "shadcn's Scroll Area: a bordered box that scrolls, with the browser's thin scrollbar. Looks: vertical (192 x 288, 50 lines) and horizontal (384 wide, three pictures). Settings: width and height (vertical), src1 to src3 (horizontal). Edit the lines, pictures and captions as nodes. Needs no script.",
    looks: [
      { id: 'vertical', name: 'Vertical', tree: area(192, 288, 'scroll-y', tags()) },
      { id: 'horizontal', name: 'Horizontal', tree: area(384, undefined, 'scroll-x', works()) },
    ],
    settings: [
      { key: 'width', label: 'Width', type: 'number', min: 120, max: 1200, actions: [{ do: 'set', path: '$root.style.base.width', as: { unit: 'px' } }] },
      { key: 'height', label: 'Height', type: 'number', min: 80, max: 800, actions: [{ do: 'set', path: '$root.style.base.height', as: { unit: 'px' } }] },
      ...[0, 1, 2].map((i) => ({ key: `src${i + 1}`, label: `Picture ${i + 1} address`, type: 'text' as const, actions: [{ do: 'set' as const, path: `img${i}.props.src`, unsetWhenEmpty: true }] })),
    ],
  }
}

export const scrollAreaBlock: BlockDef = scrollAreaKit('new-york')
