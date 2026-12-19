import test from 'node:test'
import assert from 'node:assert/strict'
import { activeText, attr, centre, clickOn, focusIs, isOpen, press, rect, until, wait, withBlocks } from './popup-behaviour.ts'

// shadcn.popover on core's anchored popover layer (beta10 25052801): what a visitor does, with a real mouse and keyboard.
const panel = (n: number) => `[id$="b${n}.panel"]`
const trigger = (n: number) => `[commandfor$="b${n}.panel"]`
const one = [{ block: 'shadcn.popover', id: 'b1' }]
const two = [{ block: 'shadcn.popover', id: 'b1' }, { block: 'shadcn.popover', id: 'b2' }]

test('a click opens the popover at its trigger (4 px below, start-aligned); a second click, Escape and a click outside close it', { timeout: 120_000 }, async () => {
  await withBlocks('new-york', one, { align: 'start' }, async (page) => {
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
    await until(async () => !(await isOpen(page, panel(1))), 'a second click closes')
    await clickOn(page, trigger(1))
    await until(() => isOpen(page, panel(1)), 'reopens')
    await press(page, 'Escape')
    await until(async () => !(await isOpen(page, panel(1))), 'Escape closes')
    assert.ok(await focusIs(page, trigger(1)), 'focus is back on the trigger after Escape')
    await clickOn(page, trigger(1))
    await until(() => isOpen(page, panel(1)), 'reopens again')
    await page.click(700, 600)
    await until(async () => !(await isOpen(page, panel(1))), 'a click outside closes')
  })
})

test('focus: what the keyboard and the popover do with focus (a popover of text only has nothing to focus)', { timeout: 120_000 }, async () => {
  await withBlocks('new-york', one, { align: 'start' }, async (page) => {
    await page.focusVisible(trigger(1))
    await press(page, 'Enter')
    await until(() => isOpen(page, panel(1)), 'Enter on the trigger opens it')
    // recorded, not wished: the panel holds no focusable thing, so focus stays on the trigger (shadcn's moves it to the content)
    assert.ok(await focusIs(page, trigger(1)), 'focus stays on the trigger')
    await press(page, 'Escape')
    await until(async () => !(await isOpen(page, panel(1))), 'Escape closes')
    assert.ok(await focusIs(page, trigger(1)))
  })
})

test('the panel flips above the trigger at the bottom of the window', { timeout: 120_000 }, async () => {
  await withBlocks('new-york', one, { align: 'start', top: 400, height: 500 }, async (page) => {
    await clickOn(page, trigger(1))
    await until(() => isOpen(page, panel(1)), 'opens')
    await wait(300)
    const t = await rect(page, trigger(1)), p = await rect(page, panel(1))
    assert.ok(p.b <= t.y + 1 && p.b >= t.y - 8, `panel bottom ${p.b} is just above the trigger top ${t.y}`)
    assert.ok(p.y >= 0, 'whole in the window')
  })
})

test('at 390 px a trigger at the right edge opens a panel that is whole in the window', { timeout: 120_000 }, async () => {
  await withBlocks('new-york', one, { width: 390, height: 700, align: 'end', padding: 8 }, async (page) => {
    await clickOn(page, trigger(1))
    await until(() => isOpen(page, panel(1)), 'opens')
    await wait(300)
    const p = await rect(page, panel(1))
    assert.ok(p.x >= 0 && p.r <= 390, `panel ${p.x}..${p.r} is inside 0..390`)
    assert.equal(p.w, 288)
  })
})

test('two popovers on one page: opening the second closes the first, and each opens at its own trigger', { timeout: 120_000 }, async () => {
  await withBlocks('new-york', two, { width: 900, align: 'start', row: true }, async (page) => {
    await clickOn(page, trigger(1))
    await until(() => isOpen(page, panel(1)), 'first opens')
    await page.click(...(Object.values(await centre(page, trigger(2))) as [number, number]))
    await until(() => isOpen(page, panel(2)), 'second opens')
    await until(async () => !(await isOpen(page, panel(1))), 'the first closes')
    await wait(300) // the opening has played
    const t = await rect(page, trigger(2)), p = await rect(page, panel(2))
    assert.ok(Math.abs(p.y - (t.b + 4)) <= 1 && p.r >= t.x && p.x <= t.r, `the second is at its own trigger: panel ${JSON.stringify(p)} trigger ${JSON.stringify(t)}`)
    assert.equal(await activeText(page), 'Open Popover')
  })
})
