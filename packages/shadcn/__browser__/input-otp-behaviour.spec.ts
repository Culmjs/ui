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
const mounted = (style: (typeof STYLES)[number], look: string, run: (page: Page) => Promise<void>, set?: Record<string, string>) =>
  withMounted(style, 'input-otp', '[data-s-ready]', 'm.closest("[data-i]")', [{ block: 'shadcn.input-otp', look, set, id: 'b1', edit: look === 'form' ? undefined : inForm }], { width: 600 }, run)
const read = (page: Page) =>
  page.eval<{ value: string; chars: string; at: string; caret: number }>(`(() => { const i = document.querySelector('[data-s-ready] input'); const s = [...document.querySelectorAll('[data-s-at]')]; return { value: i.value, chars: s.map((x) => x.textContent.trim() || '.').join(''), at: s.map((x) => x.dataset.sAt === 'off' ? '.' : x.textContent.trim() ? 'f' : 'c').join(''), caret: s.reduce((n, x) => n + x.lastElementChild.getAnimations().filter((a) => a.playState === 'running').length, 0) } })()`)
const type = async (page: Page, text: string) => {
  for (const ch of text) await page.send('Input.insertText', { text: ch })
  await wait(30)
}
const backspace = async (page: Page) => {
  for (const t of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type: t, key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 })
  await wait(30)
}
/** A real click on the n-th slot as it is read (1 is the code's first). */
const slotAt = async (page: Page, n: number) => {
  const r = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelectorAll('[data-s-at]')[${n - 1}].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
  await page.click(r.x, r.y)
  await wait(50)
}
/** Arrows from the end of the code back to the n-th slot. */
const back = async (page: Page, times: number) => {
  for (let i = 0; i < times; i++) await press(page, 'ArrowLeft')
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
      // two left of the last chooses the 2: a delete takes it and chooses the one before, as shadcn's library does
      await press(page, 'ArrowLeft')
      await press(page, 'ArrowLeft')
      await backspace(page)
      assert.deepEqual(await read(page), { value: '195', chars: '195.', at: 'f...', caret: 0 })
      await backspace(page)
      assert.deepEqual(await read(page), { value: '95', chars: '95..', at: 'f...', caret: 0 })
      assert.deepEqual(await page.eval(`[...new FormData(document.querySelector('form'))].map((e) => e[1]).filter((v) => /^\\d+$/.test(v))`), [(await read(page)).value])
    })
  })

  test(`${style}: Backspace in the middle goes left, as on shadcn's page`, { timeout: 120_000 }, async () => {
    await mounted(style, 'controlled', async (page) => {
      await slotAt(page, 1)
      await type(page, '123459')
      await back(page, 2)
      assert.equal((await read(page)).at, '...f..')
      const seen: string[] = []
      for (let i = 0; i < 3; i++) {
        await backspace(page)
        const r = await read(page)
        seen.push(`${r.value} ${r.at}`)
      }
      // read off ui.shadcn.com on 2026-12-28
      assert.deepEqual(seen, ['12359 ..f...', '1259 .f....', '159 f.....'])
    })
  })

  test(`${style}: a click goes to the end, a double click takes the code, blur puts the ring out`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      assert.equal((await read(page)).chars, '123456')
      // the first slot's left edge: where a browser's own caret would land at the start
      const edge = await rect(page, '[data-s-at]:nth-of-type(1)')
      await page.click(edge.x + 2, edge.y + 5)
      await wait(50)
      assert.equal((await read(page)).at, '.....f')
      await page.click(edge.x + 2, edge.y + 5)
      await wait(50)
      assert.equal((await read(page)).at, '.....f', 'and on a focused field')
      await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 1, y: 1, button: 'left', clickCount: 1 })
      await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 1, y: 1, button: 'left', clickCount: 1 })
      await wait(50)
      assert.equal((await read(page)).at, '......')
      await slotAt(page, 2)
      const r = await rect(page, '[data-s-at]:nth-of-type(2)')
      for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: r.x + 5, y: r.y + 5, button: 'left', clickCount: 2 })
      await wait(50)
      assert.equal((await read(page)).at, 'ffffff')
    })
  })

  test(`${style}: the lit slot wears the ring's colour, and an outline forced colours paint`, { timeout: 120_000 }, async () => {
    await mounted(style, 'controlled', async (page) => {
      await slotAt(page, 1)
      await wait(400)
      const lit = await page.eval<{ border: string; ring: string; rest: string; outline: string; caret: string }>(`(() => { const [a, , c] = document.querySelectorAll('[data-s-at]'); const probe = a.appendChild(document.createElement('i')); probe.style.color = 'var(--s-c-shadcn-ring)'; const ring = getComputedStyle(probe).color; probe.remove(); return { border: getComputedStyle(a).borderTopColor, ring, rest: getComputedStyle(c).borderTopColor, outline: getComputedStyle(a).outlineStyle + getComputedStyle(a).outlineWidth, caret: getComputedStyle(a.lastElementChild).borderLeftWidth } })()`)
      assert.equal(lit.border, lit.ring)
      assert.notEqual(lit.border, lit.rest)
      assert.equal(lit.outline, 'solid2px')
      assert.equal(lit.caret, '1px')
    })
  })

  test(`${style}: a wrong code's lit slot wears the red ring, stronger in the dark`, { timeout: 120_000 }, async () => {
    await mounted(style, 'invalid', async (page) => {
      await slotAt(page, 1)
      const shadow = async (scheme: 'light' | 'dark') => {
        await page.setScheme(scheme)
        await wait(400)
        return page.eval<string>(`getComputedStyle(document.querySelector('[data-s-at="bad"]')).boxShadow`)
      }
      assert.match(await shadow('light'), /0\.2\b.* 3px/)
      assert.match(await shadow('dark'), /0\.4\b.* 3px/)
    })
  })

  test(`${style}: forced colours show which slot is active, and its caret`, { timeout: 120_000 }, async () => {
    await mounted(style, 'controlled', async (page) => {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-reduced-motion', value: 'reduce' }] })
      await slotAt(page, 1)
      const seen = await page.eval<string[]>(`(() => { const [a, b] = document.querySelectorAll('[data-s-at]'); const c = a.lastElementChild; return [getComputedStyle(a).outlineStyle + (getComputedStyle(a).outlineColor === 'rgba(0, 0, 0, 0)'), getComputedStyle(b).outlineStyle, getComputedStyle(c).opacity + getComputedStyle(c).borderLeftStyle] })()`)
      assert.deepEqual(seen, ['solidfalse', 'none', '1solid'])
    })
  })

  test(`${style}: label and invalid show on every look`, { timeout: 600_000 }, async () => {
    for (const look of ['default', 'digits', 'separator', 'pattern', 'disabled', 'controlled', 'invalid', 'four-digits', 'alphanumeric', 'rtl', 'form'])
      await mounted(style, look, async (page) => {
        const seen = await page.eval(`(() => { const p = document.querySelector('[data-s-ready] p'); const s = document.querySelector('[data-s-at]'); const probe = s.appendChild(document.createElement('i')); probe.style.color = 'var(--s-c-shadcn-destructive)'; return [p.textContent, p.getBoundingClientRect().height > 0, getComputedStyle(s).borderTopColor === getComputedStyle(probe).color] })()`)
        assert.deepEqual(seen, ['My code', true, true], look)
      }, { label: 'My code', invalid: true as never })
  })

  test(`${style}: a slot the owner deletes is one the code does not ask for`, { timeout: 120_000 }, async () => {
    await withMounted(style, 'input-otp', '[data-s-ready]', 'm.closest("[data-i]")', [{ block: 'shadcn.input-otp', look: 'default', id: 'b1', edit: (root) => {
      const cut = (n: typeof root) => void (n.children &&= n.children.filter((c) => !c.id.endsWith('.s6x2')), n.children?.forEach(cut))
      cut(root)
      inForm(root)
    } }], { width: 600 }, async (page) => {
      assert.deepEqual(await page.eval(`[document.querySelectorAll('[data-s-at]').length, document.querySelector('[data-s-ready] input').maxLength, document.querySelector('[data-s-ready] input').value]`), [5, 5, '12345'])
    })
  })

  test(`${style}: letters and digits only, where the code says so`, { timeout: 120_000 }, async () => {
    await mounted(style, 'alphanumeric', async (page) => {
      await slotAt(page, 1)
      await type(page, 'a-1 _Z')
      assert.equal((await read(page)).value, 'a1Z')
    })
  })

  test(`${style}: the phone's keyboard`, { timeout: 120_000 }, async () => {
    for (const [look, mode] of [['default', 'numeric'], ['controlled', 'numeric'], ['invalid', 'numeric'], ['alphanumeric', 'text']])
      await mounted(style, look, async (page) => assert.equal(await page.eval(`document.querySelector('[data-s-ready] input').inputMode`), mode, look))
  })

  test(`${style}: the settings show`, { timeout: 120_000 }, async () => {
    await mounted(style, 'controlled', async (page) => {
      const seen = await page.eval(`(() => { const i = document.querySelector('[data-s-ready] input'); const label = document.querySelector('[data-s-ready] p'); const s = document.querySelectorAll('[data-s-at]'); return [s.length, i.maxLength, label.textContent, label.getBoundingClientRect().height > 0, i.getAttribute('aria-label'), i.getAttribute('aria-invalid'), getComputedStyle(s[0]).borderTopColor !== 'rgb(229, 229, 229)', document.getElementById(i.getAttribute('aria-describedby')).textContent] })()`)
      assert.deepEqual(seen, [8, 8, 'Code', true, 'Code', 'true', true, 'Enter your one-time password.'])
    }, { label: 'Code', layout: '4+4', invalid: true as never })
  })

  test(`${style}: the form look's links are muted and underlined, not the site's link colour`, { timeout: 120_000 }, async () => {
    await mounted(style, 'form', async (page) => {
      const [links, around] = await page.eval<[string[][], string]>(`[[...document.querySelectorAll('form p a')].map((a) => { const s = getComputedStyle(a); return [s.color, s.textDecorationLine] }), getComputedStyle(document.querySelector('form p a:last-of-type').parentElement).color]`)
      assert.deepEqual(links, [[around, 'underline'], [around, 'underline']])
    })
  })

  test(`${style}: the form's row stays inside the card on a phone, a digit in every slot`, { timeout: 240_000 }, async () => {
    for (const layout of ['3+3', '8', '4+4'])
      await mounted(style, 'form', async (page) => {
        await slotAt(page, 1)
        await type(page, '00000000'.slice(0, layout === '3+3' ? 6 : 8))
        for (const width of [320, 360, 375, 390]) {
          await page.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false })
          await wait(100)
          // the submit button is as wide as the card's content box
          const m = await page.eval<{ past: number; narrowest: number; digit: number; field: number }>(`(() => { const s = [...document.querySelectorAll('[data-s-at]')].map((e) => e.getBoundingClientRect()); const c = document.querySelector('form button[type=submit]').getBoundingClientRect(); const right = Math.max(...s.map((r) => r.right)); const t = document.createRange(); t.selectNodeContents(document.querySelector('[data-s-at] p')); return { past: Math.max(right - c.right, c.left - Math.min(...s.map((r) => r.left))), narrowest: Math.min(...s.map((r) => r.width)), digit: t.getBoundingClientRect().width, field: document.querySelector('[data-s-ready] input').getBoundingClientRect().width - (right - Math.min(...s.map((r) => r.left))) } })()`)
          assert.ok(m.past < 0.5, `${layout} at ${width}: the row passes the content box by ${m.past}`)
          assert.ok(m.digit > 0 && m.digit + 4 < m.narrowest, `${layout} at ${width}: a digit of ${m.digit} in a slot of ${m.narrowest}`)
          assert.ok(Math.abs(m.field) < 1, `${layout} at ${width}: the field is ${m.field} off the slots' width`)
        }
      }, { layout })
  })

  test(`${style}: the caret blinks as shadcn's, 1.25 s with ease-out between its keyframes`, { timeout: 120_000 }, async () => {
    await mounted(style, 'controlled', async (page) => {
      await slotAt(page, 1)
      const seen = await page.eval(`(() => { const a = [...document.querySelectorAll('[data-s-at]')].flatMap((s) => s.lastElementChild.getAnimations()).find((a) => a.playState === 'running'); return [a.effect.getTiming().duration, a.effect.getTiming().easing, a.effect.getKeyframes().map((k) => [k.computedOffset, k.opacity, k.easing])] })()`)
      assert.deepEqual(seen, [1250, 'linear', [[0, '1', 'ease-out'], [0.2, '0', 'ease-out'], [0.5, '0', 'ease-out'], [0.7, '1', 'ease-out'], [1, '1', 'ease-out']]])
    })
  })

  test(`${style}: a bare caret inside a full code overwrites, however it got there`, { timeout: 120_000 }, async () => {
    await mounted(style, 'controlled', async (page) => {
      await slotAt(page, 1)
      await type(page, '123456')
      // Cmd, Ctrl and Alt with an arrow are the system's own moves; the script stands for any other (a phone's space bar as a trackpad)
      const arrow = async (key: 'ArrowLeft' | 'ArrowRight', modifiers: number, command: string) => {
        for (const t of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type: t, key, code: key, windowsVirtualKeyCode: key === 'ArrowLeft' ? 37 : 39, modifiers, ...(t === 'keyDown' ? { commands: [command] } : {}) })
        await wait(50)
      }
      for (const [modifiers, command] of [[4, 'moveToBeginningOfLine'], [1, 'moveWordLeft'], [2, 'moveToBeginningOfLine']] as const) {
        await arrow('ArrowRight', 4, 'moveToEndOfLine')
        assert.equal((await read(page)).at, '.....f', command)
        await arrow('ArrowLeft', modifiers, command)
        assert.equal((await read(page)).at, 'f.....', command)
      }
      await type(page, '9')
      assert.equal((await read(page)).value, '923456')
      await page.eval(`document.querySelector('[data-s-ready] input').setSelectionRange(3, 3)`)
      await wait(50)
      await type(page, '8')
      assert.equal((await read(page)).value, '923856')
    })
  })

  test(`${style}: Resend keeps its width and its icon beside its words`, { timeout: 240_000 }, async () => {
    for (const big of [false, true])
      await mounted(style, 'form', async (page) => {
        await page.eval(`(() => { const a = document.querySelector('[data-s-ready] a'); const t = [...a.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()) ?? a.querySelector('span'); t.textContent = 'Code erneut senden' })()`)
        // every text twice the size
        if (big) await page.eval(`for (const [e, n] of [...document.querySelectorAll('form *')].map((e) => [e, parseFloat(getComputedStyle(e).fontSize)])) e.style.fontSize = 2 * n + 'px'`)
        for (const width of [320, 390]) {
          await page.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false })
          await wait(100)
          const m = await page.eval<{ gap: number; past: number; out: number }>(`(() => { const a = document.querySelector('[data-s-ready] a'); const b = a.getBoundingClientRect(); const i = a.querySelector('svg').getBoundingClientRect(); const walk = document.createTreeWalker(a, NodeFilter.SHOW_TEXT); let n, t; while ((n = walk.nextNode())) if (n.textContent.includes('erneut')) { const r = document.createRange(); r.selectNodeContents(n); t = r.getBoundingClientRect() } const c = document.querySelector('form button[type=submit]').getBoundingClientRect(); return { gap: t.left - i.right, past: t.right - b.right, out: b.right - c.right } })()`)
          const at = `${width}${big ? ', 200 % text' : ''}`
          assert.ok(m.gap >= 0, `${at}: the words lie ${-m.gap} on the icon`)
          assert.ok(m.past <= 0.5, `${at}: the words leave the button by ${m.past}`)
          // at twice the size the words are wider than a 320 px card: shadcn's button (`shrink-0`, `nowrap`) passes it too
          if (!big) assert.ok(m.out <= 0.5, `${at}: the button passes the content box by ${m.out}`)
        }
      }, { label: 'Bestätigungscode eingeben' })
  })

  const focused = `document.activeElement === document.querySelector('[data-s-ready] input')`
  const labelAt = (page: Page) => page.eval<{ x: number; y: number; w: number }>(`(() => { const t = document.createRange(); t.selectNodeContents(document.querySelector('[data-s-ready] p')); const r = t.getBoundingClientRect(); return { x: r.x, y: r.y + r.height / 2, w: r.width } })()`)

  test(`${style}: a click on the label focuses the code, a selection in it or a disabled code stays`, { timeout: 240_000 }, async () => {
    for (const [look, set] of [['digits', undefined], ['rtl', undefined], ['form', undefined], ['controlled', { label: 'Code' }], ['disabled', { label: 'Code' }]] as const)
      await mounted(style, look, async (page) => {
        const r = await labelAt(page)
        // a drag across the words selects them
        await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x + 1, y: r.y, button: 'left', buttons: 1, clickCount: 1 })
        await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x + r.w - 1, y: r.y, button: 'left', buttons: 1 })
        await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x + r.w - 1, y: r.y, button: 'left', clickCount: 1 })
        await wait(50)
        assert.deepEqual(await page.eval(`[getSelection().toString().length > 0, ${focused}]`), [true, false], `${look}: a drag`)
        await page.eval(`getSelection().removeAllRanges()`)
        await page.click(r.x + r.w / 2, r.y)
        await wait(50)
        assert.equal(await page.eval(focused), look !== 'disabled', `${look}: a click`)
      }, set as Record<string, string> | undefined)
  })

  test(`${style}: Resend is named by its words alone`, { timeout: 120_000 }, async () => {
    await mounted(style, 'form', async (page) => assert.equal(await page.eval(`document.querySelectorAll('[data-s-ready] a [aria-label], [data-s-ready] a title').length`), 0))
  })

  test(`${style}: with its label deleted the field is named by its placeholder`, { timeout: 120_000 }, async () => {
    await withMounted(style, 'input-otp', '[data-s-ready]', 'm.closest("[data-i]")', [{ block: 'shadcn.input-otp', look: 'default', id: 'b1', edit: (root) => {
      const cut = (n: typeof root) => void (n.children &&= n.children.filter((c) => !c.id.endsWith('.label')), n.children?.forEach(cut))
      cut(root)
      inForm(root)
    } }], { width: 600 }, async (page) => assert.equal(await page.eval(`document.querySelector('[data-s-ready] input').getAttribute('aria-label')`), 'One-time code'))
  })

  test(`${style}: a third click keeps the code selected`, { timeout: 120_000 }, async () => {
    await mounted(style, 'default', async (page) => {
      const r = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('[data-s-at]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
      for (const clickCount of [1, 2, 3]) for (const t of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type: t, ...r, button: 'left', clickCount })
      await wait(50)
      assert.equal((await read(page)).at, 'ffffff')
    })
  })

  test(`${style}: a form's reset empties the slots`, { timeout: 120_000 }, async () => {
    await mounted(style, 'controlled', async (page) => {
      await slotAt(page, 1)
      await type(page, '12')
      await page.eval(`document.querySelector('form').reset()`)
      await wait(50)
      assert.equal((await read(page)).chars, '......')
    })
  })

  test(`${style}: the rtl look reads right to left, arrows and all`, { timeout: 120_000 }, async () => {
    await mounted(style, 'rtl', async (page) => {
      const xs = await page.eval<number[]>(`[...document.querySelectorAll('[data-s-at]')].map((s) => s.getBoundingClientRect().x)`)
      assert.deepEqual(xs, [...xs].sort((a, b) => b - a), 'the first character stands at the right')
      await slotAt(page, 1)
      assert.equal((await read(page)).at, '.....f')
      await press(page, 'ArrowRight')
      assert.equal((await read(page)).at, '....f.')
      await press(page, 'ArrowLeft')
      assert.equal((await read(page)).at, '.....f')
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
