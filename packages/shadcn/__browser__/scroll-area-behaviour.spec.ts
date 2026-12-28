import test from 'node:test'
import assert from 'node:assert/strict'
import { STYLES, type StyleName } from '../src/styles/index.ts'
import { mounted, press, rect, until, wait, withBlocks } from './popup-behaviour.ts'
import type { Page } from '@culmjs/ui-base'
import type { Node } from '@culmjs/core'

// shadcn.scroll-area in a real Chrome, its island running: the thumb's size and place (measured on shadcn's page: 42 px at the top of the 50 tags), a drag, a press on the track, the keys, and no script.
const view = 'section[aria-labelledby$="b1.title"]'
const bar = '[data-i]:has([id$="b1.thumby"])'
const barx = '[data-i]:has([id$="b1.thumbx"])'
const thumb = '[id$="b1.thumby"]'
const thumbx = '[id$="b1.thumbx"]'
const $ = (s: string) => `document.querySelector(${JSON.stringify(s)})`
const area = (look = 'vertical') => [{ block: 'shadcn.scroll-area', look, id: 'b1' }]
const run = (style: StyleName, look: string, f: (page: Page) => Promise<void>, o: { script?: boolean; rtl?: boolean; edit?: (root: Node) => void } = {}) =>
  withBlocks(style, [{ ...area(look)[0]!, ...(o.edit ? { edit: o.edit } : {}) }], { align: 'start', rtl: o.rtl ?? false, ...(o.script === false ? {} : { html: mounted('scrollbar') }) }, f)
/** where the content stands: the box and its first and last line */
const places = async (page: Page) => [await rect(page, view), await rect(page, `${view} [id$=".title"]`), await rect(page, `${view} p:nth-of-type(3)`)]
const num = (page: Page, expr: string) => page.eval<number>(`${$(view)}.${expr}`)
/** how far the thumb is from the track's two ends */
const ends = async (page: Page, x = false) => { const b = await rect(page, x ? barx : bar), t = await rect(page, x ? thumbx : thumb); return x ? [t.x - b.x, b.r - t.r, t.w] : [t.y - b.y, b.b - t.b, t.h] }
const near = (got: number, want: number) => assert.ok(Math.abs(got - want) < 1, `${got} is not ${want}`)
/** a mouse drag, held until the end */
const drag = async (page: Page, x: number, y: number, dx: number, dy: number) => {
  const at = (type: string, px: number, py: number) => page.send('Input.dispatchMouseEvent', { type, x: px, y: py, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
  await at('mousePressed', x, y)
  await at('mouseMoved', x + dx, y + dy)
  await at('mouseReleased', x + dx, y + dy)
  await wait(100)
}
const shown = (page: Page) => page.eval<string>(`getComputedStyle(${$(bar)}).opacity`)

for (const style of STYLES as readonly StyleName[]) {
  test(`${style}: the thumb is as long as the part in view, follows the scroll, drags and pages`, { timeout: 120_000 }, async () => {
    await run(style, 'vertical', async (page) => {
      const client = await num(page, 'clientHeight'), scroll = await num(page, 'scrollHeight')
      let [top, , size] = await ends(page)
      near(top!, 1)
      near(size!, (284 * client) / scroll)
      await page.eval(`${$(view)}.scrollTop = 1e6`)
      await wait(100)
      near((await ends(page))[1]!, 1)
      await page.eval(`${$(view)}.scrollTop = 0`)
      await wait(100)
      const t = await rect(page, thumb)
      await page.hover(t.x + 3, t.y + 10)
      await drag(page, t.x + 3, t.y + 10, 0, 100)
      near(await num(page, 'scrollTop'), (100 / (284 - size!)) * (scroll - client))
      // a press low on the track brings the thumb's middle there
      const b = await rect(page, bar)
      await page.click(b.x + 5, b.y + 250)
      await wait(100)
      const moved = await rect(page, thumb)
      near(moved.y + moved.h / 2, b.y + 250)
    })
  })

  test(`${style}: the horizontal thumb drags, and the arrow keys still scroll the box`, { timeout: 120_000 }, async () => {
    await run(style, 'horizontal', async (page) => {
      const t = await rect(page, thumbx)
      await page.hover(t.x + 10, t.y + 3)
      await drag(page, t.x + 10, t.y + 3, 1000, 0)
      near(await num(page, 'scrollLeft'), await num(page, `scrollWidth - ${$(view)}.clientWidth`))
      near((await ends(page, true))[1]!, 1)
      await page.eval(`${$(view)}.scrollLeft = 0`)
      await page.focusVisible(view)
      await press(page, 'ArrowRight')
      await until(async () => (await num(page, 'scrollLeft')) > 0, 'the arrow scrolls')
    })
  })

  // the default look follows the site's direction; the rtl look is at the left on both
  for (const [look, rtl, side] of [['vertical', false, 'right'], ['vertical', true, 'left'], ['rtl', false, 'left'], ['rtl', true, 'left']] as const)
    test(`${style}: the ${look} look on a ${rtl ? 'right-to-left' : 'left-to-right'} site has its thumb at the ${side}`, { timeout: 120_000 }, async () => {
      await run(style, look, async (page) => {
        const v = await rect(page, view), t = await rect(page, thumb), title = await rect(page, `${view} [id$=".title"]`)
        near(side === 'left' ? t.x - v.x : v.r - t.r, 1)
        near(t.w, 7)
        // the words start at the right wherever they read from the right
        const right = look === 'rtl' || rtl
        near(await page.eval<number>(`(() => { const e = ${$(`${view} [id$=".title"]`)}, r = document.createRange(); r.selectNodeContents(e); const w = r.getBoundingClientRect(), b = e.getBoundingClientRect(); return ${right} ? b.right - w.right : w.left - b.left })()`), 0)
        assert.ok(title.w > 0)
      }, { rtl })
    })

  test(`${style}: on a right-to-left site the horizontal thumb starts at the right and drags leftwards`, { timeout: 120_000 }, async () => {
    await run(style, 'horizontal', async (page) => {
      near((await ends(page, true))[1]!, 1)
      const t = await rect(page, thumbx)
      await page.hover(t.x + 10, t.y + 3)
      await drag(page, t.x + 10, t.y + 3, -50, 0)
      assert.ok((await num(page, 'scrollLeft')) < 0, 'scrolled towards the left')
      near((await ends(page, true))[1]!, 51)
    }, { rtl: true })
  })

  test(`${style}: nothing moves when the script starts`, { timeout: 120_000 }, async () => {
    let before: unknown
    await run(style, 'vertical', async (page) => { before = await places(page) }, { script: false })
    await run(style, 'vertical', async (page) => { assert.deepEqual(await places(page), before) })
  })

  test(`${style}: with a site's own few lines there is nothing to scroll and no track`, { timeout: 120_000 }, async () => {
    await run(style, 'vertical', async (page) => {
      assert.equal(await page.eval(`getComputedStyle(${$(bar)}).display`), 'none')
    }, { edit: (root) => { const list = root.children![0]!.children![0]!; list.children = list.children!.slice(0, 5) } })
  })

  test(`${style}: without script no bar is drawn, and Tab reaches the box, which has a name and scrolls by key`, { timeout: 120_000 }, async () => {
    await run(style, 'vertical', async (page) => {
      assert.deepEqual(await page.eval(`[getComputedStyle(${$(bar)}).display, getComputedStyle(${$(view)}).scrollbarWidth, ${$(view)}.offsetWidth - ${$(view)}.clientWidth]`), ['none', 'none', 0])
      await press(page, 'Tab')
      assert.equal(await page.eval(`document.activeElement === ${$(view)} && document.getElementById(document.activeElement.getAttribute('aria-labelledby')).textContent`), 'Tags')
      await press(page, 'ArrowDown')
      await until(async () => (await num(page, 'scrollTop')) > 0, 'the arrow scrolls')
    }, { script: false })
  })
  test(`${style}: ${style === 'new-york' ? 'the thumb shows under the pointer and goes 600 ms after it leaves' : 'the thumb is always shown'}`, { timeout: 120_000 }, async () => {
    await run(style, 'vertical', async (page) => {
      if (style !== 'new-york') return assert.equal(await shown(page), '1')
      assert.equal(await shown(page), '0')
      const v = await rect(page, view)
      await page.hover(v.x + 50, v.y + 50)
      await until(async () => (await shown(page)) === '1', 'shown under the pointer')
      await page.hover(2, 2)
      await wait(300)
      assert.equal(await shown(page), '1')
      await until(async () => (await shown(page)) === '0', 'gone after the pointer left')
    })
  })
}
