import test from 'node:test'
import assert from 'node:assert/strict'
import type { Page } from '@culmjs/ui-base'
import { STYLES } from '../src/styles/index.ts'
import { withMounted } from './mounted.ts'
import { attr, press, rect, wait } from './popup-behaviour.ts'

// shadcn.resizable with its module, in every style, with a real mouse and keyboard.
const main = '[data-i] > [data-s-handle]' // the outer group's comes first in the page
const inner = '[data-i] > [data-s-handle="y"]'
const one = ':has(+ [data-i] > [data-s-handle])'
const two = ':has(+ [data-i] > [data-s-handle="y"])'
const mounted = (style: (typeof STYLES)[number], look: string, run: (page: Page) => Promise<void>, set: Record<string, string> = {}) =>
  withMounted(style, 'resizable', '[data-s-handle]', `m.closest("[data-i]"), ${JSON.stringify({ name: 'Resize', ...set })}`, [{ block: 'shadcn.resizable', look, id: 'b1' }], { width: 700 }, run)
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
      assert.equal(await attr(page, main, 'aria-label'), 'Resize')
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
      await press(page, 'Tab')
      assert.equal(await page.eval(`document.activeElement === document.querySelector('${main}')`), true)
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
      // a panel that is shut opens again under the pointer
      await drag(page, main, 100, 0)
      assert.ok(Math.abs((await width(page)) - 100) <= 1.5, `${await width(page)}`)
      await press(page, 'End')
      assert.equal(await now(page), 100)
    })
  })

  test(`${style}: min and max bound the drag and the keys`, { timeout: 120_000 }, async () => {
    await mounted(style, 'handle', async (page) => {
      await press(page, 'Tab')
      await press(page, 'Home')
      assert.equal(await now(page), 20)
      await press(page, 'End')
      assert.equal(await now(page), 70)
      await drag(page, main, -600, 0)
      assert.equal(await now(page), 20)
      assert.equal(await attr(page, main, 'aria-valuemin'), '20')
      assert.equal(await attr(page, main, 'aria-valuemax'), '70')
    }, { min: '20', max: '70' })
  })

  test(`${style}: a panel dragged shut is dragged open again`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      await drag(page, main, -600, 0)
      assert.ok((await width(page)) < 1)
      await drag(page, main, 150, 0)
      assert.ok(Math.abs((await width(page)) - 150) <= 1.5, `${await width(page)}`)
      assert.ok((await now(page)) > 30)
    })
  })

  test(`${style}: a click focuses the handle with a ring that goes with the focus; the right button does not drag`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      const ring = () => page.eval<boolean>(`getComputedStyle(document.querySelector('${main}')).boxShadow !== 'none'`)
      await drag(page, main, 1, 0)
      assert.equal(await page.eval(`document.activeElement === document.querySelector('${main}')`), true)
      assert.equal(await ring(), true)
      await page.eval(`document.activeElement.blur()`)
      await wait(50)
      assert.equal(await ring(), false)
      const r = await rect(page, main)
      const was = await width(page)
      const right = (type: string, x: number, buttons: number) => page.send('Input.dispatchMouseEvent', { type, x, y: r.y + 30, button: 'right', buttons, clickCount: 1 })
      await right('mousePressed', r.x, 2)
      await right('mouseMoved', r.x + 60, 2)
      await right('mouseReleased', r.x + 60, 0)
      await wait(50)
      assert.equal(await width(page), was)
    })
  })

  test(`${style}: a finger drags the handle and the page stays; a double tap of the mouse says the value again`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      await page.eval(`document.body.style.minHeight = '3000px'`)
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true })
      const was = await width(page)
      const r = await rect(page, main)
      const sy = await page.eval<number>('scrollY')
      const touch = (type: string, x: number, y: number) => page.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
      await touch('touchStart', r.x, r.y + 80)
      for (let i = 1; i <= 6; i++) await touch('touchMove', r.x + i * 10, r.y + 80 - i * 10)
      await touch('touchEnd', 0, 0)
      await wait(150)
      assert.ok((await width(page)) - was > 40, `${was} to ${await width(page)}`)
      assert.equal(await page.eval('scrollY'), sy)
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: false })
      const h = await rect(page, main)
      for (const clickCount of [1, 2]) for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: h.x, y: h.y + 30, button: 'left', clickCount })
      await wait(100)
      assert.equal(await now(page), 50)
    })
  })

  test(`${style}: each handle shows its own way's cursor`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      const cursor = (sel: string) => page.eval(`getComputedStyle(document.querySelector('${sel}')).cursor`)
      assert.equal(await cursor(main), 'ew-resize')
      assert.equal(await cursor(inner), 'ns-resize')
    })
  })

  test(`${style}: the mirrored look reads its first panel from the right, on a site of either direction`, { timeout: 120_000 }, async () => {
    await mounted(style, 'rtl', async (page) => {
      const first = ':has(> [data-s-handle="xr"]) + *'
      for (const dir of ['ltr', 'rtl']) {
        await page.eval(`document.documentElement.dir = '${dir}'`)
        await page.eval(`document.querySelector('[data-s-handle="xr"]').focus()`)
        const [w, v] = [await width(page, first), await now(page, '[data-s-handle="xr"]')]
        // gap resizable-rtl: the first panel stands at the right only on a left-to-right site
        assert.equal((await rect(page, first)).x > (await rect(page, '[data-s-handle="xr"]')).x, dir === 'ltr', dir)
        // the arrow toward the first panel shrinks it
        await press(page, dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft')
        assert.ok((await width(page, first)) < w - 10, `${dir}: ${w} to ${await width(page, first)}`)
        assert.equal(await now(page, '[data-s-handle="xr"]'), v - 5, dir)
      }
    })
  })

  test(`${style}: a vertical group moves with the pointer and up and down`, { timeout: 120_000 }, async () => {
    await mounted(style, 'vertical', async (page) => {
      const h = (await rect(page, one)).h
      await drag(page, main, 0, 30)
      assert.ok(Math.abs((await rect(page, one)).h - h - 30) <= 1.5)
      await press(page, 'Tab')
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
