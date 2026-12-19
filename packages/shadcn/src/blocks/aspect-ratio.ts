import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { aspectRatioValues } from '../styles/aspect-ratio.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.aspect-ratio: shadcn v4 (new-york) aspect-ratio.tsx at c666d3cf, a Radix AspectRatio (a wrapper of padding-bottom 100 / ratio %, the content absolute inside it), with the docs demo's content: className "rounded-lg bg-muted" on the root and "h-full w-full rounded-lg object-cover dark:brightness-[0.2] dark:grayscale" on a next/image with `fill` (absolute, inset 0).
// Nova and Rhea draw Base's `relative aspect-(--ratio)` and its example (bases/base/examples/aspect-ratio-example.tsx): the same box, and the picture `grayscale dark:brightness-20` (grey in light too).
// Beta.9 has an `aspect` decl, so the wrapper is one box with `aspect-ratio`: the same height from the width. rounded-lg is 10 px (`--radius`).
export function aspectRatioKit(style: StyleName): BlockDef {
  const v = aspectRatioValues[style]
  // `dark:grayscale` is the dark layer alone; `grayscale` is in the base layer too (the dark layer repeats it with the dimming, as the dark layer replaces the base's filter)
  const dim = { filter: { brightness: v.dim, grayscale: 1 } }
  const photo = (): Node => ({
    id: 'image',
    kind: 'image',
    name: 'Image',
    slot: {},
    props: { alt: '', fit: 'cover' },
    style: {
      base: { position: 'absolute', inset: { top: { n: 0, unit: 'px' }, left: { n: 0, unit: 'px' } }, width: 'fill', height: 'fill', radius: v.radius, fit: 'cover', ...(v.grey === 'always' ? { filter: { grayscale: 1 } } : {}) },
      dark: dim,
    },
  })

  const box = (ratio: number): Node => ({
    id: 'root',
    kind: 'box',
    name: 'Aspect ratio',
    slot: {},
    style: { base: { position: 'relative', width: 'fill', aspect: ratio, radius: v.radius, bg: c('muted') } },
    children: [photo()],
  })

  return {
    id: 'shadcn.aspect-ratio',
    version: 1,
    name: 'Aspect ratio',
    category: 'content',
    guide: `A box of one width-to-height ratio holding a picture (rounded, covering the box, ${v.grey === 'dark' ? 'dimmed and grey in dark' : 'grey, and dimmed in dark'} as shadcn's demo does). Looks: 16-9 and 1-1; settings ratio (0.25 to 4), src (an https address or a /path), alt. With no src the picture draws nothing but the muted box. Safe in a surface: the profile needs the box and image kinds and shadcn.aspect-ratio in blocks.`,
    looks: [
      { id: '16-9', name: '16 : 9', tree: box(16 / 9) },
      { id: '1-1', name: '1 : 1', tree: box(1) },
    ],
    settings: [
      { key: 'ratio', label: 'Ratio (width / height)', type: 'number', min: 0.25, max: 4, actions: [{ do: 'set', path: '$root.style.base.aspect' }] },
      { key: 'src', label: 'Image address', type: 'text', actions: [{ do: 'set', path: 'image.props.src', unsetWhenEmpty: true }] },
      { key: 'alt', label: 'Image description', type: 'text', actions: [{ do: 'set', path: 'image.props.alt' }] },
    ],
  }
}

export const aspectRatioBlock: BlockDef = aspectRatioKit('new-york')
