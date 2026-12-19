import test from 'node:test'
import assert from 'node:assert/strict'
import { openPage } from '@culmjs/ui-base'
import { compositionSuite } from './exact-style.ts'

// The nova pagination against packages/base/gate/reference/shadcn-nova/pagination.html: 1 Previous, 1, 2 (active), 3, ellipsis, Next; 2 the numbers 1, 2 (active), 3.
// Previous and Next are two buttons per item here (the word's, from 601 px, and the icon's, on a phone: one is display none), so a part that is focused and shot alone is given a copy of the page with the hidden one removed (visibleOnly, STYLES.md).
const link = (li: number) => `li:nth-child(${li}) > a`
const STATES = ['rest', 'hover', 'focus-visible'] as const
// Page 1 of the default look sits at x 586.14 px: its focus ring's right edge, in dark, differs from shadcn's by 3 to 8 levels on a few pixels (7 pixels in a probe: (40,12), (40,13), (40,14), (40,30), (41,10), (41,32), (41,33)), which is 7 to 14 pixels over between runs against a limit of 10 (the same elements, both pages 586.14 px, ring colours the same: oklab 0.556 and rgb 115 at 50%). Edge antialiasing, not a missing layer: pinned at the largest count seen.
const suite = compositionSuite('nova', {
  gap: (label, cell) => (label === 'default look page 1' && cell.state === 'focus-visible' && cell.scheme === 'dark' ? 14 : undefined),
  block: 'shadcn.pagination',
  page: 'pagination',
  visibleOnly: true,
  cells: [
    {
      name: 'default look',
      look: 'default',
      parts: [
        { name: 'Previous', sel: link(1), states: [...STATES] },
        { name: 'page 1', sel: link(2), states: [...STATES] },
        { name: 'the active page 2', sel: link(3), states: [...STATES] },
        { name: 'Next', sel: link(6), states: [...STATES] },
      ],
    },
    { name: 'numbers look', look: 'numbers', parts: [{ name: 'page 1', sel: link(1), states: [...STATES] }] },
  ],
})

// `hidden sm:block`: the word of Previous and Next shows from 640 px. Core's `sm` layer ends at 639 px, so the kit hides it exactly where shadcn does; the visible link's width is compared at the edges (601 to 700 px; New York's still uses the 600 px phone layer, gap pagination-sm-breakpoint).
test('nova: the visible Previous and Next are as wide as shadcn\'s from 390 to 834 px, the word shown from 640 px', { timeout: 180_000 }, async () => {
  const { reference, page } = suite.pages()
  const read = async (html: string, w: number, li: number) => {
    const p = await openPage(`data:text/html;base64,${Buffer.from(html).toString('base64')}`, w, 900)
    try {
      return await p.eval<number>(`(() => { const e = [...document.querySelectorAll('main > div > :nth-child(1) li:nth-child(${li}) > a')].find((a) => getComputedStyle(a).display !== 'none'); return Math.round(e.getBoundingClientRect().width) })()`)
    } finally {
      await p.close()
    }
  }
  const widths = new Set<number>()
  for (const li of [1, 6])
    for (const w of [390, 600, 601, 620, 639, 640, 700, 834]) {
      const shadcn = await read(reference, w, li)
      assert.equal(await read(page, w, li), shadcn, `Previous/Next ${li} at ${w}`)
      widths.add(shadcn)
    }
  assert.ok(widths.size >= 3, 'the word button and the icon button are both measured: ' + [...widths])
})
