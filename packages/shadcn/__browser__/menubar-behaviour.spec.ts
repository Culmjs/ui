import test from 'node:test'
import assert from 'node:assert/strict'
import { walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { STYLES } from '../src/styles/index.ts'
import { activeText, clickOn, focusIs, isOpen, pick, press, rect, until, wait, withBlocks } from './popup-behaviour.ts'

// shadcn.menubar on core's anchored popover layer (25052801), in every style: a real mouse and keyboard. `keys: arrows` is on each panel, not on the bar.
const panel = (m: string) => `[id$="b1.${m}panel"]`
const trigger = (m: string) => `[commandfor$="b1.${m}panel"]`
const bar = [{ block: 'shadcn.menubar', id: 'b1' }]
const longer = (root: Node) => walk(root, (n: Node) => { if (n.id.endsWith('.filenewincognitowindow') ) return; if (n.id.endsWith('.filenewtabt')) n.props!.label = 'New tab in a new window of the browser' })
const open = async (page: Parameters<typeof clickOn>[0], m: string) => { await clickOn(page, trigger(m)); await until(() => isOpen(page, panel(m)), `${m} opens`); await wait(300) }
const shut = (page: Parameters<typeof clickOn>[0], m: string, what: string) => until(async () => !(await isOpen(page, panel(m))), what)
/** the trigger is lit by the menu being open: the root's state is on, and with the pointer away and focus off it the trigger still has its open fill; a hover or a focus fill is not counted */
const lit = async (page: Parameters<typeof clickOn>[0], m: string) => {
  const on = await page.eval<boolean>(`document.querySelector('main > div > :nth-child(1)').getAttribute('data-s-${m}') === 'on'`)
  await page.hover(2, 2)
  const bg = await page.eval<string>(`(() => { const t = document.querySelector(${JSON.stringify(trigger(m))}); const f = document.activeElement; const keep = f === t; if (keep) t.blur(); const v = getComputedStyle(t).backgroundColor; if (keep) t.focus(); return v })()`)
  return on && bg !== 'rgba(0, 0, 0, 0)'
}

for (const style of STYLES) {
  test(`${style}: a click opens a menu 8 px under its trigger (4 px in from its left); Escape, a second click and a click outside close it, and focus returns`, { timeout: 120_000 }, async () => {
    await withBlocks(style, bar, { align: 'start' }, async (page) => {
      await open(page, 'file')
      const t = await rect(page, trigger('file')), p = await rect(page, panel('file'))
      assert.ok(Math.abs(p.y - (t.b + 8)) <= 1, `panel top ${p.y} is 8 px under the trigger bottom ${t.b}`)
      assert.ok(Math.abs(p.x - (t.x - 4)) <= 1, `panel left ${p.x} is 4 px left of the trigger ${t.x}`)
      await press(page, 'Escape')
      await shut(page, 'file', 'Escape closes')
      assert.ok(await focusIs(page, trigger('file')), 'focus is back on the trigger')
      await open(page, 'file')
      await clickOn(page, trigger('file'))
      await shut(page, 'file', 'a second click closes')
      await open(page, 'file')
      await page.click(700, 600)
      await shut(page, 'file', 'a click outside closes')
    })
  })

  test(`${style}: opening Edit closes File; the open trigger is lit only while its menu is open (not on load; clears on Escape, a click outside and another menu opening)`, { timeout: 120_000 }, async () => {
    await withBlocks(style, bar, { align: 'start' }, async (page) => {
      assert.equal(await lit(page, 'file'), false, 'not lit on load')
      await open(page, 'file')
      await until(() => lit(page, 'file'), 'File is lit while open')
      await open(page, 'edit')
      await shut(page, 'file', 'the first menu closed')
      await until(async () => !(await lit(page, 'file')), 'File clears when Edit opens')
      await until(() => lit(page, 'edit'), 'Edit is lit')
      await press(page, 'Escape')
      await until(async () => !(await lit(page, 'edit')), 'clears on Escape')
      await open(page, 'file')
      await page.click(700, 600)
      await until(async () => !(await lit(page, 'file')), 'clears on a click outside')
    })
  })

  test(`${style}: ArrowDown on a trigger enters its own menu, the arrow keys, Home and End move between its items and skip the disabled one, the bar itself has no arrow keys, and Enter acts and closes`, { timeout: 120_000 }, async () => {
    await withBlocks(style, bar, { align: 'start' }, async (page) => {
      await page.focusVisible(trigger('file'))
      await press(page, 'ArrowRight')
      assert.ok(await focusIs(page, trigger('file')), 'the bar does not move focus along it')
      await press(page, 'Enter')
      await until(() => isOpen(page, panel('file')), 'Enter opens File')
      await wait(300)
      await press(page, 'ArrowDown')
      assert.equal(await activeText(page), 'New Tab', 'ArrowDown goes into the File menu')
      await press(page, 'ArrowDown')
      assert.equal(await activeText(page), 'New Window')
      await press(page, 'ArrowDown')
      assert.equal(await activeText(page), 'Print...', 'the disabled item is passed over')
      await press(page, 'Home')
      assert.equal(await activeText(page), 'New Tab')
      await press(page, 'End')
      assert.equal(await activeText(page), 'Print...')
      assert.notEqual(await page.eval<string>(`getComputedStyle(document.activeElement.parentElement).backgroundColor`), 'rgba(0, 0, 0, 0)', 'the focused row is filled')
      await press(page, 'Enter')
      await shut(page, 'file', 'Enter on an item closes the menu')
      assert.ok(await focusIs(page, trigger('file')), 'focus is back on the trigger')
      await open(page, 'edit')
      await clickOn(page, await pick(page, panel('edit'), 'button', 'Copy'))
      await shut(page, 'edit', 'a click on an item closes the menu')
    })
  })

  test(`${style}: a long item label grows its row and stays clear of its shortcut`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [{ block: 'shadcn.menubar', id: 'b1', edit: longer }], { align: 'start', top: 40 }, async (page) => {
      await open(page, 'file')
      const k = await pick(page, panel('file'), 'button', 'New tab in a new window of the browser')
      const g = await page.eval<{ rowH: number; btnH: number; textRight: number; shortLeft: number; before: boolean }>(`(() => {
        const b = document.querySelector(${JSON.stringify(k)}), row = b.parentElement, s = b.nextElementSibling
        const rg = document.createRange(); rg.selectNodeContents(b)
        return { rowH: row.getBoundingClientRect().height, btnH: b.getBoundingClientRect().height, textRight: Math.max(...[...rg.getClientRects()].map((x) => x.right)), shortLeft: s.getBoundingClientRect().left, before: !!(b.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING) }
      })()`)
      assert.ok(g.rowH >= g.btnH - 0.5, 'the row holds its button')
      assert.ok(g.textRight <= g.shortLeft + 0.5, `the label ends (${g.textRight}) before the shortcut (${g.shortLeft})`)
      assert.ok(g.before, 'the item is read before its shortcut')
    })
  })

  test(`${style}: at 390 px the Edit menu at the right edge is whole; at the bottom of the window a menu flips up`, { timeout: 120_000 }, async () => {
    await withBlocks(style, bar, { width: 390, height: 700, align: 'end', padding: 8, top: 40 }, async (page) => {
      await open(page, 'edit')
      const p = await rect(page, panel('edit'))
      assert.ok(p.x >= 0 && p.r <= 390, `menu ${p.x}..${p.r} is inside 0..390`)
    })
    await withBlocks(style, bar, { width: 900, height: 420, align: 'start', top: 360 }, async (page) => {
      await open(page, 'edit')
      const t = await rect(page, trigger('edit')), p = await rect(page, panel('edit'))
      assert.ok(p.b <= t.y + 1 && p.y >= 0, `menu ${p.y}..${p.b} is above the trigger (${t.y}) and whole`)
    })
  })
}
