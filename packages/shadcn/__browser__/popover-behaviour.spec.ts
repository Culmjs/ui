import test from 'node:test'
import assert from 'node:assert/strict'
import { STYLES } from '../src/styles/index.ts'
import { activeText, attr, centre, clickOn, focusIs, isOpen, press, rect, until, wait, withBlocks } from './popup-behaviour.ts'

// shadcn.popover on core's anchored popover layer (beta10 25052801), in every style: what a visitor does, with a real mouse and keyboard.
const panel = (n: number) => `[id$="b${n}.panel"]`
const trigger = (n: number) => `[commandfor$="b${n}.panel"]`
const one = [{ block: 'shadcn.popover', id: 'b1' }]
const two = [{ block: 'shadcn.popover', id: 'b1' }, { block: 'shadcn.popover', id: 'b2' }]
/** Nova's and Rhea's open fill: a box behind the trigger (its earlier sibling), drawn while the popover is open. New York has none. */
const filled = (page: Parameters<typeof clickOn>[0], n: number) => page.eval<boolean>(`(() => { const f = document.querySelector(${JSON.stringify(trigger(n))}).previousElementSibling; return !!f && getComputedStyle(f).display !== 'none' && f.getBoundingClientRect().width > 0 })()`)
const gone = (page: Parameters<typeof clickOn>[0], n: number, what: string) => until(async () => !(await isOpen(page, panel(n))), what)

for (const style of STYLES) {
  test(`${style}: a click opens the popover at its trigger (4 px below, start-aligned); a second click, Escape and a click outside close it`, { timeout: 120_000 }, async () => {
    await withBlocks(style, one, { align: 'start' }, async (page) => {
      assert.equal(await isOpen(page, panel(1)), false)
      assert.equal(await attr(page, trigger(1), 'aria-expanded'), null, 'core writes no aria-expanded on a layer trigger (the browser exposes it)')
      await clickOn(page, trigger(1))
      await until(() => isOpen(page, panel(1)), 'a click opens it')
      await wait(300)
      const t = await rect(page, trigger(1)), p = await rect(page, panel(1))
      assert.ok(Math.abs(p.y - (t.b + 4)) <= 1, `panel top ${p.y} is 4 px under the trigger's bottom ${t.b}`)
      assert.ok(Math.abs(p.x - t.x) <= 1, `panel left ${p.x} is at the trigger's left ${t.x}`)
      assert.equal(p.w, 288)
      await clickOn(page, trigger(1))
      await gone(page, 1, 'a second click closes')
      await clickOn(page, trigger(1))
      await until(() => isOpen(page, panel(1)), 'reopens')
      await press(page, 'Escape')
      await gone(page, 1, 'Escape closes')
      assert.ok(await focusIs(page, trigger(1)), 'focus is back on the trigger after Escape')
      await clickOn(page, trigger(1))
      await until(() => isOpen(page, panel(1)), 'reopens again')
      await page.click(700, 600)
      await gone(page, 1, 'a click outside closes')
    })
  })

  test(`${style}: Enter on the trigger opens it and focus stays there (a popover of text has nothing to focus); Escape closes`, { timeout: 120_000 }, async () => {
    await withBlocks(style, one, { align: 'start' }, async (page) => {
      await page.focusVisible(trigger(1))
      await press(page, 'Enter')
      await until(() => isOpen(page, panel(1)), 'Enter on the trigger opens it')
      assert.ok(await focusIs(page, trigger(1)), 'focus stays on the trigger')
      await press(page, 'Escape')
      await gone(page, 1, 'Escape closes')
      assert.ok(await focusIs(page, trigger(1)))
    })
  })

  test(`${style}: the panel flips above the trigger at the bottom of the window`, { timeout: 120_000 }, async () => {
    await withBlocks(style, one, { align: 'start', top: 400, height: 470 }, async (page) => {
      await clickOn(page, trigger(1))
      await until(() => isOpen(page, panel(1)), 'opens')
      await wait(300)
      const t = await rect(page, trigger(1)), p = await rect(page, panel(1))
      assert.ok(p.b <= t.y + 1 && p.b >= t.y - 8, `panel bottom ${p.b} is just above the trigger top ${t.y}`)
      assert.ok(p.y >= 0, 'whole in the window')
    })
  })

  test(`${style}: at 390 px a trigger at the right edge opens a panel that is whole in the window`, { timeout: 120_000 }, async () => {
    await withBlocks(style, one, { width: 390, height: 700, align: 'end', padding: 8 }, async (page) => {
      await clickOn(page, trigger(1))
      await until(() => isOpen(page, panel(1)), 'opens')
      await wait(300)
      const p = await rect(page, panel(1))
      assert.ok(p.x >= 0 && p.r <= 390, `panel ${p.x}..${p.r} is inside 0..390`)
      assert.equal(p.w, 288)
    })
  })

  test(`${style}: two popovers on one page: opening the second closes the first, and each opens at its own trigger`, { timeout: 120_000 }, async () => {
    await withBlocks(style, two, { width: 900, align: 'start', row: true }, async (page) => {
      await clickOn(page, trigger(1))
      await until(() => isOpen(page, panel(1)), 'first opens')
      const c = await centre(page, trigger(2))
      await page.click(c.x, c.y)
      await until(() => isOpen(page, panel(2)), 'second opens')
      await gone(page, 1, 'the first closes')
      await wait(300)
      const t = await rect(page, trigger(2)), p = await rect(page, panel(2))
      assert.ok(Math.abs(p.y - (t.b + 4)) <= 1 && p.r >= t.x && p.x <= t.r, `the second is at its own trigger: panel ${JSON.stringify(p)} trigger ${JSON.stringify(t)}`)
      assert.equal(await activeText(page), 'Open Popover')
    })
  })

  if (style !== 'new-york')
    test(`${style}: the trigger is filled while the popover is open: not on load, and it clears on Escape, a click outside, a second click and another popover opening`, { timeout: 120_000 }, async () => {
      await withBlocks(style, two, { width: 900, align: 'start', row: true }, async (page) => {
        assert.equal(await filled(page, 1), false, 'not set on load')
        const off = (n: number, what: string) => until(async () => !(await filled(page, n)), `the fill clears on ${what}`)
        await clickOn(page, trigger(1))
        await until(() => filled(page, 1), 'the fill shows when it opens')
        await press(page, 'Escape'); await off(1, 'Escape')
        await clickOn(page, trigger(1))
        await until(() => filled(page, 1), 'the fill shows again')
        await page.click(450, 600); await off(1, 'a click outside')
        await clickOn(page, trigger(1))
        await until(() => filled(page, 1), 'the fill shows a third time')
        await clickOn(page, trigger(1)); await off(1, 'a second click')
        await clickOn(page, trigger(1))
        await until(() => filled(page, 1), 'and a fourth')
        await clickOn(page, trigger(2))
        await until(() => filled(page, 2), 'the second popover fills its own trigger')
        await off(1, 'another popover opening')
        assert.equal(await filled(page, 2), true)
      })
    })
}
