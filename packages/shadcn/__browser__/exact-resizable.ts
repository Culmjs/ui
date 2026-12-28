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
        selector: `${cell} > [data-slot="resizable-panel-group"], main [data-s-min]`,
        states: ['rest'],
      })
      assert.equal(cells.length, 6)
      // New York's two grips are lucide's dots drawn as a shape: 15 px of edge pixels over in dark (shape-stroke-caps)
      if (style === 'new-york' && look === 'default') figures(cells, [5, 15, 5, 15, 5, 15])
      else assert.deepEqual(cells.filter((c) => c.over > MAX_OVER), [])
    })
  })
}
