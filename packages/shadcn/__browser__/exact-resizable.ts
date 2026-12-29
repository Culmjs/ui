import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { gate, MAX_OVER } from '@culmjs/ui-base'
import type { StyleName } from '../src/styles/index.ts'
import { figures } from './pins.ts'
import { popupPage, refPage } from './exact-anchored.ts'
import { RESIZABLE } from '../../base/gate/pages-small.ts'

// shadcn.resizable against packages/base/gate/reference/shadcn[-<style>]/resizable.html: each look's group at 1280, 834 and 390 px, light and dark, as drawn without its module (the handle's focus ring is resizable-behaviour.spec.ts's).
export function resizableSuite(style: StyleName) {
  let reference = ''
  before(async () => void (reference = await refPage(style, 'resizable')))
  RESIZABLE.forEach(([look], i) => {
    const cell = `[data-cell="${i + 1}"]`
    test(`${style} resizable: the ${look} group matches shadcn`, { timeout: 240_000 }, async () => {
      const cells = await gate({
        reference: reference.replace('</head>', `<style>main > div > :not(${cell}){display:none!important}</style></head>`),
        culm: popupPage(style, { block: 'shadcn.resizable', blocks: [{ look }] }),
        selector: `${cell} > [data-slot="resizable-panel-group"], main :has(> [data-i] > [data-s-handle]):not(:has(> [data-i] > [data-s-handle]) *)`,
        states: ['rest'],
      })
      assert.equal(cells.length, 6)
      // New York's rtl grips carry lucide's dots on a translucent box: their anti-aliased edges are up to 3 grey levels lighter than the reference's (zoomed, not visible)
      if (style === 'new-york' && look === 'rtl') figures(cells, [7, 23, 7, 23, 7, 23])
      // nova and rhea: the word `Sidebar` is wider than the reference's p-6 box, which centres it by flex; one glyph lands a fraction of a pixel aside
      else if (style !== 'new-york' && look === 'handle') figures(cells, [45, 42, 45, 42, 42, 40])
      // and in nova's and rhea's rtl look one Arabic letter (the alef of the first panel's word) does: one glyph column, not visible side by side
      else if (style !== 'new-york' && look === 'rtl') figures(cells, [34, 34, 34, 34, 26, 26])
      else assert.deepEqual(cells.filter((c) => c.over > MAX_OVER), [])
    })
  })
}
