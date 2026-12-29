import test from 'node:test'
import assert from 'node:assert/strict'
import type { Page } from '@culmjs/ui-base'
import { STYLES } from '../src/styles/index.ts'
import { withMounted } from './mounted.ts'
import { attr, press, rect, wait } from './popup-behaviour.ts'

// shadcn.resizable with its module, in every style, with a real mouse and keyboard.
const main = '[data-s-min] > * > [data-s-handle]'
const inner = '[data-s-min] > :not([data-i]) > * > [data-s-handle]'
const one = '[data-s-min] > :nth-child(1)'
const two = '[data-s-min] > :nth-child(3) > :nth-child(1)'
const mounted = (style: (typeof STYLES)[number], look: string, run: (page: Page) => Promise<void>, set: Record<string, string> = {}) =>
  withMounted(style, '[data-s-handle]', '[data-s-handle][role=separator]', [{ block: 'shadcn.resizable', look, set, id: 'b1' }], { width: 700 }, run)
const now = async (page: Page, h = main) => Number(await attr(page, h, 'aria-valuenow'))
const width = async (page: Page, sel = one) => (await rect(page, sel)).w
const drag = async (page: Page, sel: string, dx: number, dy: number) => {
  const r = await rect(page, sel)
  const [x, y] = [r.x + r.w / 2, r.y + r.h / 2]
  const at = (type: string, x: number, y: number, buttons: number) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 })
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + (dx ? 2 : 0), y, buttons: 0 }) // 2 px off the line: the wider hit area
  await at('mousePressed', x + (dx ? 2 : 0), y, 1)
  await at('mouseMoved', x + dx + (dx ? 2 : 0), y + dy, 1)
  await at('mouseReleased', x + dx + (dx ? 2 : 0), y + dy, 0)
  await wait(50)
}

for (const style of STYLES) {
  const total = style === 'new-york' ? 447 : 381

  test(`${style}: the handles are separators at the drawn sizes`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      assert.equal(await attr(page, main, 'role'), 'separator')
      assert.equal(await attr(page, main, 'tabindex'), '0')
      assert.equal(await attr(page, main, 'aria-orientation'), 'vertical')
      assert.equal(await attr(page, inner, 'aria-orientation'), 'horizontal')
      assert.equal(await now(page), 50)
      assert.equal(await now(page, inner), 25)
      assert.ok(Math.abs((await width(page)) - total / 2) <= 0.6, `${await width(page)}`)
    })
  })

  test(`${style}: a drag moves a handle, a nested one only its own panels, a double click puts them back`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      const was = await width(page)
      await drag(page, main, 60, 0)
      assert.ok(Math.abs((await width(page)) - was - 60) <= 1.5, `${was} to ${await width(page)}`)
      const h = (await rect(page, two)).h
      const first = await width(page)
      await drag(page, inner, 0, 40)
      assert.ok(Math.abs((await rect(page, two)).h - h - 40) <= 1.5)
      assert.equal(await width(page), first)
      const r = await rect(page, main)
      for (const clickCount of [1, 2]) for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: r.x, y: r.y + 30, button: 'left', clickCount })
      await wait(50)
      assert.ok(Math.abs((await width(page)) - was) <= 0.6, 'double click resets')
    })
  })

  test(`${style}: arrows step 5 %, Home and End go to the limits, the focused handle has a ring`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      await page.focusVisible(main)
      assert.equal(await page.eval(`document.activeElement.matches('[data-s-min] > * > [data-s-handle]')`), true)
      assert.notEqual(await page.eval(`getComputedStyle(document.activeElement).boxShadow`), 'none')
      await press(page, 'ArrowRight')
      assert.equal(await now(page), 55)
      await press(page, 'ArrowLeft')
      await press(page, 'ArrowLeft')
      assert.equal(await now(page), 45)
      await press(page, 'ArrowDown')
      assert.equal(await now(page), 45, 'a vertical line ignores up and down')
      await press(page, 'Home')
      assert.equal(await now(page), 0)
      assert.ok((await width(page)) < 1)
      await press(page, 'End')
      assert.equal(await now(page), 100)
    })
  })

  test(`${style}: min and max bound the drag and the keys`, { timeout: 120_000 }, async () => {
    await mounted(style, 'handle', async (page) => {
      await page.focusVisible(main)
      await press(page, 'Home')
      assert.equal(await now(page), 20)
      await press(page, 'End')
      assert.equal(await now(page), 70)
      await drag(page, main, -600, 0)
      assert.equal(await now(page), 20)
    }, { min: '20', max: '70' })
  })

  test(`${style}: a vertical group moves with the pointer and up and down`, { timeout: 120_000 }, async () => {
    await mounted(style, 'vertical', async (page) => {
      const h = (await rect(page, one)).h
      await drag(page, main, 0, 30)
      assert.ok(Math.abs((await rect(page, one)).h - h - 30) <= 1.5)
      await page.focusVisible(main)
      const v = await now(page)
      await press(page, 'ArrowDown')
      assert.ok(Math.abs((await now(page)) - v - 5) <= 1)
    })
  })

  test(`${style}: right-to-left turns the drag and the arrows round`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      await page.eval(`document.documentElement.dir = 'rtl'`)
      const was = await width(page)
      await drag(page, main, -40, 0)
      assert.ok(Math.abs((await width(page)) - was - 40) <= 1.5, `${was} to ${await width(page)}`)
      // the drag left the browser's starting point on the handle, so Tab would go to the next one
      await page.eval(`document.querySelector(${JSON.stringify(main)}).focus()`)
      const v = await now(page)
      await press(page, 'ArrowRight')
      assert.ok(Math.abs((await now(page)) - v + 5) <= 1)
    })
  })
}
