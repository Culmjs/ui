import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'

// shadcn.aspect-ratio: shadcn v4 (new-york) aspect-ratio.tsx at c666d3cf, a Radix AspectRatio (a wrapper of padding-bottom 100 / ratio %, the content absolute inside it), with the docs demo's content: className "rounded-lg bg-muted" on the root and "h-full w-full rounded-lg object-cover dark:brightness-[0.2] dark:grayscale" on a next/image with `fill` (absolute, inset 0).
// Beta.9 has an `aspect` decl, so the wrapper is one box with `aspect-ratio`: the same height from the width. rounded-lg is 10 px (`--radius`).
const photo = (): Node => ({
  id: 'image',
  kind: 'image',
  name: 'Image',
  slot: {},
  props: { alt: '', fit: 'cover' },
  style: {
    base: { position: 'absolute', inset: { top: { n: 0, unit: 'px' }, left: { n: 0, unit: 'px' } }, width: 'fill', height: 'fill', radius: 10, fit: 'cover' },
    dark: { filter: { brightness: 0.2, grayscale: 1 } },
  },
})

const box = (ratio: number): Node => ({
  id: 'root',
  kind: 'box',
  name: 'Aspect ratio',
  slot: {},
  style: { base: { position: 'relative', width: 'fill', aspect: ratio, radius: 10, bg: c('muted') } },
  children: [photo()],
})

export const aspectRatioBlock: BlockDef = {
  id: 'shadcn.aspect-ratio',
  version: 1,
  name: 'Aspect ratio',
  category: 'content',
  guide:
    'A box of one width-to-height ratio holding a picture (rounded, covering the box, dimmed and grey in dark as shadcn\'s demo does). Looks: 16-9 and 1-1; settings ratio (0.25 to 4), src (an https address or a /path), alt. With no src the picture draws nothing but the muted box. Safe in a surface: the profile needs the box and image kinds and shadcn.aspect-ratio in blocks.',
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
