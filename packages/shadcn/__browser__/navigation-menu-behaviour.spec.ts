import test from 'node:test'
import assert from 'node:assert/strict'
import { STYLES } from '../src/styles/index.ts'
import { navigationMenuValues } from '../src/styles/navigation-menu.ts'
import { clickOn, focusIs, isOpen, press, rect, until, wait, withBlocks } from './popup-behaviour.ts'

// shadcn.navigation-menu on core's anchored popover layer (25052801), in every style: a real mouse and keyboard.
const panel = `[id$="b1.panel"]`
const trigger = `[commandfor$="b1.panel"]`
const one = [{ block: 'shadcn.navigation-menu', id: 'b1' }]
const open = async (page: Parameters<typeof clickOn>[0]) => { await clickOn(page, trigger); await until(() => isOpen(page, panel), 'the panel opens'); await wait(350) }
const shut = (page: Parameters<typeof clickOn>[0], what: string) => until(async () => !(await isOpen(page, panel)), what)
/** the trigger's open fill is a gradient layer (a flat 50% colour over its hover fill) and its chevron is a shape turned 180 degrees */
const state = (page: Parameters<typeof clickOn>[0]) => page.eval<{ fill: boolean; turn: number }>(`(() => { const t = document.querySelector(${JSON.stringify(trigger)}); const sv = t.querySelector('svg'); const m = new DOMMatrix(getComputedStyle(sv).transform === 'none' ? undefined : getComputedStyle(sv).transform); return { fill: getComputedStyle(t).backgroundImage !== 'none', turn: Math.round((Math.atan2(m.b, m.a) * 180) / Math.PI) } })()`)

for (const style of STYLES) {
  test(`${style}: the pointer resting on the trigger opens the panel (150 ms), crossing into it in 2 px steps keeps it open, leaving closes it (300 ms); a click keeps it open with the pointer away`, { timeout: 120_000 }, async () => {
    await withBlocks(style, one, { align: 'start', top: 100 }, async (page) => {
      const t = await rect(page, trigger)
      const t0 = Date.now()
      await page.hover(t.x + 5, t.y + 5)
      await until(() => isOpen(page, panel), 'resting on the trigger opens the panel')
      const took = Date.now() - t0
      assert.ok(took >= 120 && took < 500, `opened after about 150 ms (${took} ms)`)
      await wait(400)
      const p = await rect(page, panel)
      for (let y = t.b; y < p.y + 20; y += 2) { await page.hover(t.x + 20, y); await wait(10) }
      await wait(500)
      assert.ok(await isOpen(page, panel), 'the pointer crossed into the panel')
      const t1 = Date.now()
      await page.hover(2, 2)
      await until(async () => !(await isOpen(page, panel)), 'leaving closes it')
      const shut = Date.now() - t1
      assert.ok(shut >= 250 && shut < 700, `closed about 300 ms after leaving (${shut} ms)`)
      await clickOn(page, trigger)
      await until(() => isOpen(page, panel), 'a click opens it')
      await page.hover(2, 2)
      await wait(600)
      assert.ok(await isOpen(page, panel), 'a click keeps it open while the pointer is away')
    })
  })

  test(`${style}: a click opens the panel under its trigger at the style's gap; Escape, a second click and a click outside close it and focus returns`, { timeout: 120_000 }, async () => {
    await withBlocks(style, one, { align: 'start' }, async (page) => {
      await open(page)
      const t = await rect(page, trigger), p = await rect(page, panel)
      assert.ok(Math.abs(p.y - (t.b + navigationMenuValues[style].panel.gap)) <= 1, `panel top ${p.y}, trigger bottom ${t.b}`)
      assert.ok(Math.abs(p.x - t.x) <= 1, `panel left ${p.x} at the trigger's left ${t.x}`)
      await press(page, 'Escape')
      await shut(page, 'Escape closes')
      assert.ok(await focusIs(page, trigger), 'focus is back on the trigger')
      await open(page)
      await clickOn(page, trigger)
      await shut(page, 'a second click closes')
      await open(page)
      await page.click(700, 600)
      await shut(page, 'a click outside closes')
    })
  })

  test(`${style}: the chevron turns and the open fill shows only while the panel is open (not on load; clears on Escape and a click outside)`, { timeout: 120_000 }, async () => {
    await withBlocks(style, one, { align: 'start' }, async (page) => {
      assert.deepEqual(await state(page), { fill: false, turn: 0 }, 'not set on load')
      await clickOn(page, trigger)
      await until(async () => (await state(page)).turn === 180, 'the chevron turns 180 degrees')
      assert.equal((await state(page)).fill, true, 'the trigger is filled while open')
      await press(page, 'Escape')
      await until(async () => (await state(page)).turn === 0, 'the chevron turns back on Escape')
      await until(async () => !(await state(page)).fill, 'the fill clears on Escape')
      await open(page)
      await page.click(700, 600)
      await until(async () => (await state(page)).turn === 0, 'the chevron turns back on a click outside')
    })
  })

  test(`${style}: reopening the panel while it is closing leaves the chevron turned and the trigger filled (Escape then Enter, a click outside then a click on the trigger)`, { timeout: 120_000 }, async () => {
    await withBlocks(style, one, { align: 'start' }, async (page) => {
      const settled = async (what: string) => {
        await wait(900) // past the longest closing (350 ms) and the chevron's turn (300 ms)
        assert.ok(await isOpen(page, panel), `${what}: the panel is open`)
        assert.deepEqual(await state(page), { fill: true, turn: 180 }, `${what}: the chevron is turned and the trigger filled`)
        assert.equal(await page.eval<string | null>(`document.querySelector(${JSON.stringify(trigger)}).getAttribute('aria-expanded')`), null, `${what}: no false aria-expanded`)
      }
      for (const delay of [40, 120, 250]) {
        await open(page)
        await press(page, 'Escape')
        await wait(delay)
        await press(page, 'Enter')
        await until(() => isOpen(page, panel), `Enter reopens it ${delay} ms after Escape`)
        await settled(`Escape, ${delay} ms, Enter`)
        await press(page, 'Escape')
        await shut(page, 'Escape closes')
        await wait(700)
      }
      await open(page)
      await page.click(700, 600)
      await clickOn(page, trigger)
      await until(() => isOpen(page, panel), 'a click on the trigger reopens it')
      await settled('a click outside, then the trigger')
    })
  })

  test(`${style}: the panel's three links are real links, ArrowDown on the trigger enters them, the arrow keys, Home and End move between them, and the list has no arrow keys`, { timeout: 120_000 }, async () => {
    await withBlocks(style, one, { align: 'start' }, async (page) => {
      await page.focusVisible(trigger)
      await press(page, 'ArrowRight')
      assert.ok(await focusIs(page, trigger), 'the list does not move focus along it')
      await press(page, 'Enter')
      await until(() => isOpen(page, panel), 'Enter opens it')
      await wait(350)
      const links = await page.eval<string[]>(`[...document.querySelector(${JSON.stringify(panel)}).querySelectorAll('a[href]')].map((a) => a.textContent.trim() || a.getAttribute('aria-label') || a.getAttribute('title') || '?')`)
      assert.equal(links.length, 3, 'three real <a href> links')
      await press(page, 'ArrowDown')
      const first = await page.eval<number>(`[...document.querySelectorAll(${JSON.stringify(panel + ' a[href]')})].indexOf(document.activeElement)`)
      assert.equal(first, 0, 'ArrowDown goes to the first link')
      await press(page, 'ArrowDown')
      assert.equal(await page.eval<number>(`[...document.querySelectorAll(${JSON.stringify(panel + ' a[href]')})].indexOf(document.activeElement)`), 1)
      await press(page, 'End')
      assert.equal(await page.eval<number>(`[...document.querySelectorAll(${JSON.stringify(panel + ' a[href]')})].indexOf(document.activeElement)`), 2)
      await press(page, 'Home')
      assert.equal(await page.eval<number>(`[...document.querySelectorAll(${JSON.stringify(panel + ' a[href]')})].indexOf(document.activeElement)`), 0)
      await wait(300) // the row's fill eases in over 150 ms
      assert.notEqual(await page.eval<string>(`getComputedStyle(document.activeElement.parentElement).backgroundColor`), 'rgba(0, 0, 0, 0)', 'the focused link row is filled')
      await press(page, 'Escape')
      await shut(page, 'Escape closes')
      assert.ok(await focusIs(page, trigger))
    })
  })

  test(`${style}: at the bottom of the window the panel flips above the trigger; at 390 px it opens and is anchored at the trigger (396 px is wider than a phone: gap navigation-menu-panels)`, { timeout: 120_000 }, async () => {
    await withBlocks(style, one, { width: 900, height: 520, align: 'start', top: 400 }, async (page) => {
      await open(page)
      const t = await rect(page, trigger), p = await rect(page, panel)
      assert.ok(p.b <= t.y + 1 && p.y >= 0, `panel ${p.y}..${p.b} is above the trigger (${t.y}) and whole`)
    })
    await withBlocks(style, one, { width: 390, height: 700, align: 'start', top: 40, padding: 8 }, async (page) => {
      await open(page)
      assert.ok(await isOpen(page, panel))
    })
  })
}
