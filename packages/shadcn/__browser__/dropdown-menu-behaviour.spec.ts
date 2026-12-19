import test from 'node:test'
import assert from 'node:assert/strict'
import { activeText, clickOn, focusIs, isOpen, pick, press, rect, until, wait, withBlocks } from './popup-behaviour.ts'

// shadcn.dropdown-menu on core's anchored popover layer with `keys: "arrows"` (beta10 25052801): a real mouse and keyboard.
const panel = (n = 1) => `[id$="b${n}.panel"]`
const trigger = (n = 1) => `[commandfor$="b${n}.panel"]`
const sub = `[id$="b1.subpanel"]`
const menu = (look = 'default', id = 'b1') => ({ block: 'shadcn.dropdown-menu', look, id })
const open = async (page: Parameters<typeof clickOn>[0], n = 1) => { await clickOn(page, trigger(n)); await until(() => isOpen(page, panel(n)), 'the menu opens'); await wait(300) }

test('a click opens the menu 4 px under its trigger, Escape closes it and gives focus back, a click outside closes it', { timeout: 120_000 }, async () => {
  await withBlocks('new-york', [menu()], { align: 'start' }, async (page) => {
    await open(page)
    const t = await rect(page, trigger()), p = await rect(page, panel())
    assert.ok(Math.abs(p.y - (t.b + 4)) <= 1 && Math.abs(p.x - t.x) <= 1, `panel at ${p.x},${p.y}; trigger bottom ${t.b}`)
    assert.equal(p.w, 224)
    await press(page, 'Escape')
    await until(async () => !(await isOpen(page, panel())), 'Escape closes')
    assert.ok(await focusIs(page, trigger()), 'focus is back on the trigger')
    await open(page)
    await page.click(700, 600)
    await until(async () => !(await isOpen(page, panel())), 'a click outside closes')
  })
})

test('the arrow keys, Home and End move between the items, skip the disabled one and wrap; ArrowDown on the trigger enters the menu', { timeout: 120_000 }, async () => {
  await withBlocks('new-york', [menu()], { align: 'start' }, async (page) => {
    await page.focusVisible(trigger())
    await press(page, 'Enter')
    await until(() => isOpen(page, panel()), 'Enter on the trigger opens it')
    await wait(300)
    await press(page, 'ArrowDown')
    assert.equal(await activeText(page), 'Profile', 'ArrowDown on the trigger goes to the first item')
    await press(page, 'ArrowDown')
    assert.equal(await activeText(page), 'Billing')
    await press(page, 'ArrowUp')
    assert.equal(await activeText(page), 'Profile')
    await press(page, 'End')
    assert.equal(await activeText(page), 'Log out', 'End: the last item')
    await press(page, 'ArrowDown')
    assert.equal(await activeText(page), 'Profile', 'wraps')
    await press(page, 'Home')
    assert.equal(await activeText(page), 'Profile')
    // the disabled API button is passed over: from Support, ArrowDown reaches Log out
    const support = await pick(page, panel(), 'button', 'Support')
    await page.eval(`document.querySelector(${JSON.stringify(support)}).focus()`)
    await press(page, 'ArrowDown')
    assert.equal(await activeText(page), 'Log out')
    // the focused item's row is filled (the accent fill)
    const row = await page.eval<string>(`getComputedStyle(document.activeElement.parentElement).backgroundColor`)
    assert.notEqual(row, 'rgba(0, 0, 0, 0)', 'the focused row is filled')
  })
})

test('Enter and a click on an item close the menu and give focus back; a click on a row anywhere, the shortcut included, acts', { timeout: 120_000 }, async () => {
  await withBlocks('new-york', [menu()], { align: 'start' }, async (page) => {
    await open(page)
    await press(page, 'ArrowDown')
    await press(page, 'Enter')
    await until(async () => !(await isOpen(page, panel())), 'Enter on an item closes the menu')
    assert.ok(await focusIs(page, trigger()), 'focus is back on the trigger')
    await open(page)
    await clickOn(page, await pick(page, panel(), 'button', 'Billing'))
    await until(async () => !(await isOpen(page, panel())), 'a click on an item closes the menu')
    await open(page)
    // the far end of the row, over the shortcut text
    const r = await rect(page, await pick(page, panel(), 'button', 'Settings'))
    await page.click(r.r - 10, r.y + r.h / 2)
    await until(async () => !(await isOpen(page, panel())), 'a click over the shortcut acts too')
    await open(page)
    await clickOn(page, await pick(page, panel(), 'button', 'API'))
    await wait(200)
    assert.ok(await isOpen(page, panel()), 'a disabled item does nothing')
  })
})

test('a check item toggles and closes, a radio item chooses and closes', { timeout: 120_000 }, async () => {
  await withBlocks('new-york', [menu('checkboxes', 'b1'), menu('radio', 'b2')], { align: 'start', row: true }, async (page) => {
    // the indicator is the button's earlier sibling in its row
    const ind = (id: number, words: string) => page.eval<boolean>(`(() => { const b = [...document.querySelector(${JSON.stringify(panel(id))}).querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(words)}); const i = b.previousElementSibling; const r = i.getBoundingClientRect(); return getComputedStyle(i).display !== 'none' && r.width > 0 })()`)
    await open(page, 1)
    assert.equal(await ind(1, 'Status Bar'), true, 'Status Bar starts checked')
    assert.equal(await ind(1, 'Panel'), false)
    await clickOn(page, await pick(page, panel(1), 'button', 'Panel'))
    await until(async () => !(await isOpen(page, panel(1))), 'a check item closes the menu')
    await open(page, 1)
    assert.equal(await ind(1, 'Panel'), true, 'Panel is checked now')
    await clickOn(page, await pick(page, panel(1), 'button', 'Status Bar'))
    await until(async () => !(await isOpen(page, panel(1))), 'closes')
    await open(page, 1)
    assert.equal(await ind(1, 'Status Bar'), false, 'Status Bar is unchecked now')
    await press(page, 'Escape')
    await open(page, 2)
    assert.equal(await ind(2, 'Bottom'), true)
    assert.equal(await ind(2, 'Top'), false)
    await clickOn(page, await pick(page, panel(2), 'button', 'Top'))
    await until(async () => !(await isOpen(page, panel(2))), 'a radio item closes the menu')
    await open(page, 2)
    assert.equal(await ind(2, 'Top'), true, 'Top is chosen')
    assert.equal(await ind(2, 'Bottom'), false, 'and Bottom is not')
  })
})

test('the submenu opens at its trigger on a click or Enter, and an item in it closes the whole menu', { timeout: 120_000 }, async () => {
  await withBlocks('new-york', [menu()], { align: 'start', top: 40 }, async (page) => {
    await open(page)
    const st = await pick(page, panel(), 'button', 'Invite users')
    assert.equal(await isOpen(page, sub), false)
    await clickOn(page, st)
    await until(() => isOpen(page, sub), 'a click opens the submenu')
    await wait(300)
    const s = await rect(page, sub), t = await rect(page, st)
    assert.ok(s.x >= t.r - 12, `the submenu (${s.x}) is at the sub-trigger's end (${t.r})`)
    assert.ok(await isOpen(page, panel()), 'the menu stays open')
    await press(page, 'Escape')
    await until(async () => !(await isOpen(page, sub)), 'Escape closes the submenu first')
    assert.ok(await isOpen(page, panel()), 'and the menu is still open')
    await page.eval(`document.querySelector(${JSON.stringify(st)}).focus()`)
    await press(page, 'Enter')
    await until(() => isOpen(page, sub), 'Enter opens the submenu')
    await wait(300)
    await clickOn(page, await pick(page, sub, 'button', 'Email'))
    await until(async () => !(await isOpen(page, panel())) && !(await isOpen(page, sub)), 'an item of the submenu closes both')
  })
})

test('two menus on one page: opening the second closes the first; at 390 px a trigger at the right edge opens a whole menu, and at the bottom of the window it flips up', { timeout: 120_000 }, async () => {
  await withBlocks('new-york', [menu('default', 'b1'), menu('default', 'b2')], { width: 900, align: 'start', row: true }, async (page) => {
    await open(page, 1)
    await open(page, 2)
    assert.equal(await isOpen(page, panel(1)), false, 'the first closed')
  })
  await withBlocks('new-york', [menu()], { width: 390, height: 700, align: 'end', padding: 8, top: 40 }, async (page) => {
    await open(page)
    const p = await rect(page, panel())
    assert.ok(p.x >= 0 && p.r <= 390, `menu ${p.x}..${p.r} is inside 0..390`)
    await clickOn(page, await pick(page, panel(), 'button', 'Invite users'))
    await until(() => isOpen(page, sub), 'the submenu opens at 390 px')
    await wait(300)
    const s = await rect(page, sub)
    assert.ok(s.x >= 0 && s.r <= 390, `submenu ${s.x}..${s.r} is inside 0..390`)
  })
  await withBlocks('new-york', [menu('checkboxes')], { width: 900, height: 520, align: 'start', top: 400 }, async (page) => {
    await open(page)
    const t = await rect(page, trigger()), p = await rect(page, panel())
    assert.ok(p.b <= t.y + 1 && p.y >= 0, `menu ${p.y}..${p.b} is above the trigger (${t.y}) and whole`)
  })
})
