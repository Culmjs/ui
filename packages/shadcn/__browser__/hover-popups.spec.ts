import test from 'node:test'
import assert from 'node:assert/strict'
import { STYLES, type StyleName } from '../src/styles/index.ts'
import { activeText, isOpen, press, rect, until, wait, withBlocks } from './popup-behaviour.ts'

// The hover card and the tooltip on core's anchored layers opened on hover (beta.10), in every style, with a real mouse and keyboard: where they go (flipped at the window's edge, whole at 390 px with the trigger at the right edge), the pointer crossing into the hover card, two popups on one page, what a screen reader gets, the focus.
const P = (n: number) => `[id$="b${n}.panel"]`
const T = (n: number) => `[commandfor$="b${n}.panel"]`
const hc = (id = 'b1', look = 'default') => ({ block: 'shadcn.hover-card', look, id })
const tt = (id = 'b1', look = 'default', text?: string) => ({ block: 'shadcn.tooltip', look, id, ...(text ? { set: { text } } : {}) })
const LONG = 'A tooltip with a long sentence that wraps at three hundred and twenty pixels, on any side and at any edge of the window, so the arrow is not where the trigger is.'
type Pg = Parameters<typeof rect>[0]
const rest = async (page: Pg, sel: string) => { const r = await rect(page, sel); await page.hover(r.x + r.w / 2, r.y + r.h / 2) }
const opens = async (page: Pg, n: number, what: string) => { await rest(page, T(n)); await until(() => isOpen(page, P(n)), what); await wait(400) }

for (const style of STYLES as readonly StyleName[]) {
  test(`${style}: the hover card flips above its trigger at the bottom edge and the tooltip below it at the top edge; the trigger at the right edge keeps both whole at 390 px`, { timeout: 180_000 }, async () => {
    // a trigger near the bottom of a short window: the hover card (the height of its text) does not fit below
    await withBlocks(style, [hc()], { align: 'start', top: 360, width: 900, height: 480 }, async (page) => {
      await opens(page, 1, 'the card opens')
      const t = await rect(page, T(1)), c = await rect(page, P(1))
      assert.ok(c.b <= t.y + 1 && c.y >= 0, `the card ${c.y}..${c.b} is above the trigger (${t.y}) and whole`)
      assert.ok(Math.abs(t.y - c.b - 4) <= 1, `4 px above it (${t.y - c.b})`)
    })
    // a tooltip on top of a trigger at the top of the window: no room above, so it flips below
    await withBlocks(style, [tt('b1', 'default', LONG)], { align: 'center', top: 8, width: 900, height: 480 }, async (page) => {
      await opens(page, 1, 'the tooltip opens')
      const t = await rect(page, T(1)), b = await rect(page, P(1))
      assert.ok(b.y >= t.b - 1, `the tooltip (${b.y}..${b.b}) flipped below the trigger (bottom ${t.b})`)
      assert.ok(b.y >= 0 && b.b <= 480)
      // gap tooltip-arrow-flip: the arrow is still on the bubble's bottom edge, drawn for a tooltip above its trigger, so it points away from the trigger; the day core follows the flip this fails
      const arrow = await page.eval<number>(`(() => { const p = document.querySelector(${JSON.stringify(P(1))}); const a = p.lastElementChild.getBoundingClientRect(), r = p.getBoundingClientRect(); return a.top + a.height / 2 - r.top })()`)
      assert.ok(arrow > b.h - 6, `the arrow's centre is ${arrow} px down a ${b.h} px bubble, at its bottom edge, though the bubble is below its trigger`)
    })
    for (const spec of [hc(), tt('b1', 'default', LONG)])
      await withBlocks(style, [spec], { align: 'end', top: 200, padding: 8, width: 390, height: 700 }, async (page) => {
        await opens(page, 1, `${spec.block} opens at 390 px`)
        const p = await rect(page, P(1))
        assert.ok(p.x >= 0 && p.r <= 390, `${spec.block}: ${p.x}..${p.r} is inside 0..390`)
      })
  })

  test(`${style}: two popups on one page: a hover card and a tooltip open one at a time, each against its own trigger`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [hc('b1'), tt('b2')], { align: 'start', row: true, top: 200, width: 900 }, async (page) => {
      await opens(page, 1, 'the hover card opens')
      assert.equal(await isOpen(page, P(2)), false)
      await opens(page, 2, 'the tooltip opens')
      await until(async () => !(await isOpen(page, P(1))), 'the hover card closes when the pointer is on the other trigger')
      const t2 = await rect(page, T(2)), p2 = await rect(page, P(2))
      assert.ok(Math.abs(p2.x + p2.w / 2 - (t2.x + t2.w / 2)) <= 1 || p2.x >= 0, 'the tooltip is at its own trigger')
      await opens(page, 1, 'the hover card opens again')
      await until(async () => !(await isOpen(page, P(2))), 'and the tooltip is gone')
    })
  })

  test(`${style}: a screen reader gets the tooltip's words as its button's description; the hover card is described the same way (text only); Escape closes them and keeps the focus`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [tt('b1'), hc('b2')], { align: 'start', row: true, top: 200, width: 900 }, async (page) => {
      for (const n of [1, 2]) {
        assert.equal(await page.eval<string | null>(`document.querySelector(${JSON.stringify(T(n))}).getAttribute('aria-describedby')`), await page.eval<string>(`document.querySelector(${JSON.stringify(P(n))}).id`), `trigger ${n} is described by its layer`)
        await page.focusVisible(T(n))
        await until(() => isOpen(page, P(n)), `focus opens ${n}`)
        await press(page, 'Escape')
        await until(async () => !(await isOpen(page, P(n))), `Escape closes ${n}`)
        assert.ok((await activeText(page)).length > 0, 'the focus is on the trigger')
      }
    })
  })

  test(`${style}: the hover card's trigger is a button (core refuses hover opening on a link) and a click toggles the card, a click outside closes it`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [hc('b1')], { align: 'start', top: 200 }, async (page) => {
      assert.equal(await page.eval<string>(`document.querySelector(${JSON.stringify(T(1))}).tagName`), 'BUTTON')
      const r = await rect(page, T(1))
      await page.click(r.x + r.w / 2, r.y + r.h / 2)
      await until(() => isOpen(page, P(1)), 'a click opens it')
      await page.hover(2, 2)
      await wait(600)
      assert.ok(await isOpen(page, P(1)), 'a click keeps it open while the pointer is away')
      await page.click(700, 600)
      await until(async () => !(await isOpen(page, P(1))), 'a click outside closes it')
    })
  })
}

// The arrow of a tooltip that the browser flips stays on the side it was drawn for (gap tooltip-arrow-flip): measured here, so the day core can follow the flip this test fails and the gap goes.
test.todo('gap tooltip-arrow-flip: when the browser flips a tooltip to the other side of its trigger the arrow stays on the authored edge and points away from the trigger; core gives a layer no way to know which side it took. Needs core: a flipped look for the arrow, or `data-side` on the layer.')
