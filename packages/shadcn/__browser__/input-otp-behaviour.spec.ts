import test from 'node:test'
import assert from 'node:assert/strict'
import type { Node } from '@culmjs/core'
import type { Page } from '@culmjs/ui-base'
import { STYLES } from '../src/styles/index.ts'
import { withMounted } from './mounted.ts'
import { press, rect, wait } from './popup-behaviour.ts'

// shadcn.input-otp with its module, in every style, with a real mouse and keyboard.
/** A field stands in a form: the block's root moves into one. */
const inForm = (root: Node) => {
  const inner = structuredClone(root)
  Object.assign(root, { id: 'f', kind: 'form', name: 'F', props: { formId: 'f' }, style: {}, state: undefined, children: [inner] })
}
const mounted = (style: (typeof STYLES)[number], look: string, run: (page: Page) => Promise<void>) =>
  withMounted(style, 'input-otp', '[data-s-ready]', 'm.closest("[data-i]")', [{ block: 'shadcn.input-otp', look, id: 'b1', edit: inForm }], { width: 600 }, run)
const read = (page: Page) =>
  page.eval<{ value: string; chars: string; at: string; caret: number }>(`(() => { const i = document.querySelector('[data-s-ready] input'); const s = [...document.querySelectorAll('[data-s-at]')]; return { value: i.value, chars: s.map((x) => x.textContent.trim() || '.').join(''), at: s.map((x) => ({ off: '.', caret: 'c', full: 'f' })[x.dataset.sAt]).join(''), caret: s.reduce((n, x) => n + x.lastElementChild.getAnimations().filter((a) => a.playState === 'running').length, 0) } })()`)
const type = async (page: Page, text: string) => {
  for (const ch of text) await page.send('Input.insertText', { text: ch })
  await wait(30)
}
const backspace = async (page: Page) => {
  for (const t of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type: t, key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 })
  await wait(30)
}
const slotAt = async (page: Page, n: number) => {
  const r = await rect(page, `[data-s-at]:nth-of-type(${n})`)
  await page.click(r.x + r.w / 2, r.y + r.h / 2)
  await wait(50)
}

for (const style of STYLES) {
  test(`${style}: one field takes the code and the slots show it`, { timeout: 120_000 }, async () => {
    await mounted(style, 'four-digits', async (page) => {
      assert.deepEqual(await page.eval(`(() => { const i = document.querySelector('[data-s-ready] input'); return [document.querySelectorAll('[data-s-ready] input').length, i.maxLength, i.autocomplete, i.inputMode, !!i.getAttribute('aria-label'), i.name !== ''] })()`), [1, 4, 'one-time-code', 'numeric', true, true])
      assert.equal((await read(page)).at, '....')
      await slotAt(page, 1)
      assert.deepEqual(await read(page), { value: '', chars: '....', at: 'c...', caret: 1 })
      await type(page, '12')
      assert.deepEqual(await read(page), { value: '12', chars: '12..', at: '..c.', caret: 1 })
      await type(page, 'a')
      assert.equal((await read(page)).value, '12', 'a letter is refused')
      await page.send('Input.insertText', { text: '3x' })
      assert.equal((await read(page)).value, '12', 'a paste that fails is refused whole')
      await page.send('Input.insertText', { text: '34' })
      await wait(30)
      assert.deepEqual(await read(page), { value: '1234', chars: '1234', at: '...f', caret: 0 })
      await type(page, '5')
      assert.equal((await read(page)).value, '1235', 'typing on a full code replaces the last')
      await press(page, 'ArrowLeft')
      assert.equal((await read(page)).at, '..f.')
      await type(page, '9')
      assert.equal((await read(page)).value, '1295')
      await press(page, 'ArrowLeft')
      await press(page, 'ArrowLeft')
      await backspace(page)
      assert.equal((await read(page)).chars.length, 4)
      assert.equal((await read(page)).value.length, 3)
      assert.deepEqual(await page.eval(`[...new FormData(document.querySelector('form'))].map((e) => e[1]).filter((v) => /^\\d+$/.test(v))`), [(await read(page)).value])
    })
  })

  test(`${style}: a click picks its box, a prefilled code shows, blur puts the ring out`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      assert.equal((await read(page)).chars, '123456')
      await slotAt(page, 2)
      assert.equal((await read(page)).at, '.f....')
      await type(page, '7')
      assert.equal((await read(page)).value, '173456')
      await page.click(590, 690)
      await wait(50)
      assert.equal((await read(page)).at, '......')
    })
  })

  test(`${style}: a disabled code takes nothing`, { timeout: 120_000 }, async () => {
    await mounted(style, 'disabled', async (page) => {
      assert.equal(await page.eval(`document.querySelector('[data-s-ready] input').disabled`), true)
      await slotAt(page, 1)
      await type(page, '9')
      assert.equal((await read(page)).value, '123456')
    })
  })

  test(`${style}: an invalid code says so`, { timeout: 120_000 }, async () => {
    await mounted(style, 'invalid', async (page) => {
      assert.equal(await page.eval(`document.querySelector('[data-s-ready] input').getAttribute('aria-invalid')`), 'true')
    })
  })

  test(`${style}: no blink under reduced motion`, { timeout: 120_000 }, async () => {
    await mounted(style, 'controlled', async (page) => {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
      await slotAt(page, 1)
      assert.deepEqual(await read(page), { value: '', chars: '......', at: 'c.....', caret: 0 })
    })
  })
}
