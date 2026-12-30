import test from 'node:test'
import assert from 'node:assert/strict'
import { STYLES } from '../src/styles/index.ts'
import { withMounted } from './mounted.ts'
import { contextMenuKit } from '../src/blocks/context-menu.ts'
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
      // the block takes its column's left edge: without room on the left the submenu rightly flips
      await page.eval(`document.body.style.paddingLeft = '300px'`)
      const a = await rect(page, area)
      const [x, y] = [a.r - 10, a.y + 30]
      const p = await open(page, x, y)
      assert.ok(Math.abs(p.r - x) <= 1, `menu ends at ${p.r} for a pointer at ${x}`)
      const t = await rect(page, '[id$="b1.panel"] [command="toggle-popover"]')
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: t.x + t.w / 2, y: t.y + t.h / 2 })
      await until(() => isOpen(page, '[id$="b1.subnavr"]'), 'hover opens the first submenu')
      await wait(300)
      const sub = await rect(page, '[id$="b1.subnavr"]')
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

  test(`${style}: the pointer lights the row under it, a right-click outside closes, one on the menu stays the page's`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      const a = await rect(page, area)
      await open(page, a.x + 30, a.y + 30)
      const row = await rect(page, await pick(page, panel, 'button', 'Reload'))
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: row.x + 20, y: row.y + row.h / 2 })
      await until(async () => /^Reload/.test(await activeText(page)), 'the row under the pointer has the focus')
      await page.eval(`document.addEventListener('contextmenu', (e) => (window.__prevented = e.defaultPrevented))`)
      await right(page, row.x + 20, row.y + row.h / 2)
      assert.equal(await page.eval('window.__prevented'), true, "the browser's menu does not open over ours")
      await press(page, 'Tab')
      assert.ok(await page.eval(`document.querySelector('[id$="b1.panel"]').contains(document.activeElement)`), 'Tab does not leave an open menu')
      await right(page, 880, 680)
      await until(async () => !(await isOpen(page, panel)), 'a right-click outside closes')
    })
  })

  test(`${style}: the right button may be dragged to a row and released there`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      const a = await rect(page, area)
      const [x, y] = [a.x + 30, a.y + 30]
      const mouse = (type: string, x: number, y: number) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'right', buttons: type === 'mouseReleased' ? 0 : 2, clickCount: 1 })
      await mouse('mousePressed', x, y)
      await until(() => isOpen(page, panel), 'open')
      await wait(150)
      await page.eval(SETTLE)
      const row = await rect(page, await pick(page, panel, 'button', 'Reload'))
      await mouse('mouseMoved', row.x + 20, row.y + row.h / 2)
      await mouse('mouseReleased', row.x + 20, row.y + row.h / 2)
      await until(async () => !(await isOpen(page, panel)), 'releasing on a row chooses it')
    })
  })

  test(`${style}: in a scrolled page the menu is at the pointer`, { timeout: 120_000 }, async () => {
    await mounted(style, 'basic', async (page) => {
      await page.eval(`document.body.style.padding = '900px 0'; scrollTo(0, 800)`)
      await wait(200)
      const a = await rect(page, area)
      const [x, y] = [a.x + 40, a.y + 40]
      const p = await open(page, x, y)
      assert.ok(Math.abs(p.x - x) <= 1 && Math.abs(p.y - (y + 4)) <= 1, `menu at ${p.x},${p.y} for a pointer at ${x},${y}`)
    })
  })

  test(`${style}: a menu taller than the window scrolls`, { timeout: 120_000 }, async () => {
    await mounted(style, 'groups', async (page) => {
      await page.send('Emulation.setDeviceMetricsOverride', { width: 400, height: 260, deviceScaleFactor: 1, mobile: false })
      await wait(200)
      const a = await rect(page, area)
      const p = await open(page, a.x + 30, a.y + 30)
      assert.ok(p.y >= 4 && p.b <= 256, `${p.y}..${p.b} in 260`)
      assert.ok(await page.eval(`((m) => m.scrollHeight > m.clientHeight && getComputedStyle(m).overflowY === 'auto')(document.querySelector('[id$="b1.panel"]'))`))
    })
  })

  test(`${style}: a short press, a finger that scrolls and a click on the unseen button open nothing`, { timeout: 120_000 }, async () => {
    await mounted(style, 'basic', async (page) => {
      const b = await rect(page, '[command="toggle-popover"][commandfor$="b1.panel"]')
      await page.click(b.x + b.w / 2, b.y + b.h / 2)
      await wait(200)
      assert.ok(!(await isOpen(page, panel)), 'the unseen Actions button took a click')
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
      const a = await rect(page, area)
      const at = { x: a.x + 40, y: a.y + 40 }
      await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] })
      await wait(200)
      await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await wait(700)
      assert.ok(!(await isOpen(page, panel)), 'a short press')
      await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] })
      await wait(100)
      await page.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: at.x, y: at.y - 40 }] })
      await wait(800)
      await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      assert.ok(!(await isOpen(page, panel)), 'a scrolling finger')
    })
  })

  test(`${style}: the sides look has four areas, each menu on its own side`, { timeout: 120_000 }, async () => {
    await mounted(style, 'sides', async (page) => {
      const areas = await page.eval<{ x: number; y: number }[]>(`[...document.querySelectorAll('[data-s-side]')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, side: e.dataset.sSide, words: e.textContent } })`)
      assert.deepEqual(areas.map((a: any) => a.side), ['top', 'right', 'bottom', 'left'])
      for (const [n, a] of areas.entries()) {
        const side = (a as any).side as string
        assert.match((a as any).words, new RegExp(`Right click \\(${side}\\)`))
        await right(page, a.x, a.y)
        const id = n ? `[id$="b1.panel${n + 1}"]` : panel
        await until(() => isOpen(page, id), `${side} opens`)
        await wait(300)
        const p = await rect(page, id)
        const want = { right: [a.x, a.y + 4], left: [a.x - p.w, a.y + 4], top: [a.x + 4, a.y - p.h], bottom: [a.x + 4, a.y] }[side]!
        assert.ok(Math.abs(p.x - want[0]) <= 1 && Math.abs(p.y - want[1]) <= 1, `${side}: ${p.x},${p.y} want ${want}`)
        // choosing a row closes that area's own menu (Base keeps only check and radio rows open)
        const row = await rect(page, `${id} button`)
        await page.click(row.x + row.w / 2, row.y + row.h / 2)
        await until(async () => !(await isOpen(page, id)), `${side}: a choice closes it`)
      }
    })
  })

  test(`${style}: a touch screen's area says to long press`, { timeout: 120_000 }, async () => {
    await mounted(style, 'basic', async (page) => {
      const shown = () => page.eval<string>(`[...document.querySelectorAll('[data-s-side] > p')].filter((p) => p.getClientRects().length).map((p) => p.textContent).join('|')`)
      assert.equal(await shown(), 'Right click here')
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
      await page.send('Page.reload')
      await until(async () => (await shown()) === 'Long press here', 'the touch words')
    })
  })

  test(`${style}: the two words are set apart, and each setting reaches all four areas of sides`, { timeout: 120_000 }, async () => {
    for (const look of ['basic', 'sides'])
      await mounted(style, look, async (page) => {
        const shown = () => page.eval<string[]>(`[...document.querySelectorAll('[data-s-side] > p')].filter((p) => p.getClientRects().length).map((p) => p.textContent)`)
        const n = look === 'sides' ? 4 : 1
        assert.deepEqual(await shown(), Array(n).fill('Mouse words'))
        assert.deepEqual(await page.eval(`[...document.querySelectorAll('[data-s-side]')].map((a) => a.dataset.sSide)`), Array(n).fill('top'))
        await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
        await page.send('Page.reload')
        await until(async () => (await shown()).join() === Array(n).fill('Touch words').join(), 'the touch words')
      }, { label: 'Mouse words', touchLabel: 'Touch words', side: 'top' })
  })

  test(`${style}: the Actions button is seen, with the kit's ring, when the keyboard is on it`, { timeout: 120_000 }, async () => {
    await mounted(style, 'basic', async (page) => {
      const actions = '[command="toggle-popover"][commandfor$="b1.panel"]'
      await page.focusVisible(actions)
      await page.eval(SETTLE)
      const [opacity, shadow, outline] = await page.eval<string[]>(`((s) => [s.opacity, s.boxShadow, s.outlineColor])(getComputedStyle(document.querySelector('${actions}')))`)
      assert.equal(opacity, '1')
      assert.match(shadow, /0px 0px 0px 3px/)
      assert.match(outline, /, 0\.00\d+\)$/, `no outline is drawn: ${outline}`)
    })
  })

  test(`${style}: the pointer on a disabled row leaves no row lit`, { timeout: 120_000 }, async () => {
    await mounted(style, 'basic', async (page) => {
      const a = await rect(page, area)
      await open(page, a.x + 30, a.y + 30)
      const rows = await page.eval<{ x: number; y: number }[]>(`[...document.querySelector('${panel}').querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })`)
      const move = (p: { x: number; y: number }) => page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...p })
      await move(rows[0])
      await until(async () => /^Back/.test(await activeText(page)), 'Back is lit')
      await move(rows[1])
      await until(() => page.eval(`document.activeElement.matches('${panel}')`), 'nothing is lit beside the disabled Forward')
    })
  })

  test(`${style}: at a narrow window's edge the menu ${style === 'new-york' ? 'turns to the other side' : 'slides only as far as it must'}`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      const a = await rect(page, area)
      const x = a.r - 40
      const p = await open(page, x, a.y + 20)
      const want = style === 'new-york' ? x - p.w : 390 - p.w - 5
      assert.ok(Math.abs(p.x - want) <= 1, `menu at ${p.x}, want ${want} for a pointer at ${x}`)
    }, {}, 390)
  })

  test(`${style}: on a right-to-left site the rtl look, set to read as the site does, is turned once`, { timeout: 120_000 }, async () => {
    await withMounted(style, area, '[data-s-side][tabindex]', [{ block: 'shadcn.context-menu', look: 'rtl', set: { rtl: 'site' }, id: 'b1' }], { width: 900, height: 900, dir: 'rtl', css: 17_000 }, async (page) => {
      const a = await rect(page, area)
      await open(page, a.x + a.w / 2, a.y + 30)
      const p = await rect(page, panel)
      // the words of the first row start at the right, its chevron stands at the left and points there
      const at = await page.eval<{ words: number; chevron: number }>(`((b) => { const t = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? 1 : 3) }).nextNode(); const r = document.createRange(); r.selectNodeContents(t); const c = b.parentElement.querySelector('svg').getBoundingClientRect(); return { words: r.getBoundingClientRect().right, chevron: c.x + c.width / 2 } })(document.querySelector('${panel} button'))`)
      assert.ok(p.r - at.words < 50 && at.chevron - p.x < 30, JSON.stringify({ ...at, panel: p }))
      await press(page, 'ArrowDown')
      await press(page, 'ArrowLeft')
      await until(() => isOpen(page, '[id$="b1.subnavr"]'), 'ArrowLeft opens the submenu')
    })
  })

  test(`${style}: in forced colours the chosen row has a line round it`, { timeout: 120_000 }, async () => {
    await mounted(style, 'basic', async (page) => {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
      const a = await rect(page, area)
      await open(page, a.x + 30, a.y + 30)
      await press(page, 'ArrowDown')
      const line = await page.eval<string>(`((s) => s.outlineStyle + ' ' + s.outlineColor)(getComputedStyle(document.activeElement))`)
      assert.match(line, /^solid rgba?\(/, `the chosen row's line is ${line}`)
    })
  })

  test(`${style}: the first arrow, End or Home after a right-click lands on a submenu row too`, { timeout: 120_000 }, async () => {
    for (const [look, key, words] of [['submenu', 'ArrowUp', 'More Tools'], ['submenu', 'End', 'More Tools'], ['rtl', 'ArrowDown', 'التنقل'], ['rtl', 'Home', 'التنقل'], ['basic', 'End', 'Reload'], ['default', 'End', 'Colm Tuite']] as const) {
      await mounted(style, look, async (page) => {
        const a = await rect(page, area)
        await open(page, a.x + a.w / 2, a.y + 30)
        // no typeahead in any menu of the kit (core has none): a letter leaves the focus where it is
        await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'c', code: 'KeyC', text: 'c' })
        assert.ok(await page.eval(`document.activeElement.matches('[id$="b1.panel"]')`), 'a letter moves nothing')
        await press(page, key)
        assert.match(await page.eval<string>(`document.activeElement.textContent`), new RegExp(words), `${look} ${key}`)
      })
    }
  })

  test(`${style}: in the right-to-left look on a left-to-right page ArrowLeft opens a submenu and ArrowRight closes it`, { timeout: 120_000 }, async () => {
    await mounted(style, 'rtl', async (page) => {
      await page.eval(`document.body.style.paddingLeft = '300px'`)
      const a = await rect(page, area)
      await open(page, a.r - 10, a.y + 30)
      await press(page, 'ArrowDown')
      await press(page, 'ArrowLeft')
      await until(() => isOpen(page, '[id$="b1.subnavr"]'), 'ArrowLeft opens the submenu')
      assert.ok(await page.eval(`document.activeElement.closest('[popover]').matches('[id$="b1.subnavr"]')`), 'and goes into it')
      await press(page, 'ArrowRight')
      await until(async () => !(await isOpen(page, '[id$="b1.subnavr"]')), 'ArrowRight closes it')
      assert.match(await page.eval<string>(`document.activeElement.textContent`), /التنقل/)
    })
  })

  test(`${style}: on a right-to-left site the sides look still opens each menu on the side it names`, { timeout: 120_000 }, async () => {
    await withMounted(style, area, '[data-s-side][tabindex]', [{ block: 'shadcn.context-menu', look: 'sides', id: 'b1' }], { width: 900, height: 900, dir: 'rtl' }, async (page) => {
      for (const side of ['right', 'left']) {
        const a = await rect(page, `[data-s-side="${side}"]`)
        const [x, y] = [a.x + a.w / 2, a.y + a.h / 2]
        await right(page, x, y)
        await until(() => isOpen(page, '[data-i] > [popover]:popover-open'), `${side} opens`)
        await wait(150)
        await page.eval(SETTLE)
        const p = await rect(page, '[data-i] > [popover]:popover-open')
        assert.ok(Math.abs((side === 'right' ? p.x : p.r) - x) <= 1, `${side}: menu ${p.x}..${p.r} for a pointer at ${x}`)
        await press(page, 'Escape')
        await until(() => page.eval(`!document.querySelector('[popover]:popover-open')`), 'Escape closes')
      }
    })
  })

  test(`${style}: every look starts at the same x on the page`, { timeout: 600_000 }, async () => {
    const xs: Record<string, number> = {}
    for (const { id: look } of contextMenuKit(style).looks) await mounted(style, look, async (page) => void (xs[look] = (await rect(page, area)).x))
    assert.equal(new Set(Object.values(xs)).size, 1, JSON.stringify(xs))
  })
}
