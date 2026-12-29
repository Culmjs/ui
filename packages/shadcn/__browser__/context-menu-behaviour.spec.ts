import test from 'node:test'
import assert from 'node:assert/strict'
import { STYLES } from '../src/styles/index.ts'
import { withMounted } from './mounted.ts'
import { activeText, isOpen, pick, press, rect, until, wait } from './popup-behaviour.ts'
import type { Page } from '@culmjs/ui-base'
import { SETTLE } from './settle.ts'

// shadcn.context-menu with its module, in every style, with a real mouse and keyboard.
const panel = '[id$="b1.panel"]'
const area = '[data-s-side]'
// the right-to-left look is over the default css limit (its guide says so)
const mounted = (style: (typeof STYLES)[number], look: string, run: (page: Page) => Promise<void>, set: Record<string, string> = {}, width = 900) =>
  withMounted(style, area, '[data-s-side][tabindex]', [{ block: 'shadcn.context-menu', look, set, id: 'b1' }], { width, ...(look === 'rtl' ? { css: 17_000 } : {}) }, run)
const right = async (page: Page, x: number, y: number) => {
  for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'right', buttons: type === 'mousePressed' ? 2 : 0, clickCount: 1 })
}
const open = async (page: Page, x: number, y: number) => {
  await right(page, x, y)
  await until(() => isOpen(page, panel), 'a right-click opens the menu')
  await wait(150)
  await page.eval(SETTLE)
  assert.ok(await isOpen(page, panel), 'it stays open after the button is released')
  return rect(page, panel)
}

for (const style of STYLES) {
  test(`${style}: a right-click opens the menu at the pointer; Escape and a click outside close it; the Actions button stays out of sight`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      assert.equal(await page.eval(`getComputedStyle(document.querySelector('[command="toggle-popover"][commandfor$="b1.panel"]')).opacity`), '0')
      const a = await rect(page, area)
      const [x, y] = [a.x + 60, a.y + 40]
      const p = await open(page, x, y)
      assert.ok(Math.abs(p.x - x) <= 1 && Math.abs(p.y - (y + 4)) <= 1, `menu at ${p.x},${p.y} for a pointer at ${x},${y}`)
      assert.equal(p.w, style === 'new-york' ? 208 : 192)
      await press(page, 'Escape')
      await until(async () => !(await isOpen(page, panel)), 'Escape closes')
      const q = await open(page, x + 30, y + 20)
      assert.ok(Math.abs(q.x - (x + 30)) <= 1, 'a second right-click places it anew')
      await page.click(880, 680)
      await until(async () => !(await isOpen(page, panel)), 'a click outside closes')
    })
  })

  test(`${style}: the menu stays inside the window`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      const a = await rect(page, area)
      const p = await open(page, a.r - 20, a.b - 20)
      assert.ok(p.r <= 395 && p.x >= 5 && p.b <= 695, `${JSON.stringify(p)} in 400 x 700`)
    }, {}, 400)
  })

  for (const side of ['right', 'left', 'top', 'bottom']) {
    test(`${style}: side ${side} puts the menu on that side of the pointer`, { timeout: 120_000 }, async () => {
      await mounted(style, 'basic', async (page) => {
        const a = await rect(page, area)
        const [x, y] = [a.x + a.w / 2, a.y + a.h / 2]
        const p = await open(page, x, y)
        const want = { right: [x, y + 4], left: [x - p.w, y + 4], top: [x + 4, y - p.h], bottom: [x + 4, y] }[side]!
        assert.ok(Math.abs(p.x - want[0]) <= 1 && Math.abs(p.y - want[1]) <= 1, `${p.x},${p.y} want ${want}`)
      }, { side })
    })
  }

  test(`${style}: by keyboard: Shift+F10 and the menu key open it, the arrows move through the items, ArrowRight opens the submenu, Enter acts and closes`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      await page.focusVisible(area)
      await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'F10', code: 'F10', windowsVirtualKeyCode: 121, modifiers: 8 })
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'F10', code: 'F10', windowsVirtualKeyCode: 121, modifiers: 8 })
      await until(() => isOpen(page, panel), 'Shift+F10 opens')
      await press(page, 'ArrowDown')
      assert.match(await activeText(page), /^Back/)
      await press(page, 'ArrowDown')
      assert.match(await activeText(page), /^Reload/, 'the disabled Forward is passed over')
      await press(page, 'ArrowDown')
      assert.match(await activeText(page), /^Sub trigger|More Tools/)
      await press(page, 'ArrowRight')
      await until(() => isOpen(page, '[id$="b1.subpanel"]'), 'ArrowRight opens the submenu')
      await press(page, 'Escape')
      await until(async () => !(await isOpen(page, '[id$="b1.subpanel"]')), 'Escape closes the submenu alone')
      await until(async () => /More Tools/.test(await activeText(page)), 'focus is back on the sub-trigger')
      assert.ok(await isOpen(page, panel))
      await press(page, 'Home')
      assert.match(await activeText(page), /^Back/)
      await press(page, 'Enter')
      await until(async () => !(await isOpen(page, panel)), 'Enter acts and closes')
      assert.equal(await page.eval('document.activeElement === document.querySelector("[data-s-side]")'), true, 'focus is back on the area')
      await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'ContextMenu', code: 'ContextMenu', windowsVirtualKeyCode: 93 })
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ContextMenu', code: 'ContextMenu', windowsVirtualKeyCode: 93 })
      await until(() => isOpen(page, panel), 'the menu key opens')
    })
  })

  test(`${style}: a long press opens it on touch, and it stays open when the finger lifts`, { timeout: 120_000 }, async () => {
    await mounted(style, 'basic', async (page) => {
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
      const a = await rect(page, area)
      const at = { x: a.x + 40, y: a.y + 40 }
      await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] })
      await wait(800)
      await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await wait(300)
      assert.ok(await isOpen(page, panel))
    })
  })

  test(`${style}: a check item toggles and a radio item chooses`, { timeout: 120_000 }, async () => {
    await mounted(style, 'radio', async (page) => {
      const a = await rect(page, area)
      await open(page, a.x + 20, a.y + 20)
      const dark = await pick(page, panel, 'button', 'Dark')
      const r = await rect(page, dark)
      await page.click(r.x + 10, r.y + r.h / 2)
      await wait(100)
      const holder = await page.eval<string>(`document.querySelector('[id$="b1.panel"]').getAttribute('data-s-tone')`)
      assert.match(holder, /dark/)
    })
  })
  test(`${style}: the right-to-left look opens to the left of the pointer, its submenu further left, in Arabic`, { timeout: 120_000 }, async () => {
    await mounted(style, 'rtl', async (page) => {
      const a = await rect(page, area)
      const [x, y] = [a.r - 10, a.y + 30]
      const p = await open(page, x, y)
      assert.ok(Math.abs(p.r - x) <= 1, `menu ends at ${p.r} for a pointer at ${x}`)
      const t = await rect(page, '[id$="b1.panel"] [command="toggle-popover"]')
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: t.x + t.w / 2, y: t.y + t.h / 2 })
      await until(() => isOpen(page, '[id$="b1.subnav"]'), 'hover opens the first submenu')
      await wait(300)
      const sub = await rect(page, '[id$="b1.subnav"]')
      assert.ok(Math.abs(sub.r - p.x) <= 8, `submenu ${sub.x}..${sub.r} beside menu at ${p.x}`)
      assert.match(await page.eval(`document.querySelector('[id$="b1.panel"]').textContent`), /التنقل/)
    })
  })

  test(`${style}: on a right-to-left site the default look's menu opens to the left of the pointer`, { timeout: 120_000 }, async () => {
    await withMounted(style, area, '[data-s-side][tabindex]', [{ block: 'shadcn.context-menu', look: 'basic', id: 'b1' }], { width: 900, dir: 'rtl' }, async (page) => {
      const a = await rect(page, area)
      const [x, y] = [a.x + a.w / 2, a.y + a.h / 2]
      const p = await open(page, x, y)
      assert.ok(Math.abs(p.r - x) <= 1, `menu ends at ${p.r} for a pointer at ${x}`)
    })
  })

}
