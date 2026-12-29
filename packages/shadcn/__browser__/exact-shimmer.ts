import type { StyleName } from '../src/styles/index.ts'
import { popupPins, popupSuite } from './exact-anchored.ts'

/** the sweep held a quarter of the way, as the reference page holds it */
const held = (page: string) => page.replace('</head>', '<style>[data-i=shadcn-shimmer] p{animation-delay:-500ms!important;animation-play-state:paused!important}</style></head>')

// shadcn.shimmer against packages/base/gate/reference/shadcn[-<style>]/shimmer.html: the demo line.

export function shimmerSuite(style: StyleName) {
  popupSuite(style, {
    block: 'shadcn.shimmer',
    page: 'shimmer',
    css: 'attachment-utilities.css',
    html: held,
    blocks: [{ look: 'demo' }],
    cells: [{ name: 'the line', selector: 'main p' }],
    // a few antialiased pixels of one letter in the sweep, the same at every width
    gap: popupPins({ 'the line': { light: 46, dark: 47 } }),
  })
}
