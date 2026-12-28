import test from 'node:test'
import assert from 'node:assert/strict'
import { STYLES, type StyleName } from '../src/styles/index.ts'
import { selectValues } from '../src/styles/select.ts'
import { clickOn, focusIs, isOpen, press, rect, until, wait, withBlocks, type Where } from './popup-behaviour.ts'
import type { Page } from '@culmjs/ui-base'

// shadcn.select in a real Chrome: where the list opens (measured on shadcn's page: the chosen item over the trigger, or 4 px under it), what a click and the keys choose, and the window's edges.
const btn = '[commandfor$="b1.list"]'
const list = '[id$="b1.list"]'
const panel = `${list} > *`
const item = (words: string) => `[...document.querySelector('${list}').querySelectorAll('button')].find((b) => b.textContent.trim() === ${JSON.stringify(words)})`
const select = (look = 'default', set?: Record<string, string>) => [{ block: 'shadcn.select', look, id: 'b1', ...(set ? { set } : {}) }]
const open = async (page: Page) => { await clickOn(page, btn); await until(() => isOpen(page, list), 'the list opens'); await wait(300) }
const shut = (page: Page) => until(async () => !(await isOpen(page, list)), 'the list closes')
/** the words the trigger shows */
const shows = (page: Page) => page.eval<string>(`document.querySelector('${btn}').previousElementSibling.innerText.trim()`)
/** the chosen row(s), by its visible check, and how far its top is from the trigger's */
const chosen = (page: Page) => page.eval<[string, number][]>(`(() => { const t = document.querySelector('${btn}').getBoundingClientRect().top; return [...document.querySelector('${list}').querySelectorAll('button')].filter((b) => [...b.parentElement.querySelectorAll('svg')].some((s) => s.getBoundingClientRect().width)).map((b) => [b.textContent.trim(), Math.round(b.getBoundingClientRect().top - t)]) })()`)
const choose = async (page: Page, words: string) => { const p = await page.eval<{ x: number; y: number }>(`(() => { const r = ${item(words)}.getBoundingClientRect(); return { x: r.left + 20, y: r.top + r.height / 2 } })()`); await page.click(p.x, p.y); await shut(page) }
const run = (style: StyleName, specs: ReturnType<typeof select>, where: Where, f: (page: Page) => Promise<void>) => withBlocks(style, specs, { align: 'start', ...where }, f)

for (const style of STYLES as readonly StyleName[]) {
  const v = selectValues[style]
  const over = (v.trigger.h - v.item.h) / 2
  const first = style === 'new-york' ? 'Apple' : 'Select a fruit'

  test(`${style}: the list opens with the chosen item over the trigger, before and after a choice`, { timeout: 120_000 }, async () => {
    await run(style, select(), { top: 300 }, async (page) => {
      await open(page)
      const t = await rect(page, btn), p = await rect(page, panel)
      assert.equal(p.w, t.w)
      assert.equal(p.x - t.x, v.nudge)
      // new-york has no item for the placeholder: its list opens with the first item there, unchecked
      assert.deepEqual(await chosen(page), style === 'new-york' ? [] : [[first, over]])
      await choose(page, 'Grapes')
      assert.equal(await shows(page), 'Grapes')
      await open(page)
      assert.deepEqual(await chosen(page), [['Grapes', over]])
      await press(page, 'Escape')
      await shut(page)
      assert.ok(await focusIs(page, btn))
      await open(page)
      await page.click(700, 600)
      await shut(page)
    })
  })

  test(`${style}: at the window's bottom a list that does not fit under the trigger stands 4 px over it; one that fits stays on the trigger`, { timeout: 120_000 }, async () => {
    await run(style, select(), { top: 390, height: 500 }, async (page) => {
      await open(page)
      const t = await rect(page, btn), p = await rect(page, panel)
      assert.equal(Math.round(t.y - p.b), 4, `panel ${p.y}..${p.b}, trigger ${t.y}`)
    })
    await run(style, select('default', { value: 'pineapple' }), { top: 390, height: 500 }, async (page) => {
      await open(page)
      assert.deepEqual(await chosen(page), [['Pineapple', over]])
    })
  })

  test(`${style}: small, popper, groups, a long list and a disabled select`, { timeout: 180_000 }, async () => {
    await run(style, select('default', { size: 'sm', value: 'banana' }), { top: 300 }, async (page) => {
      await open(page)
      assert.deepEqual(await chosen(page), [['Banana', (v.trigger.sm - v.item.h) / 2]])
    })
    await run(style, select('popper'), {}, async (page) => {
      await open(page)
      const t = await rect(page, btn), p = await rect(page, panel)
      assert.equal(Math.round(p.y - t.b), 4)
      assert.equal(p.w, t.w)
    })
    await run(style, select('groups', { value: 'carrot' }), { top: 300 }, async (page) => {
      await open(page)
      assert.deepEqual(await chosen(page), [['Carrot', over]])
      await choose(page, 'Banana')
      assert.equal(await shows(page), 'Banana')
      await open(page)
      assert.deepEqual(await chosen(page), [['Banana', over]], 'one choice over both groups')
    })
    await run(style, select('scrollable'), { height: 800 }, async (page) => {
      await open(page)
      const t = await rect(page, btn), p = await rect(page, panel)
      assert.equal(Math.round(p.y - t.b), 4)
      assert.equal(p.h, 384)
      assert.ok(await page.eval(`(() => { const p = document.querySelector('${panel}'); return p.scrollHeight > p.clientHeight })()`), 'it scrolls')
      await page.eval(`${item('Chile Standard Time' + (style === 'new-york' ? ' (CLT)' : ''))}.scrollIntoView({ block: 'nearest' })`)
      await choose(page, 'Chile Standard Time' + (style === 'new-york' ? ' (CLT)' : ''))
      assert.ok((await shows(page)).startsWith('Chile'))
    })
    await run(style, select('default', { disabled: true as never }), {}, async (page) => {
      await clickOn(page, btn)
      await wait(300)
      assert.equal(await isOpen(page, list), false)
    })
  })

  test(`${style}: by keyboard, Enter opens, the arrows move and Enter chooses`, { timeout: 120_000 }, async () => {
    await run(style, select(), { top: 300 }, async (page) => {
      await page.focusVisible(btn)
      await press(page, 'Enter')
      await until(() => isOpen(page, list), 'Enter opens')
      await wait(300)
      await press(page, 'ArrowDown')
      await press(page, 'ArrowDown')
      await press(page, 'Enter')
      await shut(page)
      assert.equal(await shows(page), style === 'new-york' ? 'Banana' : 'Apple')
    })
  })

  // shadcn's select-rtl on its page: the list 1 px in from the trigger's right edge, the check 8 px from the item's left, the words 6 px from its right
  test(`${style}: the right-to-left look is mirrored, check at the left`, { timeout: 120_000 }, async () => {
    await run(style, select('rtl', { value: 'banana' }), { top: 300 }, async (page) => {
      await open(page)
      const t = await rect(page, btn), p = await rect(page, panel)
      assert.equal(t.x + t.w - (p.x + p.w), v.nudge)
      assert.equal(p.w, 144)
      const at = await page.eval<[number, number]>(`(() => { const b = ${item('موز')}; const row = b.parentElement, r = row.getBoundingClientRect(); const check = [...row.querySelectorAll('svg')].find((s) => s.getBoundingClientRect().width).getBoundingClientRect(); return [Math.round(check.left - r.left), Math.round(parseFloat(getComputedStyle(b).paddingRight))] })()`)
      assert.deepEqual(at, [style === 'new-york' ? 7 : 8, v.item.left])
    })
  })
}
