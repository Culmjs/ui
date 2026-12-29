import test from 'node:test'
import assert from 'node:assert/strict'
import { STYLES } from '../src/styles/index.ts'
import { withMounted } from './mounted.ts'
import { retryUntil } from '@culmjs/ui-base'

// The sub trigger's arrow is part of its row: hover, click and tap ON it open the submenu, light the row and keep the focus, and it is seen all along.
const BLOCKS = [['shadcn.dropdown-menu', 'default'], ['shadcn.context-menu', 'default'], ['shadcn.context-menu', 'submenu']]
const TRIGGER = `[...document.querySelectorAll('[popover] button[command="toggle-popover"]')][0]`
const STATE = `(() => { const b = ${TRIGGER}, row = b.parentElement; return {
  open: document.getElementById(b.getAttribute('commandfor')).matches(':popover-open'),
  lit: [b, b.parentElement].some((e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)'),
  focused: document.activeElement === b } })()`

for (const style of STYLES)
  for (const [block, look] of BLOCKS)
    for (const how of ['hover', 'click', 'tap'] as const)
      test(`${style} ${block}/${look}: ${how} on the sub trigger's arrow opens its submenu`, { timeout: 120_000 }, async () => {
        const context = block === 'shadcn.context-menu'
        await withMounted(style, context ? '[data-s-side]' : 'main', context ? '[data-s-side][tabindex]' : 'main', [{ block, look, id: 'b1' }], { width: 900 }, async (page) => {
          if (how === 'tap') await page.send('Emulation.setTouchEmulationEnabled', { enabled: true })
          const mouse = (type: string, x: number, y: number, button = 'none') => page.send('Input.dispatchMouseEvent', { type, x, y, button, clickCount: 1 })
          const at = (sel: string) => page.eval<{ x: number; y: number; width: number; height: number }>(`(() => { const r = ${sel}.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } })()`)
          const opener = await at(context ? `document.querySelector('[data-s-side]')` : `document.querySelector('main button[command="toggle-popover"]')`)
          const [ox, oy] = [opener.x + opener.width / 2, opener.y + opener.height / 2]
          for (const type of ['mousePressed', 'mouseReleased']) await mouse(type, ox, oy, context ? 'right' : 'left')
          await new Promise((r) => setTimeout(r, 400))
          const clip = await at(`${TRIGGER}.parentElement.querySelector('svg')`)
          const shot = async () => (await page.send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 1 } }) as { data: string }).data
          /** the arrow's pixels differ from the same place with the arrow taken away */
          const seen = async (when: string) => {
            const arrow = `${TRIGGER}.parentElement.querySelector('svg')`
            const there = await shot()
            await page.eval(`${arrow}.style.visibility = 'hidden'`)
            const gone = await shot()
            await page.eval(`${arrow}.style.visibility = ''`)
            assert.notEqual(there, gone, `the arrow is seen ${when}`)
          }
          await seen('at rest')
          const [x, y] = [clip.x + clip.width / 2, clip.y + clip.height / 2]
          if (how === 'tap') {
            await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
            await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
          } else {
            await mouse('mouseMoved', x, y)
            if (how === 'click') for (const type of ['mousePressed', 'mouseReleased']) await mouse(type, x, y, 'left')
          }
          await new Promise((r) => setTimeout(r, 500))
          await retryUntil(async () => assert.deepEqual(await page.eval(STATE), { open: true, lit: true, focused: true }), Date.now() + 3000, 50)
          await seen('with the submenu open')
          if (how !== 'hover') return
          // live keeps the row lit while the pointer or the focus is in the submenu, except Base's context menu (New York's is Radix's)
          const lit = !context || style === 'new-york'
          const row = async (where: string) => retryUntil(async () => assert.equal((await page.eval<{ lit: boolean }>(STATE)).lit, lit, `the row, ${where}`), Date.now() + 3000, 50)
          const first = `document.getElementById(${TRIGGER}.getAttribute('commandfor')).querySelector('button:not(:disabled)')`
          const r = await at(first)
          await mouse('mouseMoved', r.x + 10, r.y + r.height / 2)
          await mouse('mouseMoved', r.x + 30, r.y + r.height / 2)
          await new Promise((done) => setTimeout(done, 400))
          await row('pointer in the submenu')
          await mouse('mouseMoved', 5, 5)
          await page.eval(`${first}.focus()`)
          await row('focus in the submenu')
          // where live's stands: level with its row, and 4 px lower in Base's context menu (3 px higher in its dropdown)
          const down = style === 'new-york' ? 0 : context ? 4 : -3
          const sub = `document.getElementById(${TRIGGER}.getAttribute('commandfor'))`
          await retryUntil(async () => assert.ok(Math.abs((await at(sub)).y - (await at(`${TRIGGER}.parentElement`)).y - down) <= 0.5, `the submenu stands ${down} from its row`), Date.now() + 3000, 50)
        })
      })
