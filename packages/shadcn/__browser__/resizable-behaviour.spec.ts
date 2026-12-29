import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import type { Page } from '@culmjs/ui-base'
import { STYLES } from '../src/styles/index.ts'
import { withMounted } from './mounted.ts'
import { attr, press, rect, wait, withBlocks } from './popup-behaviour.ts'

// shadcn.resizable with its module, in every style, with a real mouse and keyboard.
const main = '[data-i] > [data-s-handle]' // the outer group's comes first in the page
const inner = '[data-i] > [data-s-handle="y"]'
const one = ':has(+ [data-i] > [data-s-handle])'
const two = ':has(+ [data-i] > [data-s-handle="y"])'
const mounted = (style: (typeof STYLES)[number], look: string, run: (page: Page) => Promise<void>, set: Record<string, string> = {}) =>
  withMounted(style, 'resizable', '[data-s-handle]', `m.closest("[data-i]"), ${JSON.stringify({ name: 'Resize', ...set })}`, [{ block: 'shadcn.resizable', look, id: 'b1' }], { width: 700 }, run)
const now = async (page: Page, h = main) => Number(await attr(page, h, 'aria-valuenow'))
const width = async (page: Page, sel = one) => (await rect(page, sel)).w
const drag = async (page: Page, sel: string, dx: number, dy: number) => {
  const r = await rect(page, sel)
  const [x, y] = [r.x + r.w / 2, r.y + r.h / 2]
  const at = (type: string, x: number, y: number, buttons: number) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 })
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + (dx ? 2 : 0), y, buttons: 0 }) // 2 px off the line: the wider hit area
  await at('mousePressed', x + (dx ? 2 : 0), y, 1)
  await at('mouseMoved', x + dx + (dx ? 2 : 0), y + dy, 1)
  await at('mouseReleased', x + dx + (dx ? 2 : 0), y + dy, 0)
  await wait(50)
}

for (const style of STYLES) {
  const total = style === 'new-york' ? 447 : 381

  test(`${style}: the handles are separators at the drawn sizes`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      assert.equal(await attr(page, main, 'role'), 'separator')
      assert.equal(await attr(page, main, 'aria-label'), 'Resize')
      assert.equal(await attr(page, main, 'tabindex'), '0')
      assert.equal(await attr(page, main, 'aria-orientation'), 'vertical')
      assert.equal(await attr(page, inner, 'aria-orientation'), 'horizontal')
      assert.equal(await now(page), 50)
      assert.equal(await now(page, inner), 25)
      assert.ok(Math.abs((await width(page)) - total / 2) <= 0.6, `${await width(page)}`)
    })
  })

  test(`${style}: a drag moves a handle, a nested one only its own panels, a double click puts them back`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      const was = await width(page)
      await drag(page, main, 60, 0)
      assert.ok(Math.abs((await width(page)) - was - 60) <= 1.5, `${was} to ${await width(page)}`)
      const h = (await rect(page, two)).h
      const first = await width(page)
      await drag(page, inner, 0, 40)
      assert.ok(Math.abs((await rect(page, two)).h - h - 40) <= 1.5)
      assert.equal(await width(page), first)
      const r = await rect(page, main)
      for (const clickCount of [1, 2]) for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: r.x, y: r.y + 30, button: 'left', clickCount })
      await wait(50)
      assert.ok(Math.abs((await width(page)) - was) <= 0.6, 'double click resets')
    })
  })

  test(`${style}: arrows step 5 %, Home and End go to the limits, the focused handle has a ring`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      await press(page, 'Tab')
      assert.equal(await page.eval(`document.activeElement === document.querySelector('${main}')`), true)
      assert.notEqual(await page.eval(`getComputedStyle(document.activeElement).boxShadow`), 'none')
      await press(page, 'ArrowRight')
      assert.equal(await now(page), 55)
      await press(page, 'ArrowLeft')
      await press(page, 'ArrowLeft')
      assert.equal(await now(page), 45)
      await press(page, 'ArrowDown')
      assert.equal(await now(page), 45, 'a vertical line ignores up and down')
      await press(page, 'Home')
      assert.equal(await now(page), 0)
      assert.ok((await width(page)) < 1)
      // a panel that is shut opens again under the pointer
      await drag(page, main, 100, 0)
      assert.ok(Math.abs((await width(page)) - 100) <= 1.5, `${await width(page)}`)
      await press(page, 'End')
      assert.equal(await now(page), 100)
    })
  })

  test(`${style}: min and max bound the drag and the keys`, { timeout: 120_000 }, async () => {
    await mounted(style, 'handle', async (page) => {
      await press(page, 'Tab')
      await press(page, 'Home')
      assert.equal(await now(page), 20)
      await press(page, 'End')
      assert.equal(await now(page), 70)
      await drag(page, main, -600, 0)
      assert.equal(await now(page), 20)
      assert.equal(await attr(page, main, 'aria-valuemin'), '20')
      assert.equal(await attr(page, main, 'aria-valuemax'), '70')
    }, { min: '20', max: '70' })
  })

  test(`${style}: a panel dragged shut is dragged open again`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      await drag(page, main, -600, 0)
      assert.ok((await width(page)) < 1)
      await drag(page, main, 150, 0)
      assert.ok(Math.abs((await width(page)) - 150) <= 1.5, `${await width(page)}`)
      assert.ok((await now(page)) > 30)
    })
  })

  test(`${style}: a click focuses the handle with a ring that goes with the focus; the right button does not drag`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      const ring = () => page.eval<boolean>(`getComputedStyle(document.querySelector('${main}')).boxShadow !== 'none'`)
      await drag(page, main, 1, 0)
      assert.equal(await page.eval(`document.activeElement === document.querySelector('${main}')`), true)
      assert.equal(await ring(), true)
      await page.eval(`document.activeElement.blur()`)
      await wait(50)
      assert.equal(await ring(), false)
      const r = await rect(page, main)
      const was = await width(page)
      const right = (type: string, x: number, buttons: number) => page.send('Input.dispatchMouseEvent', { type, x, y: r.y + 30, button: 'right', buttons, clickCount: 1 })
      await right('mousePressed', r.x, 2)
      await right('mouseMoved', r.x + 60, 2)
      await right('mouseReleased', r.x + 60, 0)
      await wait(50)
      assert.equal(await width(page), was)
    })
  })

  test(`${style}: a finger drags the handle and the page stays; a double tap of the mouse says the value again`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      await page.eval(`document.body.style.minHeight = '3000px'`)
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true })
      const was = await width(page)
      const r = await rect(page, main)
      const sy = await page.eval<number>('scrollY')
      const touch = (type: string, x: number, y: number) => page.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
      await touch('touchStart', r.x, r.y + 80)
      for (let i = 1; i <= 6; i++) await touch('touchMove', r.x + i * 10, r.y + 80 - i * 10)
      await touch('touchEnd', 0, 0)
      await wait(150)
      assert.ok((await width(page)) - was > 40, `${was} to ${await width(page)}`)
      assert.equal(await page.eval('scrollY'), sy)
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: false })
      const h = await rect(page, main)
      for (const clickCount of [1, 2]) for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: h.x, y: h.y + 30, button: 'left', clickCount })
      await wait(100)
      assert.equal(await now(page), 50)
    })
  })

  test(`${style}: each handle shows its own way's cursor`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      const cursor = (sel: string) => page.eval(`getComputedStyle(document.querySelector('${sel}')).cursor`)
      assert.equal(await cursor(main), 'ew-resize')
      assert.equal(await cursor(inner), 'ns-resize')
    })
  })

  test(`${style}: the look drawn from the right goes by place, as live: Home at the left, the right arrow moves right`, { timeout: 120_000 }, async () => {
    await mounted(style, 'rtl', async (page) => {
      const bar = '[data-i] > [data-s-handle="x"]'
      const first = ':has(+ [data-i] > [data-s-handle="x"])'
      assert.ok((await rect(page, first)).x > (await rect(page, bar)).x, 'the first panel stands at the right')
      await page.eval(`document.querySelector('${bar}').focus()`)
      await press(page, 'Home')
      assert.equal(await now(page, bar), 0)
      assert.ok(Math.abs((await rect(page, first)).w - total) <= 4)
      const x = (await rect(page, bar)).x
      await press(page, 'ArrowRight')
      assert.ok((await rect(page, bar)).x > x + 10)
      assert.equal(await now(page, bar), 5)
      await drag(page, bar, 60, 0)
      assert.ok(Math.abs((await rect(page, bar)).x - x - total * 0.05 - 60) <= 3, 'the handle follows the pointer')
    })
  })

  test(`${style}: a vertical group moves with the pointer and up and down`, { timeout: 120_000 }, async () => {
    await mounted(style, 'vertical', async (page) => {
      const h = (await rect(page, one)).h
      await drag(page, main, 0, 30)
      assert.ok(Math.abs((await rect(page, one)).h - h - 30) <= 1.5)
      await press(page, 'Tab')
      const v = await now(page)
      await press(page, 'ArrowDown')
      assert.ok(Math.abs((await now(page)) - v - 5) <= 1)
    })
  })

  test(`${style}: on a right-to-left page the drag and the arrows still go by place`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      await page.eval(`document.documentElement.dir = 'rtl'`)
      const was = await width(page)
      await drag(page, main, -40, 0)
      assert.ok(Math.abs((await width(page)) - was - 40) <= 1.5, `${was} to ${await width(page)}`)
      // the drag left the browser's starting point on the handle, so Tab would go to the next one
      await page.eval(`document.querySelector(${JSON.stringify(main)}).focus()`)
      const v = await now(page)
      await press(page, 'ArrowRight')
      assert.ok(Math.abs((await now(page)) - v - 5) <= 1)
    })
  })

  // the range speaks of the same side as the value: the second panel keeps `min` too, and both are mirrored where the first panel stands at the right
  const range = async (page: Page, h: string, lo: number, hi: number) => {
    await page.eval(`document.querySelector('${h}').focus()`)
    for (const [key, at] of [['Home', lo], ['End', hi]] as const) {
      await press(page, key)
      assert.deepEqual([await attr(page, h, 'aria-valuemin'), await attr(page, h, 'aria-valuemax'), await now(page, h)], [`${lo}`, `${hi}`, at], key)
    }
  }
  for (const dir of ['ltr', 'rtl']) {
    test(`${style}: the range counts the second panel's floor, ${dir} site`, { timeout: 120_000 }, async () => {
      await mounted(style, 'default', async (page) => {
        await page.eval(`document.documentElement.dir = '${dir}'`)
        await range(page, main, 20, 80)
      }, { min: '20', max: '100' })
    })
    test(`${style}: the range is of the left panel, ${dir} site`, { timeout: 120_000 }, async () => {
      await mounted(style, 'default', async (page) => {
        await page.eval(`document.documentElement.dir = '${dir}'`)
        await range(page, main, dir === 'rtl' ? 30 : 20, dir === 'rtl' ? 80 : 70)
      }, { min: '20', max: '70' })
    })
  }
  test(`${style}: the range is of the left panel in the look drawn from the right`, { timeout: 120_000 }, async () => {
    await mounted(style, 'rtl', async (page) => range(page, '[data-i] > [data-s-handle="x"]', 30, 80), { min: '20', max: '70' })
  })
  test(`${style}: a limit past the drawn size takes hold at the start`, { timeout: 120_000 }, async () => {
    await mounted(style, 'vertical', async (page) => {
      assert.deepEqual([await now(page), await attr(page, main, 'aria-valuemin'), await attr(page, main, 'aria-valuemax')], [30, '30', '70'])
      assert.ok(Math.abs((await rect(page, one)).h - (style === 'new-york' ? 197 : 205) * 0.3) <= 1.5, `${(await rect(page, one)).h}`)
    }, { min: '30', max: '70' })
  })

  test(`${style}: a block in a panel stands as on the live page: at the top in the box's place, centred in the word's`, { timeout: 120_000 }, async () => {
    await mounted(style, 'handle', async (page) => {
      const where = (into: string) => page.eval<number[]>(`(()=>{const panel=document.querySelector(${JSON.stringify(one)});const box=panel.firstElementChild;const d=document.createElement('div');d.style.cssText='height:20px;min-width:20px';${into};const [a,b]=[d.getBoundingClientRect(),panel.getBoundingClientRect()];d.remove();if(!box.isConnected)panel.append(box);return [a.top-b.top,a.left-b.left,a.width,b.width,b.height]})()`)
      const [top, left, w, pw] = await where('panel.replaceChildren(d)')
      assert.ok(Math.abs(top!) <= 0.5 && Math.abs(left!) <= 0.5 && Math.abs(w! - pw!) <= 0.5, `${[top, left, w, pw]}`)
      const [y, x, cw, , ph] = await where('box.replaceChildren(d)')
      assert.ok(Math.abs(y! - (ph! - 20) / 2) <= 1 && Math.abs(x! - (pw! - cw!) / 2) <= 1, `${[y, x, cw, pw, ph]}`)
    })
  })

  test(`${style}: a scroll area in a panel's place takes its width, follows the drag and still scrolls`, { timeout: 120_000 }, async () => {
    const specs = [{ block: 'shadcn.resizable', look: 'default', id: 'b1' }, { block: 'shadcn.scroll-area', look: 'vertical', id: 'b2', height: 200 }]
    await withMounted(style, 'resizable', '[data-s-handle]', 'm.closest("[data-i]"), { name: "Resize" }', specs, { width: 700 }, async (page) => {
      const list = '[data-test-list]'
      await page.eval(`(()=>{const s=[...document.querySelectorAll('main *')].find((e)=>/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+40);s.setAttribute('data-test-list','');document.querySelector(${JSON.stringify(one)}).replaceChildren(s.parentElement)})()`)
      const before = await width(page)
      await drag(page, main, -80, 0)
      const now = await width(page)
      assert.ok(before - now > 70, `${[before, now]}`)
      const r = await rect(page, list)
      assert.ok(Math.abs(r.w - now) <= 2.5, `list ${r.w} in a panel of ${now}`) // its border
      await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: r.x + r.w / 2, y: r.y + r.h / 2, deltaX: 0, deltaY: 120 })
      await wait(300)
      assert.ok((await page.eval<number>(`document.querySelector('${list}').scrollTop`)) > 60)
    })
  })

  // live: the `p-6` box is never under 48 px, so in a narrower panel the word starts (48 - its width) / 2 from the panel's start:
  // `One` 10 px on the docs page (nova), 8.5 px on the new-york view. Rhea has no live page of its own and draws nova's words
  for (const look of ['handle', 'default', 'rtl'] as const) test(`${style}: at 5 % the first word starts where live's does, look ${look}`, { timeout: 120_000 }, async () => {
    await mounted(style, look, async (page) => {
      const [from, word] = await page.eval<number[]>(`(()=>{const panel=document.querySelector(${JSON.stringify(one)});panel.style.width='5%';const r=document.createRange();r.selectNodeContents(panel.querySelector('p'));const [a,b]=[r.getBoundingClientRect(),panel.getBoundingClientRect()];return [${look === 'rtl' ? 'b.right-a.right' : 'a.left-b.left'},a.width]})()`)
      assert.ok(Math.abs(from! - (48 - word!) / 2) <= 0.5, `${[from, word]}`)
      // `One`, against the number read on the live page
      if (look === 'default') assert.ok(Math.abs(from! - (style === 'new-york' ? 8.5 : 10)) <= 1, `${from}`)
    })
  })

  const mouse = (page: Page, type: string, x: number, y: number, buttons = 0) => page.send('Input.dispatchMouseEvent', { type, x, y, button: buttons || type !== 'mouseMoved' ? 'left' : 'none', buttons, clickCount: 1 })
  const finger = (page: Page, type: string, x: number, y: number) => page.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  const cursorAt = (page: Page, x: number, y: number) => page.eval<string>(`getComputedStyle(document.elementFromPoint(${x}, ${y})).cursor`)
  /** the two lines and where they meet */
  const lines = async (page: Page) => {
    const [a, b] = [await rect(page, main), await rect(page, inner)]
    return { v: a.x, h: b.y, y: a.y + 30 }
  }

  test(`${style}: the handle follows the pointer to half a pixel, and nothing follows it once it is let go, inside the window or out`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      for (const [dx, endX, endY] of [[40, 0, 0], [-25, 0, -500]] as const) {
        const p = await lines(page)
        const was = await width(page)
        await mouse(page, 'mouseMoved', p.v + 0.5, p.y)
        await mouse(page, 'mousePressed', p.v + 0.5, p.y, 1)
        await mouse(page, 'mouseMoved', p.v + 0.5 + dx, p.y, 1)
        await mouse(page, 'mouseReleased', p.v + 0.5 + dx + endX, p.y + endY)
        await wait(50)
        assert.ok(Math.abs((await width(page)) - was - dx) <= 0.5, `${was} to ${await width(page)}, ${dx}`)
        const at = await width(page)
        await mouse(page, 'mouseMoved', p.v - 90, p.y + 40)
        await wait(50)
        assert.equal(await width(page), at, 'the handle stays')
        assert.equal(await cursorAt(page, p.v - 90, p.y + 40), 'auto', 'the page has its own cursor back')
      }
      // a finger, lifted outside the window
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true })
      const p = await lines(page)
      await finger(page, 'touchStart', p.v, p.y)
      await finger(page, 'touchMove', p.v + 30, p.y)
      await finger(page, 'touchMove', p.v + 30, -400)
      await finger(page, 'touchEnd', 0, 0)
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: false })
      await wait(50)
      const at = await width(page)
      await mouse(page, 'mouseMoved', p.v - 90, p.y + 40)
      await wait(50)
      assert.equal(await width(page), at)
      assert.equal(await cursorAt(page, p.v - 90, p.y + 40), 'auto')
    })
  })

  test(`${style}: the line is taken 5 px off and not 7`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      for (const [off, moves] of [[-5, true], [5, true], [-7, false], [7, false]] as const) {
        const p = await lines(page)
        const was = await width(page)
        const x = p.v + 0.5 + off
        await mouse(page, 'mouseMoved', x, p.y)
        await mouse(page, 'mousePressed', x, p.y, 1)
        await mouse(page, 'mouseMoved', x + 20, p.y, 1)
        await mouse(page, 'mouseReleased', x + 20, p.y)
        await wait(50)
        assert.equal((await width(page)) - was > 10, moves, `${off} px off`)
      }
    })
  })

  test(`${style}: a finger takes the line 9 px off`, { timeout: 120_000 }, async () => {
    const code = transformSync(readFileSync(new URL('../src/islands/resizable.ts', import.meta.url), 'utf8'), { loader: 'ts', format: 'iife', globalName: '__kit' }).code
    await withBlocks(style, [{ block: 'shadcn.resizable', look: 'default', id: 'b1' }], { width: 700 }, async (page) => {
      // the module asks at its start
      await page.eval(`const real = matchMedia; window.matchMedia = (q) => q === '(pointer:coarse)' ? { matches: true } : real(q); ${code};for (const m of document.querySelectorAll('[data-s-handle]')) __kit.default(m.closest('[data-i]'), {}); 1`)
      const p = await lines(page)
      assert.equal(await cursorAt(page, p.v - 9, p.y), 'ew-resize')
      assert.equal(await cursorAt(page, p.v - 12, p.y), 'auto')
    })
  })

  // live: within 5 px of where the lines meet, on the side the inner line is, the cursor is `move` and one drag moves both
  for (const [look, side] of [['default', 1], ['rtl', -1]] as const) {
    for (const touch of [false, true]) {
      test(`${style}: where the lines meet one ${touch ? 'finger' : 'mouse'} drag moves both, look ${look}`, { timeout: 120_000 }, async () => {
        await mounted(style, look, async (page) => {
          const h = '[data-i] > [data-s-handle="y"]'
          const at = async () => ({ v: (await rect(page, '[data-i] > [data-s-handle="x"]')).x, h: (await rect(page, h)).y })
          const drag = async (x: number, y: number) => {
            if (touch) {
              await finger(page, 'touchStart', x, y)
              for (let i = 1; i <= 4; i++) await finger(page, 'touchMove', x + i * 5, y + i * 5)
              await finger(page, 'touchEnd', 0, 0)
            } else {
              await mouse(page, 'mouseMoved', x, y)
              await mouse(page, 'mousePressed', x, y, 1)
              await mouse(page, 'mouseMoved', x + 20, y + 20, 1)
              await mouse(page, 'mouseReleased', x + 20, y + 20)
            }
            await wait(60)
          }
          if (touch) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true })
          let p = await at()
          if (!touch) {
            await mouse(page, 'mouseMoved', p.v + 0.5 + side * 3, p.h)
            assert.equal(await cursorAt(page, p.v + 0.5 + side * 3, p.h), 'move')
            await mouse(page, 'mouseMoved', p.v + 0.5 + side * 30, p.h)
            assert.equal(await cursorAt(page, p.v + 0.5 + side * 30, p.h), 'ns-resize')
          }
          await drag(p.v + 0.5 + side * 3, p.h + 0.5)
          let q = await at()
          assert.ok(Math.abs(q.v - p.v - 20) <= 1.5 && Math.abs(q.h - p.h - 20) <= 1.5, `both: ${q.v - p.v}, ${q.h - p.h}`)
          // the other side of the upright line is that line's alone
          p = q
          await drag(p.v + 0.5 - side * 3, p.h + 0.5)
          q = await at()
          assert.ok(Math.abs(q.v - p.v - 20) <= 1.5 && q.h === p.h, `one: ${q.v - p.v}, ${q.h - p.h}`)
        })
      })
    }
  }
}
