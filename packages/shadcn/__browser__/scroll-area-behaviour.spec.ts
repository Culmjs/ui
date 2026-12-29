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

  const texts = (root: Node) => root.children![0]!.children![0]!.children!
  const run1 = (f: (page: Page) => Promise<void>, o: Parameters<typeof run>[3] = {}, look = 'vertical') => run(style, look, f, o)
  const shownBar = (page: Page, sel: string) => page.eval<string>(`getComputedStyle(${$(sel)}).display`)
  const wheel = async (page: Page, sel: string, dy: number) => {
    const r = await rect(page, sel)
    await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: r.x + r.w / 2, y: r.y + r.h / 2, deltaX: 0, deltaY: dy })
    await wait(300)
  }
  /** room for the page itself to scroll */
  const tallPage = (root: Node) => { (root.style!.base as Record<string, unknown>).margin = [0, 0, 400, 0] }

  test(`${style}: the wheel over the track scrolls the box, and at the end of the list the page goes on`, { timeout: 120_000 }, async () => {
    await run1(async (page) => {
      await wheel(page, bar, 120)
      assert.deepEqual([await num(page, 'scrollTop'), await page.eval('scrollY')], [120, 0])
      await page.eval(`${$(view)}.scrollTop = 1e6`)
      await wheel(page, view, 200)
      assert.ok((await page.eval<number>('scrollY')) > 0, 'the page goes on')
    }, { edit: tallPage })
  })

  test(`${style}: a finger drags the thumb`, { timeout: 120_000 }, async () => {
    await run1(async (page) => {
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true })
      // New York's track shows once a finger has been on the box, as Radix's
      const v = await rect(page, view)
      await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: v.x + 50, y: v.y + 50 }] })
      await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      const t = await rect(page, thumb)
      const touch = (type: string, y?: number) => page.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: t.x + 3, y }] })
      await touch('touchStart', t.y + 10)
      for (let dy = 20; dy <= 100; dy += 20) { await touch('touchMove', t.y + 10 + dy); await wait(30) }
      await touch('touchEnd')
      await wait(200)
      const [client, scroll] = [await num(page, 'clientHeight'), await num(page, 'scrollHeight')]
      near(await num(page, 'scrollTop'), (100 / (284 - (284 * client) / scroll)) * (scroll - client))
    })
  })

  test(`${style}: the thumb follows content that grows or is added later, and is never shorter than 18 px`, { timeout: 120_000 }, async () => {
    await run1(async (page) => {
      const [, , size] = await ends(page)
      await page.eval(`${$(view)}.firstElementChild.append(Object.assign(document.createElement('div'), { style: 'height: 40000px; flex: none' }))`)
      await until(async () => (await ends(page))[2]! < size!, 'shorter after the content grew')
      near((await ends(page))[2]!, 18)
    })
    await run1(async (page) => {
      assert.equal(await shownBar(page, bar), 'none')
      await page.eval(`${$(view)}.append(Object.assign(document.createElement('div'), { style: 'height: 900px; flex: none' }))`)
      await until(async () => (await shownBar(page, bar)) === 'block', 'a track for what was added')
    }, { edit: (root) => { texts(root).splice(3) } })
  })

  test(`${style}: a line that does not wrap leaves the vertical bar vertical, and both bars stand when it runs over both ways`, { timeout: 120_000 }, async () => {
    await run1(async (page) => {
      await until(async () => (await shownBar(page, barx)) === 'block', 'a horizontal bar too')
      const y = await rect(page, bar), x = await rect(page, barx)
      assert.deepEqual([Math.round(y.w), Math.round(x.h)], [10, 10])
      assert.ok(x.r <= y.x + 1, 'the horizontal one stops short of the corner')
      near((await rect(page, view)).b, y.b)
      await page.eval(`${$(view)}.scrollTop = 400`)
      await wait(100)
      assert.ok((await ends(page))[0]! > 20, 'the vertical thumb moved')
    }, { edit: (root) => { (texts(root)[1] as unknown as { props: { runs: { text: string }[] } }).props.runs[0]!.text = 'one-long-line-'.repeat(30); (texts(root)[1]!.style!.base as Record<string, unknown>).nowrap = true } })
  })

  test(`${style}: a horizontal area that fits at first gets its bar when the window narrows`, { timeout: 120_000 }, async () => {
    await withBlocks(style, [{ block: 'shadcn.scroll-area', look: 'horizontal', id: 'b1', set: { width: 1100 as never } }], { align: 'start', width: 1280, html: mounted('scrollbar') }, async (page) => {
      assert.equal(await shownBar(page, barx), 'none')
      await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 700, deviceScaleFactor: 1, mobile: false })
      await until(async () => (await shownBar(page, barx)) === 'block', 'a bar at 390')
    })
  })

  if (style === 'new-york') {
    const out = async (page: Page) => { const v = await rect(page, view); return { inside: () => page.hover(v.x + 50, v.y + 50), away: () => page.hover(600, 600) } }
    test(`${style}: a pointer back within 600 ms keeps the thumb, and a drag released outside lets it go`, { timeout: 120_000 }, async () => {
      await run1(async (page) => {
        const p = await out(page)
        await p.inside(); await p.away(); await wait(200); await p.inside(); await wait(800)
        assert.equal(await shown(page), '1')
        const t = await rect(page, thumb)
        await drag(page, t.x + 3, t.y + 5, 500, 100)
        await until(async () => (await shown(page)) === '0', 'gone after a release outside')
      })
    })
    test(`${style}: a tap where the clear track would be does not move the list`, { timeout: 120_000 }, async () => {
      await run1(async (page) => {
        const v = await rect(page, view)
        await page.send('Emulation.setTouchEmulationEnabled', { enabled: true })
        await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: v.r - 5, y: v.y + 250 }] })
        await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
        await wait(200)
        assert.equal(await num(page, 'scrollTop'), 0)
      })
    })
  }
  const roll = async (page: Page, sel: string, deltaX: number, deltaY: number, times = 1) => {
    const r = await rect(page, sel)
    for (let i = 0; i < times; i++) await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: r.x + r.w / 2, y: r.y + r.h / 2, deltaX, deltaY })
    await wait(300)
  }

  test(`${style}: on the horizontal bar a sideways wheel scrolls the box, a press on the track moves it, and at its end the page goes on`, { timeout: 120_000 }, async () => {
    await run1(async (page) => {
      await roll(page, barx, 100, 0)
      assert.deepEqual([await num(page, 'scrollLeft'), await page.eval('scrollY')], [100, 0])
      const b = await rect(page, barx)
      // New York's bar is hidden until the pointer is on the box
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b.x + 5, y: b.y + 5 })
      await page.click(b.r - 5, b.y + 5)
      await wait(100)
      assert.ok((await num(page, 'scrollLeft')) > 400, 'the press moved the box')
      await page.eval(`${$(view)}.scrollLeft = 1e6`)
      await roll(page, barx, 0, 200)
      assert.ok((await page.eval<number>('scrollY')) > 0, 'the page goes on from the bar')
    }, { edit: tallPage }, 'horizontal')
  })

  test(`${style}: small wheel steps and two axes that cancel out stay in the box`, { timeout: 120_000 }, async () => {
    await run1(async (page) => {
      await page.eval(`${$(view)}.scrollTop = 200`)
      await roll(page, bar, 0, 0.4, 10)
      assert.equal(await page.eval('scrollY'), 0, 'small steps')
      // one axis back, one on: the two offsets add up to what they were
      await page.eval(`${$(view)}.scrollLeft = 100`)
      await roll(page, bar, -30, 30)
      assert.equal(await page.eval('scrollY'), 0, 'two axes')
    }, { edit: (root) => { tallPage(root); (texts(root)[1] as unknown as { props: { runs: { text: string }[] } }).props.runs[0]!.text = 'one-long-line-'.repeat(30); (texts(root)[1]!.style!.base as Record<string, unknown>).nowrap = true } })
  })

  test(`${style}: forced colours leave a focus outline`, { timeout: 120_000 }, async () => {
    await run1(async (page) => {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
      await press(page, 'Tab')
      // core widens the outline there to its own 3 px and paints it in the system's colour
      assert.equal(await page.eval(`getComputedStyle(${$(view)}).outlineStyle`), 'solid')
    })
  })

  test(`${style}: what is added deep inside shortens the thumb`, { timeout: 120_000 }, async () => {
    await run1(async (page) => {
      const [, , size] = await ends(page, true)
      // the row has a width of its own, so no direct child of the box changes size
      await page.eval(`(() => { const row = ${$(view)}.querySelector('div'); for (let i = 0; i < 3; i++) row.append(row.firstElementChild.cloneNode(true)) })()`)
      await until(async () => (await ends(page, true))[2]! < size! - 30, 'a shorter thumb')
    }, {}, 'horizontal')
  })

  test(`${style}: with the vertical bar at the left the horizontal one stops short of that corner`, { timeout: 120_000 }, async () => {
    await run1(async (page) => {
      await until(async () => (await shownBar(page, barx)) === 'block', 'a horizontal bar too')
      const y = await rect(page, bar), x = await rect(page, barx), v = await rect(page, view)
      near(x.x, y.r)
      near(x.r, v.r)
    }, { edit: (root) => { (texts(root)[1]!.style!.base as Record<string, unknown>).width = { n: 400, unit: 'px' } } }, 'rtl')
  })
}
