import type { StyleName } from '../src/styles/index.ts'
import { nth, popupSuite } from './exact-anchored.ts'
import { mounted } from './popup-behaviour.ts'

// shadcn.scroll-area against packages/base/gate/reference/shadcn[-<style>]/scroll-area(-rtl).html: the tags and the pictures, with the thumb at the start of the scroll (New York's not shown without a pointer).

export function scrollAreaSuite(style: StyleName) {
  popupSuite(style, {
    block: 'shadcn.scroll-area',
    page: 'scroll-area',
    html: mounted('scrollbar'),
    blocks: [{ look: 'vertical' }, { look: 'horizontal', set: { width: 340 as never } }],
    cells: [
      { name: 'vertical', selector: nth(1) },
      { name: 'horizontal', selector: nth(2) },
    ],
  })
  popupSuite(style, {
    block: 'shadcn.scroll-area',
    page: 'scroll-area-rtl',
    html: mounted('scrollbar'),
    blocks: [{ look: 'rtl' }],
    cells: [{ name: 'right to left', selector: nth(1) }],
  })
}
