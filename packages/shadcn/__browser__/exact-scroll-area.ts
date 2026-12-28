import type { StyleName } from '../src/styles/index.ts'
import { nth, popupSuite } from './exact-anchored.ts'
import { mounted } from './popup-behaviour.ts'

/** the island run, and New York's clear tracks shown */
const shown = (page: string) => mounted('scrollbar')(page).replace('</head>', '<style>[data-i]{opacity:1!important;visibility:visible!important}</style></head>')

// shadcn.scroll-area against packages/base/gate/reference/shadcn[-<style>]/scroll-area(-rtl).html: the tags and the pictures, with the thumb at the start of the scroll (New York's, which shows under the pointer only, made to show).

export function scrollAreaSuite(style: StyleName) {
  popupSuite(style, {
    block: 'shadcn.scroll-area',
    page: 'scroll-area',
    html: shown,
    blocks: [{ look: 'vertical' }, { look: 'horizontal', set: { width: 340 as never } }],
    cells: [
      { name: 'vertical', selector: nth(1), states: ['rest', 'focus-visible'], focus: `${nth(1)} [data-slot=scroll-area-viewport], ${nth(1)} section` },
      { name: 'horizontal', selector: nth(2) },
    ],
  })
  popupSuite(style, {
    block: 'shadcn.scroll-area',
    page: 'scroll-area-rtl',
    html: shown,
    blocks: [{ look: 'rtl' }],
    cells: [{ name: 'right to left', selector: nth(1) }],
  })
}
