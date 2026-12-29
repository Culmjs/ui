import test from 'node:test'
import assert from 'node:assert/strict'
import { STYLES } from '../src/styles/index.ts'
import { withMounted } from './mounted.ts'

// What is laid over a menu's rows (shortcuts, check marks, radio dots, icons, chevrons) stays off the words, left to right and right to left, and the sub trigger's button takes the click on its chevron.
const BLOCKS = [['shadcn.dropdown-menu', 'default'], ['shadcn.dropdown-menu', 'checkboxes'], ['shadcn.dropdown-menu', 'radio'], ['shadcn.menubar', 'default'], ['shadcn.context-menu', 'default'], ['shadcn.context-menu', 'icons']]
const MEET = `(() => {
  const bad = [], seen = []
  for (const pop of document.querySelectorAll('[popover]')) {
    pop.showPopover()
    for (const check of pop.querySelectorAll('svg')) check.parentElement.style.display = 'inline-flex'
    for (const b of pop.querySelectorAll('button')) {
      if (b.closest('[popover]') !== pop) continue
      const words = document.createRange()
      words.selectNodeContents(b)
      const w = words.getBoundingClientRect()
      for (const over of b.parentElement.querySelectorAll(':scope > p, :scope > span svg, :scope > div:not(:has(button)), :scope > svg')) {
        let r = over.getBoundingClientRect()
        if (over.tagName === 'P') { const t = document.createRange(); t.selectNodeContents(over); r = t.getBoundingClientRect() }
        if (!r.width) continue
        seen.push(1)
        const row = b.parentElement.getBoundingClientRect()
        if (r.left < w.right - 0.5 && r.right > w.left + 0.5) bad.push(b.textContent + ': over the words')
        if (b.getAttribute('command') === 'toggle-popover' && !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) bad.push(b.textContent + ': the chevron takes the click from the button')
        if (r.left < row.left || r.right > row.right) bad.push(b.textContent + ': outside its row')
      }
    }
    pop.hidePopover()
  }
  return { bad, seen: seen.length }
})()`

for (const style of STYLES)
  for (const dir of ['ltr', 'rtl'] as const)
    for (const [block, look] of BLOCKS)
      test(`${style} ${block}/${look}, ${dir} site: nothing laid over a row meets its words`, { timeout: 120_000 }, async () => {
        await withMounted(style, block === 'shadcn.context-menu' ? '[data-s-side]' : 'main', block === 'shadcn.context-menu' ? '[data-s-side][tabindex]' : 'main', [{ block, look, id: 'b1' }], { width: 900, ...(dir === 'rtl' ? { dir } : {}) }, async (page) => {
          const { bad, seen } = await page.eval<{ bad: string[]; seen: number }>(MEET)
          assert.ok(seen > 0, 'something is laid over the rows')
          assert.deepEqual(bad, [])
        })
      })
