import type { StyleName } from '../src/styles/index.ts'
import { nth, popupSuite } from './exact-anchored.ts'

// shadcn.scroll-area against packages/base/gate/reference/shadcn[-<style>]/scroll-area.html: the tags and the pictures, without a scrollbar on either side.
export function scrollAreaSuite(style: StyleName) {
  popupSuite(style, {
    block: 'shadcn.scroll-area',
    page: 'scroll-area',
    blocks: [{ look: 'vertical' }, { look: 'horizontal', set: { width: 340 as unknown as string } }],
    cells: [
      { name: 'vertical', selector: nth(1) },
      { name: 'horizontal', selector: nth(2) },
    ],
  })
}
