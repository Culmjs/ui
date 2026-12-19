import test from 'node:test'
import assert from 'node:assert/strict'
import { walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { STYLES, type StyleName } from '../src/styles/index.ts'
import { openFilled, activeText, clickOn, closesOnChoice, focusIs, isOpen, pick, press, rect, until, wait, withBlocks } from './popup-behaviour.ts'

// shadcn.dropdown-menu on core's anchored popover layer with `keys: "arrows"` (beta10 25052801), in every style: a real mouse and keyboard.
const panel = (n = 1) => `[id$="b${n}.panel"]`
const trigger = (n = 1) => `[commandfor$="b${n}.panel"]`
const sub = `[id$="b1.subpanel"]`
const menu = (look = 'default', id = 'b1', edit?: (root: Node) => void) => ({ block: 'shadcn.dropdown-menu', look, id, ...(edit ? { edit } : {}) })
const open = async (page: Parameters<typeof clickOn>[0], n = 1) => { await clickOn(page, trigger(n)); await until(() => isOpen(page, panel(n)), 'the menu opens'); await wait(300) }
const shut = (page: Parameters<typeof clickOn>[0], n: number, what: string) => until(async () => !(await isOpen(page, panel(n))), what)
const filled = (page: Parameters<typeof clickOn>[0], n: number) => openFilled(page, trigger(n))
/** the indicator of a check or radio item is the button's earlier sibling in its row */
const ind = (page: Parameters<typeof clickOn>[0], id: number, words: string) => page.eval<boolean>(`(() => { const b = [...document.querySelector(${JSON.stringify(panel(id))}).querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(words)}); const i = b.previousElementSibling; const r = i.getBoundingClientRect(); return getComputedStyle(i).display !== 'none' && r.width > 0 })()`)
/** the buttons of the open menu and submenu whose row or own box is filled: the lit rows */
const lit = (page: Parameters<typeof clickOn>[0]) => page.eval<string[]>(`[...document.querySelectorAll(${JSON.stringify(panel() + ' button, ' + sub + ' button')})].filter((b) => getComputedStyle(b.parentElement).backgroundColor !== 'rgba(0, 0, 0, 0)' || getComputedStyle(b).backgroundColor !== 'rgba(0, 0, 0, 0)').map((b) => b.textContent.trim())`)
const longer = (root: Node) => walk(root, (n: Node) => {
  if (n.id.endsWith('.tkeyboardshortcuts')) n.props!.label = 'Keyboard shortcuts and more commands'
  if (n.id.endsWith('.temail')) n.props!.label = 'Send an invitation by email message'
})

for (const style of STYLES as readonly StyleName[]) {
  test(`${style}: a click opens the menu 4 px under its trigger, Escape closes it and gives focus back, a click outside closes it`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [menu()], { align: 'start' }, async (page) => {
      await open(page)
      const t = await rect(page, trigger()), p = await rect(page, panel())
      assert.ok(Math.abs(p.y - (t.b + 4)) <= 1 && Math.abs(p.x - t.x) <= 1, `panel at ${p.x},${p.y}; trigger bottom ${t.b}`)
      assert.equal(p.w, 224)
      await press(page, 'Escape')
      await shut(page, 1, 'Escape closes')
      assert.ok(await focusIs(page, trigger()), 'focus is back on the trigger')
      await open(page)
      await page.click(700, 600)
      await shut(page, 1, 'a click outside closes')
    })
  })

  test(`${style}: the arrow keys, Home and End move between the items, skip the disabled one and wrap; the focused row and the row under the pointer are filled`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [menu()], { align: 'start' }, async (page) => {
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
      const support = await pick(page, panel(), 'button', 'Support')
      await page.eval(`document.querySelector(${JSON.stringify(support)}).focus()`)
      await press(page, 'ArrowDown')
      assert.equal(await activeText(page), 'Log out', 'the disabled API button is passed over')
      assert.notEqual(await page.eval<string>(`getComputedStyle(document.activeElement.parentElement).backgroundColor`), 'rgba(0, 0, 0, 0)', 'the focused row is filled')
      // the row under the pointer is filled, and a disabled one is not
      const billing = await pick(page, panel(), 'button', 'Billing', 'h')
      const row = (sel: string) => page.eval<string>(`getComputedStyle(document.querySelector(${JSON.stringify(sel)}).parentElement).backgroundColor`)
      const rest = await row(billing)
      const r = await rect(page, billing)
      await page.hover(r.x + 30, r.y + r.h / 2)
      await wait(300)
      assert.notEqual(await row(billing), rest, 'the row under the pointer is filled')
      const api = await pick(page, panel(), 'button', 'API', 'a')
      const ar = await rect(page, api)
      await page.hover(ar.x + 30, ar.y + ar.h / 2)
      await wait(300)
      assert.equal(await row(api), 'rgba(0, 0, 0, 0)', 'a disabled row is not filled')
    })
  })

  test(`${style}: Enter and a click on an item close the menu and give focus back; a click over the shortcut acts too; a disabled item does nothing`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [menu()], { align: 'start' }, async (page) => {
      await open(page)
      await press(page, 'ArrowDown')
      await press(page, 'Enter')
      await shut(page, 1, 'Enter on an item closes the menu')
      assert.ok(await focusIs(page, trigger()), 'focus is back on the trigger')
      await open(page)
      await clickOn(page, await pick(page, panel(), 'button', 'Billing'))
      await shut(page, 1, 'a click on an item closes the menu')
      await open(page)
      const r = await rect(page, await pick(page, panel(), 'button', 'Settings'))
      await page.click(r.r - 10, r.y + r.h / 2)
      await shut(page, 1, 'a click over the shortcut acts too')
      await open(page)
      await clickOn(page, await pick(page, panel(), 'button', 'API'))
      await wait(200)
      assert.ok(await isOpen(page, panel()), 'a disabled item does nothing')
    })
  })

  test(`${style}: a long label grows its row and stays clear of the shortcut and the next row; the item comes before its shortcut`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [menu('default', 'b1', longer)], { align: 'start', top: 40 }, async (page) => {
      await open(page)
      const k = await pick(page, panel(), 'button', 'Keyboard shortcuts and more commands')
      const g = await page.eval<{ rowH: number; btnH: number; textRight: number; shortLeft: number; nextTop: number; rowBottom: number; before: boolean }>(`(() => {
        const b = document.querySelector(${JSON.stringify(k)}), row = b.parentElement, s = b.nextElementSibling, next = row.nextElementSibling
        const rg = document.createRange(); rg.selectNodeContents(b)
        const lines = [...rg.getClientRects()]
        return { rowH: row.getBoundingClientRect().height, btnH: b.getBoundingClientRect().height, textRight: Math.max(...lines.map((x) => x.right)), shortLeft: s.getBoundingClientRect().left, nextTop: next.getBoundingClientRect().top, rowBottom: row.getBoundingClientRect().bottom, before: !!(b.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING) }
      })()`)
      assert.ok(g.rowH >= g.btnH - 0.5, `the row (${g.rowH}) holds its button (${g.btnH})`)
      assert.ok(g.rowH > 32, `the long label made the row taller (${g.rowH})`)
      assert.ok(g.textRight <= g.shortLeft + 0.5, `the label ends (${g.textRight}) before the shortcut starts (${g.shortLeft})`)
      assert.ok(g.rowBottom <= g.nextTop + 0.5, 'the row does not run into the next one')
      assert.ok(g.before, 'a screen reader reads the item, then its shortcut')
      // the submenu grows with its words and keeps its rows apart
      await clickOn(page, await pick(page, panel(), 'button', 'Invite users'))
      await until(() => isOpen(page, sub), 'the submenu opens')
      await wait(300)
      const s = await page.eval<{ w: number; rows: { top: number; bottom: number; btnBottom: number }[] }>(`(() => { const p = document.querySelector(${JSON.stringify(sub)}); return { w: p.getBoundingClientRect().width, rows: [...p.querySelectorAll('button')].map((b) => ({ top: b.parentElement.getBoundingClientRect().top, bottom: b.parentElement.getBoundingClientRect().bottom, btnBottom: b.getBoundingClientRect().bottom })) } })()`)
      assert.ok(s.w > 100, `the submenu grew with its words (${s.w})`)
      for (const [i, r] of s.rows.entries()) {
        assert.ok(r.btnBottom <= r.bottom + 0.5, `submenu row ${i} holds its button`)
        if (i) assert.ok(r.top >= s.rows[i - 1].bottom - 0.5, `submenu row ${i} starts below the one before`)
      }
    })
  })

  test(`${style}: a check item toggles and a radio item chooses; ${closesOnChoice(style) ? 'New York closes the menu on both (Radix)' : 'the menu stays open (Base)'}; no false "expanded" is announced`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [menu('checkboxes', 'b1'), menu('radio', 'b2')], { align: 'start', row: true }, async (page) => {
      const after = async (n: number, what: string) => {
        if (closesOnChoice(style)) { await shut(page, n, `${what} closes the menu`); await open(page, n) }
        else { await wait(300); assert.ok(await isOpen(page, panel(n)), `${what} leaves the menu open`) }
      }
      await open(page, 1)
      assert.equal(await ind(page, 1, 'Status Bar'), true, 'Status Bar starts checked')
      assert.equal(await ind(page, 1, 'Panel'), false)
      await clickOn(page, await pick(page, panel(1), 'button', 'Panel'))
      await after(1, 'a check item')
      assert.equal(await ind(page, 1, 'Panel'), true, 'Panel is checked now')
      await clickOn(page, await pick(page, panel(1), 'button', 'Status Bar'))
      await after(1, 'a check item')
      assert.equal(await ind(page, 1, 'Status Bar'), false, 'Status Bar is unchecked now')
      assert.equal(await attrOf(page, await pick(page, panel(1), 'button', 'Panel')), null, 'a check item is not announced as expanded')
      await press(page, 'Escape')
      await shut(page, 1, 'Escape closes')
      await open(page, 2)
      assert.equal(await ind(page, 2, 'Bottom'), true)
      assert.equal(await ind(page, 2, 'Top'), false)
      await clickOn(page, await pick(page, panel(2), 'button', 'Top'))
      await after(2, 'a radio item')
      assert.equal(await ind(page, 2, 'Top'), true, 'Top is chosen')
      assert.equal(await ind(page, 2, 'Bottom'), false, 'and Bottom is not')
    })
  })

  test(`${style}: the submenu opens at its trigger on a click or Enter, Escape closes it first, and an item in it closes the whole menu`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [menu()], { align: 'start', top: 40 }, async (page) => {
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

  test(`${style}: the submenu opens when the pointer rests on its trigger, stays open on the way in (a diagonal path), keeps its trigger lit and has one lit row of its own; leaving for another row closes it`, { timeout: 180_000 }, async () => {
    await withBlocks(style, [menu()], { align: 'start', top: 40 }, async (page) => {
      await open(page)
      const st = await pick(page, panel(), 'button', 'Invite users')
      const r = await rect(page, st)
      for (let y = r.y - 60; y <= r.y + r.h / 2; y += 8) { await page.hover(r.x + 40, y); await wait(16) }
      await until(() => isOpen(page, sub), 'resting on the sub-trigger opens the submenu')
      assert.deepEqual(await lit(page), ['Invite users'], 'the sub-trigger is lit')
      const s = await rect(page, sub)
      for (let i = 1; i <= 12; i++) { await page.hover(r.x + 40 + (s.x + 20 - (r.x + 40)) * i / 12, r.y + r.h / 2 + (10 * i) / 12); await wait(16) }
      await wait(450)
      assert.ok(await isOpen(page, sub), 'the submenu stays open while the pointer crosses into it')
      const msg = await rect(page, await pick(page, sub, 'button', 'Message', 'm'))
      await page.hover(msg.x + 10, msg.y + msg.h / 2)
      await wait(250)
      assert.deepEqual(await lit(page), ['Invite users', 'Message'], 'the sub-trigger stays lit and one submenu row is lit')
      const team = await rect(page, await pick(page, panel(), 'button', 'Team', 't'))
      await page.hover(team.x + 10, team.y + team.h / 2)
      await until(async () => !(await isOpen(page, sub)), 'moving to another row closes the submenu')
      assert.deepEqual(await lit(page), ['Team'], 'one row is lit')
    })
  })

  test(`${style}: ArrowRight on the sub-trigger opens the submenu and goes to its first item; ArrowLeft and Escape give the focus back to the sub-trigger and the menu stays open`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [menu()], { align: 'start', top: 40 }, async (page) => {
      await open(page)
      await page.hover(2, 2)
      for (let i = 0; i < 6; i++) await press(page, 'ArrowDown')
      assert.equal(await activeText(page), 'Invite users')
      await press(page, 'ArrowRight')
      await until(() => isOpen(page, sub), 'ArrowRight opens the submenu')
      assert.equal(await activeText(page), 'Email', 'and goes to its first item')
      await press(page, 'ArrowDown')
      assert.equal(await activeText(page), 'Message')
      await press(page, 'ArrowLeft')
      await until(async () => !(await isOpen(page, sub)), 'ArrowLeft closes it')
      await wait(150)
      assert.equal(await activeText(page), 'Invite users', 'and returns to the sub-trigger')
      assert.ok(await isOpen(page, panel()))
      await press(page, 'ArrowRight')
      await until(() => isOpen(page, sub), 'opens again')
      await press(page, 'Escape')
      await until(async () => !(await isOpen(page, sub)), 'Escape closes the submenu first')
      await wait(150)
      assert.equal(await activeText(page), 'Invite users', 'focus is back on the sub-trigger, not on the page')
      assert.ok(await isOpen(page, panel()), 'and the menu is still open')
    })
  })

  test(`${style}: one row is lit: the pointer moves the focus, so the pointer's row and the keyboard's row are the same, and an arrow key moves the lit row from where the pointer rests`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [menu()], { align: 'start', top: 40 }, async (page) => {
      await open(page)
      const billing = await rect(page, await pick(page, panel(), 'button', 'Billing', 'b'))
      await page.hover(billing.x + 30, billing.y + billing.h / 2)
      await wait(250)
      assert.deepEqual(await lit(page), ['Billing'], 'the pointer lights its row (and focuses it)')
      assert.equal(await activeText(page), 'Billing')
      await press(page, 'ArrowDown')
      await wait(250)
      assert.equal(await activeText(page), 'Settings')
      assert.deepEqual(await lit(page), ['Settings'], 'one row is lit, not the resting pointer\'s row as well')
      const api = await rect(page, await pick(page, panel(), 'button', 'API', 'a'))
      await page.hover(api.x + 30, api.y + api.h / 2)
      await wait(250)
      assert.deepEqual(await lit(page), ['Settings'], 'a disabled row takes neither the focus nor the fill')
    })
  })

  test(`${style}: two menus on one page: opening the second closes the first; at 390 px a trigger at the right edge opens a whole menu and a whole submenu; at the bottom of the window it flips up`, { timeout: 180_000 }, async () => {
    await withBlocks(style, [menu('default', 'b1'), menu('default', 'b2')], { width: 900, align: 'start', row: true }, async (page) => {
      await open(page, 1)
      await open(page, 2)
      assert.equal(await isOpen(page, panel(1)), false, 'the first closed')
    })
    await withBlocks(style, [menu()], { width: 390, height: 700, align: 'end', padding: 8, top: 40 }, async (page) => {
      await open(page)
      const p = await rect(page, panel())
      assert.ok(p.x >= 0 && p.r <= 390, `menu ${p.x}..${p.r} is inside 0..390`)
      await clickOn(page, await pick(page, panel(), 'button', 'Invite users'))
      await until(() => isOpen(page, sub), 'the submenu opens at 390 px')
      await wait(300)
      const s = await rect(page, sub)
      assert.ok(s.x >= 0 && s.r <= 390, `submenu ${s.x}..${s.r} is inside 0..390`)
    })
    await withBlocks(style, [menu('checkboxes')], { width: 900, height: 520, align: 'start', top: 400 }, async (page) => {
      await open(page)
      const t = await rect(page, trigger()), p = await rect(page, panel())
      assert.ok(p.b <= t.y + 1 && p.y >= 0, `menu ${p.y}..${p.b} is above the trigger (${t.y}) and whole`)
    })
  })

  if (style !== 'new-york')
    test(`${style}: the trigger is filled while the menu is open: not on load, and it clears on Escape, a click outside, a second click, an item and another menu opening`, { timeout: 120_000 }, async () => {
      await withBlocks(style, [menu('default', 'b1'), menu('default', 'b2')], { width: 900, align: 'start', row: true }, async (page) => {
        assert.equal(await filled(page, 1), false, 'not set on load')
        const off = (n: number, what: string) => until(async () => !(await filled(page, n)), `the fill clears on ${what}`)
        await clickOn(page, trigger(1)); await until(() => filled(page, 1), 'the fill shows when it opens')
        await press(page, 'Escape'); await off(1, 'Escape')
        await clickOn(page, trigger(1)); await until(() => filled(page, 1), 'again')
        await page.click(450, 700); await off(1, 'a click outside')
        await clickOn(page, trigger(1)); await until(() => filled(page, 1), 'again')
        await clickOn(page, trigger(1)); await off(1, 'a second click')
        await clickOn(page, trigger(1)); await until(() => filled(page, 1), 'again')
        await clickOn(page, await pick(page, panel(1), 'button', 'Billing')); await off(1, 'an item')
        await clickOn(page, trigger(1)); await until(() => filled(page, 1), 'again')
        await clickOn(page, trigger(2)); await until(() => filled(page, 2), 'the second menu fills its own trigger')
        await off(1, 'another menu opening')
      })
    })
}

const attrOf = (page: Parameters<typeof clickOn>[0], sel: string) => page.eval<string | null>(`document.querySelector(${JSON.stringify(sel)}).getAttribute('aria-expanded')`)
